#include "RobotServer.h"
#include "RobotPins.h"

RobotServer::RobotServer(MotorController& motors,
                         SensorManager& sensors,
                         FlashStorage& storage,
                         ScriptEngine& scriptEngine)
  : _motors(motors),
    _sensors(sensors),
    _storage(storage),
    _scriptEngine(scriptEngine),
    _httpServer(RobotNetConfig::HTTP_PORT),
    _webSocket(RobotNetConfig::WS_PORT) {}

void RobotServer::begin() {
  setupWifiAp();
  setupHttpRoutes();

  _scriptEngine.onStep([this](int idx, int total, const RobotStep& step) {
    broadcastScriptStep(idx, total, step);
  });
  _scriptEngine.onDone([this]() {
    broadcastScriptDone();
  });

  _webSocket.begin();
  _webSocket.onEvent([this](uint8_t num, WStype_t type, uint8_t* payload, size_t length) {
    handleWebSocketEvent(num, type, payload, length);
  });
  Serial.println("[WS] WebSocket Server พร้อมบนพอร์ต 81");
}

void RobotServer::loop() {
  _webSocket.loop();
  _httpServer.handleClient();
}

void RobotServer::setupWifiAp() {
  IPAddress localIp(192, 168, 4, 1);
  IPAddress gateway(192, 168, 4, 1);
  IPAddress subnet(255, 255, 255, 0);

  WiFi.mode(WIFI_AP);
  WiFi.softAPConfig(localIp, gateway, subnet);
  WiFi.softAP(RobotNetConfig::AP_SSID, RobotNetConfig::AP_PASSWORD, 1, 0, 4);
  Serial.print("[AP] WiFi: ");
  Serial.println(RobotNetConfig::AP_SSID);
  Serial.print("[AP] IP: http://");
  Serial.println(WiFi.softAPIP());

  _stationConnectedHandler = WiFi.onSoftAPModeStationConnected([](const WiFiEventSoftAPModeStationConnected& evt) {
    Serial.printf("[AP] อุปกรณ์เชื่อมต่อเข้ามา: %02X:%02X:%02X:%02X:%02X:%02X\n",
                  evt.mac[0], evt.mac[1], evt.mac[2], evt.mac[3], evt.mac[4], evt.mac[5]);
  });
  _stationDisconnectedHandler = WiFi.onSoftAPModeStationDisconnected([](const WiFiEventSoftAPModeStationDisconnected& evt) {
    (void)evt;
    Serial.println("[AP] อุปกรณ์หลุดการเชื่อมต่อ");
  });
}

void RobotServer::setupHttpRoutes() {
  _httpServer.on("/", [this]() { handleRoot(); });
  _httpServer.on("/cmd", [this]() { handleHttpCmd(); });
  _httpServer.begin();
}

void RobotServer::handleRoot() {
  _httpServer.sendHeader("Access-Control-Allow-Origin", "*");
  String html = "<!DOCTYPE html><html><head><meta charset='UTF-8'><meta name='viewport' content='width=device-width,initial-scale=1'>";
  html += "<body style='background:#0b0f19;color:#fff;font-family:sans-serif;text-align:center;padding:30px;'>";
  html += "<h2>🤖 ESP8266 Robot Server Ready</h2>";
  html += "<p>WebSocket Port: 81 | Script Steps: " + String(_scriptEngine.getLength()) + " (จาก Flash)</p>";
  html += "<p>เปิด React Web IDE บนคอมพิวเตอร์เพื่อควบคุมหุ่นยนต์</p></body></html>";
  _httpServer.send(200, "text/html", html);
}

void RobotServer::handleHttpCmd() {
  _httpServer.sendHeader("Access-Control-Allow-Origin", "*");
  if (_httpServer.hasArg("action")) {
    _scriptEngine.stop();
    String act = _httpServer.arg("action");
    _motors.move(act);
    broadcastStatus();
    _httpServer.send(200, "application/json", "{\"status\":\"OK\",\"action\":\"" + act + "\"}");
  } else {
    _httpServer.send(400, "text/plain", "Missing action");
  }
}

void RobotServer::broadcastStatus() {
  String json = "{\"status\":\"OK\",\"action\":\"" + _motors.getCurrentAction() +
                "\"," + _motors.getPinsJson() + "}";
  _webSocket.broadcastTXT(json);
}

void RobotServer::broadcastScriptStep(int stepIndex, int totalSteps, const RobotStep& step) {
  String json = "{\"status\":\"SCRIPT_STEP\",\"step\":" + String(stepIndex) +
                ",\"total\":" + String(totalSteps) +
                ",\"action\":\"" + step.action +
                "\",\"ms\":" + String(step.durationMs) +
                "," + _motors.getPinsJson() + "}";
  _webSocket.broadcastTXT(json);
}

void RobotServer::broadcastScriptDone() {
  String json = "{\"status\":\"SCRIPT_DONE\",\"action\":\"STOP\"," + _motors.getPinsJson() + "}";
  _webSocket.broadcastTXT(json);
}

void RobotServer::handleWebSocketEvent(uint8_t num, WStype_t type, uint8_t* payload, size_t length) {
  (void)length;
  switch (type) {
    case WStype_DISCONNECTED:
      Serial.printf("[WS] Client #%u Disconnected\n", num);
      break;

    case WStype_CONNECTED: {
      IPAddress ip = _webSocket.remoteIP(num);
      Serial.printf("[WS] Client #%u Connected: %d.%d.%d.%d\n", num, ip[0], ip[1], ip[2], ip[3]);
      String welcome = "{\"status\":\"OK\",\"action\":\"" + _motors.getCurrentAction() +
                       "\",\"scriptLoaded\":" + String(_scriptEngine.getLength()) +
                       "," + _motors.getPinsJson() +
                       "," + _storage.getConfigJson() + "}";
      _webSocket.sendTXT(num, welcome);
      break;
    }

    case WStype_TEXT: {
      String msg = String((char*)payload);
      Serial.printf("[WS RX #%u]: %s\n", num, msg.c_str());
      handleTextCommand(num, msg);
      break;
    }

    default:
      break;
  }
}

void RobotServer::handleTextCommand(uint8_t num, const String& msg) {
  // 1. อัปโหลดสคริปต์ใหม่
  if (msg.indexOf("UPLOAD_SCRIPT") >= 0) {
    _scriptEngine.stop();
    _motors.stop();
    int count = _scriptEngine.loadFromJson(msg);
    _storage.saveScript(msg);
    String res = "{\"status\":\"SCRIPT_UPLOADED\",\"totalSteps\":" + String(count) + "}";
    _webSocket.broadcastTXT(res);
    return;
  }

  // 2. รันสคริปต์
  if (msg.indexOf("RUN_SCRIPT") >= 0) {
    if (!_scriptEngine.start()) {
      String err = "{\"status\":\"ERROR\",\"msg\":\"ไม่มีโปรแกรมที่อัปโหลดไว้\"}";
      _webSocket.broadcastTXT(err);
    }
    return;
  }

  // 3. ลบสคริปต์ออกจาก Flash
  if (msg.indexOf("DELETE_SCRIPT") >= 0) {
    _scriptEngine.clear();
    _motors.stop();
    if (_storage.deleteScript()) {
      String res = "{\"status\":\"SCRIPT_DELETED\",\"action\":\"STOP\"," + _motors.getPinsJson() + "}";
      _webSocket.broadcastTXT(res);
    } else {
      String err = "{\"status\":\"ERROR\",\"msg\":\"ลบไฟล์ script.json ไม่สำเร็จ\"}";
      _webSocket.broadcastTXT(err);
    }
    return;
  }

  // 4. บันทึกการตั้งค่า config.json ลง Flash
  if (msg.indexOf("SAVE_CONFIG") >= 0) {
    _storage.updateConfigFromJson(msg);
    _storage.saveConfig();
    String res = "{\"status\":\"CONFIG_SAVED\"," + _storage.getConfigJson() + "}";
    _webSocket.broadcastTXT(res);
    return;
  }

  // 5. อ่านค่าเซนเซอร์ด้วย {"get":"key"} -> ส่งกลับ {"key":"value"}
  if (msg.indexOf("\"get\"") >= 0) {
    String reqKey;
    String reqVal;
    if (parseJsonStringPair(msg, reqKey, reqVal) && reqKey == "get" && reqVal.length() > 0) {
      String val = _sensors.getValue(reqVal);
      String res = _sensors.buildKeyValueJson(reqVal, val);
      _webSocket.sendTXT(num, res);
      return;
    }
  }

  // 6. หยุดฉุกเฉิน
  if (msg.indexOf("STOP") >= 0 || msg == "S") {
    _scriptEngine.stop();
    _motors.stop();
    broadcastStatus();
    return;
  }

  // 7. คำสั่งด้วยมือ (ยกเลิกสคริปต์ทันที)
  if (msg.indexOf("FORWARD") >= 0 || msg == "F" ||
      msg.indexOf("BACKWARD") >= 0 || msg == "B" ||
      msg.indexOf("LEFT") >= 0 || msg == "L" ||
      msg.indexOf("RIGHT") >= 0 || msg == "R") {
    _scriptEngine.stop();
    if      (msg.indexOf("FORWARD")  >= 0 || msg == "F") _motors.move("FORWARD");
    else if (msg.indexOf("BACKWARD") >= 0 || msg == "B") _motors.move("BACKWARD");
    else if (msg.indexOf("LEFT")     >= 0 || msg == "L") _motors.move("LEFT");
    else if (msg.indexOf("RIGHT")    >= 0 || msg == "R") _motors.move("RIGHT");

    broadcastStatus();
    return;
  }

  // 8. รับข้อมูล {"key":"value"} สำหรับ sensor.put("key", value)
  String kvKey;
  String kvVal;
  if (parseJsonStringPair(msg, kvKey, kvVal) && kvKey.length() > 0 && kvKey != "cmd") {
    _sensors.putValue(kvKey, kvVal);
    String res = _sensors.buildKeyValueJson(kvKey, kvVal);
    _webSocket.broadcastTXT(res);
  }
}

bool RobotServer::parseJsonStringPair(const String& json, String& outKey, String& outValue) const {
  int kStart = json.indexOf('"');
  if (kStart < 0) return false;
  kStart += 1;
  int kEnd = json.indexOf('"', kStart);
  if (kEnd < 0) return false;
  outKey = json.substring(kStart, kEnd);

  int colon = json.indexOf(':', kEnd + 1);
  if (colon < 0) return false;

  int pos = colon + 1;
  while (pos < (int)json.length() && (json[pos] == ' ' || json[pos] == '\t')) {
    pos++;
  }
  if (pos >= (int)json.length()) return false;

  if (json[pos] == '"') {
    int vStart = pos + 1;
    int vEnd = json.indexOf('"', vStart);
    if (vEnd < 0) return false;
    outValue = json.substring(vStart, vEnd);
    return true;
  }

  int vEnd = json.indexOf('}', pos);
  int comma = json.indexOf(',', pos);
  if (comma >= 0 && (vEnd < 0 || comma < vEnd)) vEnd = comma;
  if (vEnd < 0) return false;
  outValue = json.substring(pos, vEnd);
  outValue.trim();
  return true;
}
