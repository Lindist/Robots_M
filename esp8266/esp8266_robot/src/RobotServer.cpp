#include "RobotServer.h"
#include "RobotPins.h"

RobotServer::RobotServer(MotorController& motors,
                         SensorManager& sensors,
                         FlashStorage& storage,
                         BytecodeVM& vm)
  : _motors(motors),
    _sensors(sensors),
    _storage(storage),
    _vm(vm),
    _httpServer(RobotNetConfig::HTTP_PORT),
    _webSocket(RobotNetConfig::WS_PORT) {}

void RobotServer::begin() {
  setupWifiAp();
  setupHttpRoutes();

  _vm.onAction([this](int pc, int totalOps, const String& action, unsigned long ms) {
    broadcastVmAction(pc, totalOps, action, ms);
  });
  _vm.onLog([this](const String& message) {
    broadcastVmLog(message);
  });
  _vm.onSensorPut([this](const String& key, const String& value) {
    String json = _sensors.buildKeyValueJson(key, value);
    _webSocket.broadcastTXT(json);
  });
  _vm.onDone([this]() {
    broadcastScriptDone();
  });
  _vm.onError([this](const String& message) {
    broadcastError(message);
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
  html += "<p>WebSocket Port: 81 | Bytecode Ops: " + String(_vm.getLength()) + " (จาก Flash)</p>";
  html += "<p>เปิด React Web IDE บนคอมพิวเตอร์เพื่อควบคุมหุ่นยนต์</p></body></html>";
  _httpServer.send(200, "text/html", html);
}

void RobotServer::handleHttpCmd() {
  _httpServer.sendHeader("Access-Control-Allow-Origin", "*");
  if (_httpServer.hasArg("action")) {
    _vm.stop();
    String act = _httpServer.arg("action");
    _motors.move(act);
    broadcastStatus();
    _httpServer.send(200, "application/json", "{\"status\":\"OK\",\"action\":\"" + escapeJson(act) + "\"}");
  } else {
    _httpServer.send(400, "text/plain", "Missing action");
  }
}

void RobotServer::broadcastStatus() {
  String json = "{\"status\":\"OK\",\"action\":\"" + _motors.getCurrentAction() +
                "\"," + _motors.getPinsJson() + "}";
  _webSocket.broadcastTXT(json);
}

void RobotServer::broadcastVmAction(int pc, int totalOps, const String& action, unsigned long ms) {
  String json = "{\"status\":\"VM_ACTION\",\"pc\":" + String(pc) +
                ",\"total\":" + String(totalOps) +
                ",\"action\":\"" + action +
                "\",\"ms\":" + String(ms) +
                "," + _motors.getPinsJson() + "}";
  _webSocket.broadcastTXT(json);
}

void RobotServer::broadcastVmLog(const String& message) {
  String json = "{\"status\":\"VM_LOG\",\"msg\":\"" + escapeJson(message) + "\"}";
  _webSocket.broadcastTXT(json);
}

void RobotServer::broadcastScriptDone() {
  String json = "{\"status\":\"SCRIPT_DONE\",\"action\":\"STOP\"," + _motors.getPinsJson() + "}";
  _webSocket.broadcastTXT(json);
}

void RobotServer::broadcastError(const String& message) {
  String json = "{\"status\":\"ERROR\",\"msg\":\"" + escapeJson(message) + "\"}";
  _webSocket.broadcastTXT(json);
}

void RobotServer::handleWebSocketEvent(uint8_t num, WStype_t type, uint8_t* payload, size_t length) {
  (void)length;
  switch (type) {
    case WStype_DISCONNECTED:
      _vm.clearKeys();
      Serial.printf("[WS] Client #%u Disconnected\n", num);
      break;

    case WStype_CONNECTED: {
      IPAddress ip = _webSocket.remoteIP(num);
      Serial.printf("[WS] Client #%u Connected: %d.%d.%d.%d\n", num, ip[0], ip[1], ip[2], ip[3]);
      String welcome = "{\"status\":\"OK\",\"action\":\"" + _motors.getCurrentAction() +
                       "\",\"scriptLoaded\":" + String(_vm.getLength()) +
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
  String cmd;
  bool hasCmd = extractJsonStringField(msg, "cmd", cmd);

  // 1. อัปโหลดสคริปต์ / Bytecode ใหม่
  if (hasCmd && (cmd == "UPLOAD_BYTECODE" || cmd == "UPLOAD_SCRIPT")) {
    _vm.stop();
    _motors.stop();
    int count = _vm.loadFromJson(msg);
    if (count > 0) {
      _storage.saveScript(msg);
      String res = "{\"status\":\"SCRIPT_UPLOADED\",\"totalSteps\":" + String(count) + "}";
      _webSocket.broadcastTXT(res);
    } else {
      broadcastError("ไม่สามารถแปลงโปรแกรม Bytecode บนบอร์ดได้");
    }
    return;
  }

  // 2. รันสคริปต์ Bytecode บนบอร์ด
  if (hasCmd && cmd == "RUN_SCRIPT") {
    if (!_vm.start()) {
      broadcastError("ไม่มีโปรแกรมที่อัปโหลดไว้");
    }
    return;
  }

  // 3. ลบสคริปต์ออกจาก Flash
  if (hasCmd && cmd == "DELETE_SCRIPT") {
    _vm.clear();
    _motors.stop();
    if (_storage.deleteScript()) {
      String res = "{\"status\":\"SCRIPT_DELETED\",\"action\":\"STOP\"," + _motors.getPinsJson() + "}";
      _webSocket.broadcastTXT(res);
    } else {
      broadcastError("ลบไฟล์ script.json ไม่สำเร็จ");
    }
    return;
  }

  // 4. บันทึกการตั้งค่า config.json ลง Flash
  if (hasCmd && cmd == "SAVE_CONFIG") {
    _storage.updateConfigFromJson(msg);
    _storage.saveConfig();
    String res = "{\"status\":\"CONFIG_SAVED\"," + _storage.getConfigJson() + "}";
    _webSocket.broadcastTXT(res);
    return;
  }

  // 5. รับเหตุการณ์คีย์บอร์ดสำหรับ keyboard.* ใน Bytecode VM
  if (hasCmd && cmd == "KEY_DOWN") {
    String keyVal;
    if (extractJsonStringField(msg, "key", keyVal)) {
      _vm.onKeyDown(keyVal);
    }
    return;
  }
  if (hasCmd && cmd == "KEY_UP") {
    String keyVal;
    if (extractJsonStringField(msg, "key", keyVal)) {
      _vm.onKeyUp(keyVal);
    }
    return;
  }

  // 6. หยุดฉุกเฉิน
  if ((hasCmd && cmd == "STOP") || msg == "S") {
    _vm.stop();
    _motors.stop();
    broadcastStatus();
    return;
  }

  // 7. คำสั่งด้วยมือ (ยกเลิกโปรแกรมอัตโนมัติทันที)
  if ((hasCmd && (cmd == "FORWARD" || cmd == "BACKWARD" || cmd == "LEFT" || cmd == "RIGHT")) ||
      msg == "F" || msg == "B" || msg == "L" || msg == "R") {
    _vm.stop();
    if      ((hasCmd && cmd == "FORWARD")  || msg == "F") _motors.move("FORWARD");
    else if ((hasCmd && cmd == "BACKWARD") || msg == "B") _motors.move("BACKWARD");
    else if ((hasCmd && cmd == "LEFT")     || msg == "L") _motors.move("LEFT");
    else if ((hasCmd && cmd == "RIGHT")    || msg == "R") _motors.move("RIGHT");

    broadcastStatus();
    return;
  }

  // 8. อ่านค่าเซนเซอร์ด้วย {"get":"key"} -> ส่งกลับ {"key":"value"}
  String reqKey;
  if (extractJsonStringField(msg, "get", reqKey) && reqKey.length() > 0) {
    String val = _sensors.getValue(reqKey);
    String res = _sensors.buildKeyValueJson(reqKey, val);
    _webSocket.sendTXT(num, res);
    return;
  }

  // 9. รับข้อมูล {"key":"value"} สำหรับ sensor.put("key", value)
  String kvKey;
  String kvVal;
  if (parseJsonStringPair(msg, kvKey, kvVal) && kvKey.length() > 0 && kvKey != "cmd" && kvKey != "get") {
    _sensors.putValue(kvKey, kvVal);
    String res = _sensors.buildKeyValueJson(kvKey, kvVal);
    _webSocket.broadcastTXT(res);
  }
}

bool RobotServer::extractJsonStringField(const String& json, const String& field, String& outValue) const {
  int len = (int)json.length();
  int fieldLen = (int)field.length();
  bool inString = false;

  for (int i = 0; i < len; i++) {
    char c = json[i];
    if (inString) {
      if (c == '\\') i++;
      else if (c == '"') inString = false;
      continue;
    }
    if (c == '"') {
      if (i + 1 + fieldLen < len && json[i + 1 + fieldLen] == '"') {
        bool match = true;
        for (int k = 0; k < fieldLen; k++) {
          if (json[i + 1 + k] != field[k]) {
            match = false;
            break;
          }
        }
        if (match) {
          int p = i + 2 + fieldLen;
          while (p < len && (json[p] == ' ' || json[p] == '\t')) p++;
          if (p < len && json[p] == ':') {
            p++;
            while (p < len && (json[p] == ' ' || json[p] == '\t')) p++;
            if (p < len && json[p] == '"') {
              p++;
              outValue = "";
              while (p < len) {
                char vc = json[p++];
                if (vc == '"') return true;
                if (vc == '\\' && p < len) {
                  char esc = json[p++];
                  if (esc == 'n') outValue += '\n';
                  else if (esc == 'r') outValue += '\r';
                  else if (esc == 't') outValue += '\t';
                  else outValue += esc;
                } else {
                  outValue += vc;
                }
              }
              return false;
            }
          }
        }
      }
      inString = true;
    }
  }
  return false;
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

String RobotServer::escapeJson(const String& input) const {
  String out;
  out.reserve(input.length() + 4);
  for (unsigned int i = 0; i < input.length(); i++) {
    char c = input[i];
    if (c == '"' || c == '\\') {
      out += '\\';
      out += c;
    } else if (c == '\n') {
      out += "\\n";
    } else if (c == '\r') {
      out += "\\r";
    } else if (c == '\t') {
      out += "\\t";
    } else {
      out += c;
    }
  }
  return out;
}
