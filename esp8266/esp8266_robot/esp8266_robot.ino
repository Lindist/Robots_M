/*
 * ====================================================================================
 * โครงการ: ควบคุมหุ่นยนต์ 3 ล้อผ่าน WebSocket + Web IDE Script Engine
 * บอร์ด: WeMos ESP-WROOM-02 / Wemos D1 Mini (ESP8266)
 * โปรโตคอล: WebSocket (Port 81) + Web Server (Port 80)
 * คุณสมบัติ: LittleFS Persistent Storage (จำโปรแกรมถาวรแม้ปิดสวิตช์)
 * 
 * ขาควบคุม 4 ขา:
 * - D1 (GPIO5):  ล้อ 1 เดินหน้า (M1 FWD)
 * - D2 (GPIO4):  ล้อ 1 ถอยหลัง (M1 REV)
 * - D5 (GPIO14): ล้อ 2 เดินหน้า (M2 FWD)
 * - D6 (GPIO12): ล้อ 2 ถอยหลัง (M2 REV)
 * ====================================================================================
 */

#include <ESP8266WiFi.h>
#include <ESP8266WebServer.h>
#include <WebSocketsServer.h>
#include <LittleFS.h>

// รองรับตัวเลือก "Mapping defined by hardware and sketch" ใน Arduino IDE
#if FLASH_MAP_SUPPORT
#include <flash_hal.h>
FLASH_MAP_SETUP_CONFIG(FLASH_MAP_MAX_FS)
#endif

// --- WiFi Hotspot ---
const char* ap_ssid = "Robot_ESP8266";
const char* ap_password = "password123";

IPAddress local_IP(192, 168, 4, 1);
IPAddress gateway(192, 168, 4, 1);
IPAddress subnet(255, 255, 255, 0);

// --- 4 ขาควบคุม ---
#define M1_FWD  D1
#define M1_REV  D2
#define M2_FWD  D5
#define M2_REV  D6

// --- ขาเซนเซอร์ (Sensor Pins) ---
#define SENSOR_TRIG D7
#define SENSOR_ECHO D8
#define SENSOR_DIG  D0
#define SENSOR_ANA  A0

ESP8266WebServer server(80);
WebSocketsServer webSocket = WebSocketsServer(81);

String currentAction = "STOP";
int state_d1 = 0, state_d2 = 0, state_d5 = 0, state_d6 = 0;

// --- Script Engine ---
#define MAX_STEPS 50

struct RobotStep {
  String action;
  unsigned long durationMs;
};

RobotStep scriptSteps[MAX_STEPS];
int scriptLength = 0;
bool isRunningScript = false;
int currentStepIndex = 0;
unsigned long stepStartTime = 0;

// ไฟล์เก็บสคริปต์และการตั้งค่าถาวรบน Flash
const char* SCRIPT_FILE = "/script.json";
const char* CONFIG_FILE = "/config.json";

int calMeter = 1500;
int calCm = 15;
int calTurn = 600;

// --- Motor Control ---
void setPins(int d1, int d2, int d5, int d6) {
  state_d1 = d1; state_d2 = d2; state_d5 = d5; state_d6 = d6;
  digitalWrite(M1_FWD, d1 ? HIGH : LOW);
  digitalWrite(M1_REV, d2 ? HIGH : LOW);
  digitalWrite(M2_FWD, d5 ? HIGH : LOW);
  digitalWrite(M2_REV, d6 ? HIGH : LOW);
}

void setRobotMovement(String action) {
  currentAction = action;
  if      (action == "FORWARD")  setPins(1, 0, 1, 0);
  else if (action == "BACKWARD") setPins(0, 1, 0, 1);
  else if (action == "LEFT")     setPins(0, 1, 1, 0);
  else if (action == "RIGHT")    setPins(1, 0, 0, 1);
  else { currentAction = "STOP"; setPins(0, 0, 0, 0); }
  Serial.printf("[ROBOT] %s | D1:%d D2:%d D5:%d D6:%d\n",
                currentAction.c_str(), state_d1, state_d2, state_d5, state_d6);
}

String getPinsJson() {
  return "\"pins\":{\"d1\":" + String(state_d1) +
         ",\"d2\":" + String(state_d2) +
         ",\"d5\":" + String(state_d5) +
         ",\"d6\":" + String(state_d6) + "}";
}

String getConfigJson() {
  return "\"config\":{\"meter\":" + String(calMeter) +
         ",\"cm\":" + String(calCm) +
         ",\"turn\":" + String(calTurn) + "}";
}

void broadcastStatus() {
  String json = "{\"status\":\"OK\",\"action\":\"" + currentAction + "\"," + getPinsJson() + "}";
  webSocket.broadcastTXT(json);
}

void broadcastScriptStep() {
  String json = "{\"status\":\"SCRIPT_STEP\",\"step\":" + String(currentStepIndex) +
                ",\"total\":" + String(scriptLength) +
                ",\"action\":\"" + scriptSteps[currentStepIndex].action +
                "\",\"ms\":" + String(scriptSteps[currentStepIndex].durationMs) +
                "," + getPinsJson() + "}";
  webSocket.broadcastTXT(json);
}

void broadcastScriptDone() {
  String json = "{\"status\":\"SCRIPT_DONE\",\"action\":\"STOP\"," + getPinsJson() + "}";
  webSocket.broadcastTXT(json);
}

// --- LittleFS: บันทึก/โหลดสคริปต์ ---
void saveScriptToFlash(String rawJson) {
  File f = LittleFS.open(SCRIPT_FILE, "w");
  if (f) {
    f.print(rawJson);
    f.close();
    Serial.println("[FLASH] บันทึกสคริปต์ลง Flash สำเร็จ");
  } else {
    Serial.println("[FLASH] เกิดข้อผิดพลาดในการเขียนไฟล์!");
  }
}

String loadScriptFromFlash() {
  if (!LittleFS.exists(SCRIPT_FILE)) {
    Serial.println("[FLASH] ไม่พบไฟล์สคริปต์บน Flash");
    return "";
  }
  File f = LittleFS.open(SCRIPT_FILE, "r");
  if (!f) return "";
  String content = f.readString();
  f.close();
  Serial.printf("[FLASH] โหลดสคริปต์จาก Flash สำเร็จ (%d bytes)\n", content.length());
  return content;
}

bool deleteScriptFromFlash() {
  scriptLength = 0;
  if (!LittleFS.exists(SCRIPT_FILE)) {
    Serial.println("[FLASH] ไม่มีไฟล์ script.json ให้ลบ");
    return true;
  }
  bool removed = LittleFS.remove(SCRIPT_FILE);
  if (removed) {
    Serial.println("[FLASH] ลบไฟล์ script.json ออกจาก Flash สำเร็จ");
  } else {
    Serial.println("[FLASH] เกิดข้อผิดพลาดในการลบไฟล์ script.json!");
  }
  return removed;
}

// --- LittleFS: บันทึก/โหลด config.json ---
int extractIntField(const String& json, const String& key, int fallback) {
  String pattern = "\"" + key + "\":";
  int pos = json.indexOf(pattern);
  if (pos < 0) return fallback;
  int start = pos + pattern.length();
  int end = json.indexOf(",", start);
  int braceEnd = json.indexOf("}", start);
  if (end < 0 || (braceEnd >= 0 && braceEnd < end)) end = braceEnd;
  if (end < 0) return fallback;
  int val = json.substring(start, end).toInt();
  return val > 0 ? val : fallback;
}

void parseConfigFromJson(const String& json) {
  calMeter = extractIntField(json, "meter", calMeter);
  calCm = extractIntField(json, "cm", calCm);
  calTurn = extractIntField(json, "turn", calTurn);
}

void saveConfigToFlash(const String& rawJson) {
  File f = LittleFS.open(CONFIG_FILE, "w");
  if (f) {
    f.print(rawJson);
    f.close();
    Serial.println("[FLASH] บันทึก config.json ลง Flash สำเร็จ");
  } else {
    Serial.println("[FLASH] เกิดข้อผิดพลาดในการเขียน config.json!");
  }
}

String loadConfigFromFlash() {
  if (!LittleFS.exists(CONFIG_FILE)) {
    Serial.println("[FLASH] ไม่พบไฟล์ config.json (ใช้ค่าเริ่มต้น)");
    return "";
  }
  File f = LittleFS.open(CONFIG_FILE, "r");
  if (!f) return "";
  String content = f.readString();
  f.close();
  Serial.printf("[FLASH] โหลด config.json จาก Flash สำเร็จ (%d bytes)\n", content.length());
  return content;
}

// --- JSON Parser สำหรับ Script Steps ---
int parseScriptFromJson(String json) {
  scriptLength = 0;
  int searchIdx = 0;

  while (scriptLength < MAX_STEPS) {
    int aPos = json.indexOf("\"a\":\"", searchIdx);
    if (aPos < 0) break;
    int aStart = aPos + 5;
    int aEnd = json.indexOf("\"", aStart);
    if (aEnd < 0) break;
    String act = json.substring(aStart, aEnd);

    int msPos = json.indexOf("\"ms\":", aEnd);
    if (msPos < 0) break;
    int msStart = msPos + 5;
    int msEnd = json.indexOf("}", msStart);
    int commaPos = json.indexOf(",", msStart);
    if (commaPos >= 0 && commaPos < msEnd) msEnd = commaPos;
    if (msEnd < 0) break;
    unsigned long msVal = json.substring(msStart, msEnd).toInt();

    scriptSteps[scriptLength].action = act;
    scriptSteps[scriptLength].durationMs = msVal;
    scriptLength++;
    searchIdx = msEnd;
  }
  return scriptLength;
}

void startScript() {
  if (scriptLength <= 0) {
    webSocket.broadcastTXT("{\"status\":\"ERROR\",\"msg\":\"ไม่มีโปรแกรมที่อัปโหลดไว้\"}");
    return;
  }
  isRunningScript = true;
  currentStepIndex = 0;
  stepStartTime = millis();
  setRobotMovement(scriptSteps[0].action);
  broadcastScriptStep();
  Serial.printf("[SCRIPT] เริ่มรันโปรแกรม (%d ขั้นตอน)\n", scriptLength);
}

// --- Sensors ---
long readDistanceCm() {
  digitalWrite(SENSOR_TRIG, LOW);
  delayMicroseconds(2);
  digitalWrite(SENSOR_TRIG, HIGH);
  delayMicroseconds(10);
  digitalWrite(SENSOR_TRIG, LOW);
  unsigned long duration = pulseIn(SENSOR_ECHO, HIGH, 15000);
  if (duration == 0) return 999;
  return (long)(duration * 0.034 / 2.0);
}

// --- WebSocket Event ---
void webSocketEvent(uint8_t num, WStype_t type, uint8_t * payload, size_t length) {
  switch (type) {
    case WStype_DISCONNECTED:
      Serial.printf("[WS] Client #%u Disconnected\n", num);
      break;

    case WStype_CONNECTED: {
      IPAddress ip = webSocket.remoteIP(num);
      Serial.printf("[WS] Client #%u Connected: %d.%d.%d.%d\n", num, ip[0], ip[1], ip[2], ip[3]);
      // ส่งสถานะ, จำนวน step และ config ที่โหลดจาก Flash อยู่
      String welcome = "{\"status\":\"OK\",\"action\":\"" + currentAction +
                        "\",\"scriptLoaded\":" + String(scriptLength) +
                        "," + getPinsJson() +
                        "," + getConfigJson() + "}";
      webSocket.sendTXT(num, welcome);
      break;
    }

    case WStype_TEXT: {
      String msg = String((char*)payload);
      Serial.printf("[WS RX #%u]: %s\n", num, msg.c_str());

      // 1. อัปโหลดสคริปต์ใหม่
      if (msg.indexOf("UPLOAD_SCRIPT") >= 0) {
        isRunningScript = false;
        setRobotMovement("STOP");
        int count = parseScriptFromJson(msg);
        // บันทึกลง Flash ถาวร
        saveScriptToFlash(msg);
        String res = "{\"status\":\"SCRIPT_UPLOADED\",\"totalSteps\":" + String(count) + "}";
        webSocket.broadcastTXT(res);
        return;
      }

      // 2. รันสคริปต์
      if (msg.indexOf("RUN_SCRIPT") >= 0) {
        startScript();
        return;
      }

      // 3. ลบสคริปต์ออกจาก Flash
      if (msg.indexOf("DELETE_SCRIPT") >= 0) {
        isRunningScript = false;
        setRobotMovement("STOP");
        if (deleteScriptFromFlash()) {
          String res = "{\"status\":\"SCRIPT_DELETED\",\"action\":\"STOP\"," + getPinsJson() + "}";
          webSocket.broadcastTXT(res);
        } else {
          webSocket.broadcastTXT("{\"status\":\"ERROR\",\"msg\":\"ลบไฟล์ script.json ไม่สำเร็จ\"}");
        }
        return;
      }

      // 4. บันทึกการตั้งค่า config.json ลง Flash
      if (msg.indexOf("SAVE_CONFIG") >= 0) {
        parseConfigFromJson(msg);
        String cleanConfig = "{\"meter\":" + String(calMeter) +
                             ",\"cm\":" + String(calCm) +
                             ",\"turn\":" + String(calTurn) + "}";
        saveConfigToFlash(cleanConfig);
        String res = "{\"status\":\"CONFIG_SAVED\"," + getConfigJson() + "}";
        webSocket.broadcastTXT(res);
        return;
      }

      // 5. อ่านค่าเซนเซอร์จากอุปกรณ์
      if (msg.indexOf("GET_SENSORS") >= 0) {
        long dist = readDistanceCm();
        int d0Val = digitalRead(SENSOR_DIG);
        int a0Val = analogRead(SENSOR_ANA);
        String res = "{\"status\":\"SENSORS\",\"distance\":" + String(dist) +
                     ",\"d0\":" + String(d0Val) +
                     ",\"a0\":" + String(a0Val) + "}";
        webSocket.sendTXT(num, res);
        return;
      }

      // 6. หยุดฉุกเฉิน
      if (msg.indexOf("STOP") >= 0 || msg == "S") {
        isRunningScript = false;
        setRobotMovement("STOP");
        broadcastStatus();
        return;
      }

      // 4. คำสั่งด้วยมือ (ยกเลิกสคริปต์ทันที)
      isRunningScript = false;
      if      (msg.indexOf("FORWARD")  >= 0 || msg == "F") setRobotMovement("FORWARD");
      else if (msg.indexOf("BACKWARD") >= 0 || msg == "B") setRobotMovement("BACKWARD");
      else if (msg.indexOf("LEFT")     >= 0 || msg == "L") setRobotMovement("LEFT");
      else if (msg.indexOf("RIGHT")    >= 0 || msg == "R") setRobotMovement("RIGHT");

      broadcastStatus();
      break;
    }

    default: break;
  }
}

void handleRoot() {
  server.sendHeader("Access-Control-Allow-Origin", "*");
  String html = "<!DOCTYPE html><html><head><meta charset='UTF-8'><meta name='viewport' content='width=device-width,initial-scale=1'>";
  html += "<body style='background:#0b0f19;color:#fff;font-family:sans-serif;text-align:center;padding:30px;'>";
  html += "<h2>🤖 ESP8266 Robot Server Ready</h2>";
  html += "<p>WebSocket Port: 81 | Script Steps: " + String(scriptLength) + " (จาก Flash)</p>";
  html += "<p>เปิดไฟล์ <b>web/index.html</b> บนคอมพิวเตอร์เพื่อใช้ Web IDE</p></body></html>";
  server.send(200, "text/html", html);
}

WiFiEventHandler stationConnectedHandler;
WiFiEventHandler stationDisconnectedHandler;

void setup() {
  Serial.begin(115200);
  delay(500);
  Serial.println("\n\n--- ESP8266 Robot (Web IDE + LittleFS Persistent) ---");

  pinMode(M1_FWD, OUTPUT);
  pinMode(M1_REV, OUTPUT);
  pinMode(M2_FWD, OUTPUT);
  pinMode(M2_REV, OUTPUT);
  pinMode(SENSOR_TRIG, OUTPUT);
  digitalWrite(SENSOR_TRIG, LOW);
  pinMode(SENSOR_ECHO, INPUT);
  pinMode(SENSOR_DIG, INPUT);
  setRobotMovement("STOP");

  // เริ่มต้น LittleFS
  Serial.printf("[FLASH] ขนาดชิป Flash จริง: %u bytes\n", ESP.getFlashChipRealSize());
  if (LittleFS.begin()) {
    Serial.println("[FLASH] LittleFS เริ่มต้นสำเร็จ");
    // โหลดสคริปต์จาก Flash (ถ้ามี)
    String saved = loadScriptFromFlash();
    if (saved.length() > 0) {
      int count = parseScriptFromJson(saved);
      Serial.printf("[FLASH] โหลดโปรแกรมเดิม %d ขั้นตอน (พร้อมกด Run ได้ทันที)\n", count);
    }
    // โหลด config.json จาก Flash (ถ้ามี)
    String savedConfig = loadConfigFromFlash();
    if (savedConfig.length() > 0) {
      parseConfigFromJson(savedConfig);
      Serial.printf("[FLASH] โหลด config.json: meter=%d, cm=%d, turn=%d\n", calMeter, calCm, calTurn);
    }
  } else {
    Serial.println("[FLASH] LittleFS เริ่มต้นล้มเหลว! กำลังฟอร์แมต...");
    if (LittleFS.format() && LittleFS.begin()) {
      Serial.println("[FLASH] ฟอร์แมตและเริ่มต้น LittleFS สำเร็จ!");
    } else {
      Serial.println("[FLASH] ฟอร์แมตล้มเหลว! กรุณาตรวจสอบ Tools -> Flash Size ใน Arduino IDE");
    }
  }

  // WiFi SoftAP
  WiFi.mode(WIFI_AP);
  WiFi.softAPConfig(local_IP, gateway, subnet);
  WiFi.softAP(ap_ssid, ap_password, 1, 0, 4);
  Serial.print("[AP] WiFi: "); Serial.println(ap_ssid);
  Serial.print("[AP] IP: http://"); Serial.println(WiFi.softAPIP());

  stationConnectedHandler = WiFi.onSoftAPModeStationConnected([](const WiFiEventSoftAPModeStationConnected& evt) {
    Serial.printf("[AP] อุปกรณ์เชื่อมต่อเข้ามา: %02X:%02X:%02X:%02X:%02X:%02X\n",
                  evt.mac[0], evt.mac[1], evt.mac[2], evt.mac[3], evt.mac[4], evt.mac[5]);
  });
  stationDisconnectedHandler = WiFi.onSoftAPModeStationDisconnected([](const WiFiEventSoftAPModeStationDisconnected& evt) {
    Serial.printf("[AP] อุปกรณ์หลุดการเชื่อมต่อ\n");
  });

  // HTTP + CMD endpoint
  server.on("/", handleRoot);
  server.on("/cmd", []() {
    server.sendHeader("Access-Control-Allow-Origin", "*");
    if (server.hasArg("action")) {
      isRunningScript = false;
      String act = server.arg("action");
      setRobotMovement(act);
      broadcastStatus();
      server.send(200, "application/json", "{\"status\":\"OK\",\"action\":\"" + act + "\"}");
    } else {
      server.send(400, "text/plain", "Missing action");
    }
  });
  server.begin();

  webSocket.begin();
  webSocket.onEvent(webSocketEvent);
  Serial.println("[WS] WebSocket Server พร้อมบนพอร์ต 81");
  Serial.println("--- ระบบพร้อมทำงาน ---");
}

void loop() {
  webSocket.loop();
  server.handleClient();

  // Non-blocking Script Engine
  if (isRunningScript) {
    if (millis() - stepStartTime >= scriptSteps[currentStepIndex].durationMs) {
      currentStepIndex++;
      if (currentStepIndex < scriptLength) {
        stepStartTime = millis();
        setRobotMovement(scriptSteps[currentStepIndex].action);
        broadcastScriptStep();
      } else {
        isRunningScript = false;
        setRobotMovement("STOP");
        broadcastScriptDone();
        Serial.println("[SCRIPT] รันครบทุกขั้นตอนแล้ว!");
      }
    }
  }
}
