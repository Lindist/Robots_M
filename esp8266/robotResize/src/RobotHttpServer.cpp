#include "RobotHttpServer.h"
#include "RobotConfig.h"
#include "WebUi.h"

RobotHttpServer::RobotHttpServer(MotorController& motors, StorageManager& storage, StepRunner& runner)
  : _motors(motors),
    _storage(storage),
    _runner(runner),
    _httpServer(RobotNetConfig::HTTP_PORT) {}

void RobotHttpServer::begin() {
  setupWifiAp();
  setupRoutes();
  _httpServer.begin();
  Serial.println("[HTTP] Web Server ready on port 80");
}

void RobotHttpServer::loop() {
  _httpServer.handleClient();
}

void RobotHttpServer::setupWifiAp() {
  IPAddress localIp(192, 168, 4, 1);
  IPAddress gateway(192, 168, 4, 1);
  IPAddress subnet(255, 255, 255, 0);

  WiFi.mode(WIFI_AP);
  WiFi.softAPConfig(localIp, gateway, subnet);
  WiFi.softAP(RobotNetConfig::AP_SSID, RobotNetConfig::AP_PASSWORD, 1, 0, 4);

  Serial.print("[AP] WiFi SSID: ");
  Serial.println(RobotNetConfig::AP_SSID);
  Serial.print("[AP] Open browser: http://");
  Serial.println(WiFi.softAPIP());

  _stationConnectedHandler = WiFi.onSoftAPModeStationConnected([this](const WiFiEventSoftAPModeStationConnected& evt) {
    Serial.printf("[AP] Client connected: %02X:%02X:%02X:%02X:%02X:%02X\n",
                  evt.mac[0], evt.mac[1], evt.mac[2], evt.mac[3], evt.mac[4], evt.mac[5]);
    _storage.appendLog("[AP] Client connected");
  });

  _stationDisconnectedHandler = WiFi.onSoftAPModeStationDisconnected([](const WiFiEventSoftAPModeStationDisconnected& evt) {
    (void)evt;
    Serial.println("[AP] Client disconnected");
  });
}

void RobotHttpServer::setupRoutes() {
  _httpServer.on("/", HTTP_GET, [this]() { handleRoot(); });
  _httpServer.on("/cmd", HTTP_ANY, [this]() { handleCmd(); });
  _httpServer.on("/api/status", HTTP_GET, [this]() { handleStatus(); });

  _httpServer.on("/api/script", HTTP_GET, [this]() { handleGetScript(); });
  _httpServer.on("/api/script", HTTP_POST, [this]() { handleSaveScript(); });

  _httpServer.on("/api/run", HTTP_ANY, [this]() { handleRun(); });
  _httpServer.on("/api/stop", HTTP_ANY, [this]() { handleStop(); });

  _httpServer.on("/api/config", HTTP_GET, [this]() { handleGetConfig(); });
  _httpServer.on("/api/config", HTTP_POST, [this]() { handleSaveConfig(); });

  _httpServer.on("/api/logs", HTTP_GET, [this]() { handleGetLogs(); });
  _httpServer.on("/api/logs", HTTP_DELETE, [this]() { handleClearLogs(); });
  _httpServer.on("/api/logs/clear", HTTP_ANY, [this]() { handleClearLogs(); });

  _httpServer.onNotFound([this]() { handleNotFound(); });
}

void RobotHttpServer::sendCorsHeaders() {
  _httpServer.sendHeader("Access-Control-Allow-Origin", "*");
  _httpServer.sendHeader("Access-Control-Allow-Methods", "GET, POST, DELETE, OPTIONS");
  _httpServer.sendHeader("Access-Control-Allow-Headers", "Content-Type");
}

String RobotHttpServer::escapeJson(const String& input) const {
  String out;
  out.reserve(input.length() + 8);
  for (size_t i = 0; i < input.length(); i++) {
    char c = input.charAt(i);
    if (c == '\\') out += "\\\\";
    else if (c == '"') out += "\\\"";
    else if (c == '\n') out += "\\n";
    else if (c == '\r') out += "\\r";
    else out += c;
  }
  return out;
}

void RobotHttpServer::handleRoot() {
  sendCorsHeaders();
  _httpServer.send_P(200, "text/html; charset=utf-8", WEB_UI_HTML);
}

void RobotHttpServer::handleCmd() {
  sendCorsHeaders();
  if (_httpServer.method() == HTTP_OPTIONS) {
    _httpServer.send(204);
    return;
  }

  if (!_httpServer.hasArg("action")) {
    _httpServer.send(400, "application/json", "{\"ok\":false,\"error\":\"Missing action\"}");
    return;
  }

  String act = _httpServer.arg("action");
  if (_httpServer.hasArg("step")) {
    long st = _httpServer.arg("step").toInt();
    if (st < 1 || st > 1000) {
      _httpServer.send(400, "application/json", "{\"ok\":false,\"error\":\"step must be 1..1000\"}");
      return;
    }
    String err;
    if (!_runner.runSingle(act, static_cast<uint16_t>(st), err)) {
      _httpServer.send(400, "application/json", "{\"ok\":false,\"error\":\"" + escapeJson(err) + "\"}");
      return;
    }
    _httpServer.send(200, "application/json",
                     "{\"ok\":true,\"action\":\"" + escapeJson(_motors.getCurrentAction()) +
                     "\",\"step\":" + String(st) + "," + _motors.getPinsJson() +
                     "," + _runner.getStatusJson() + "}");
    return;
  }

  _runner.stop(false);
  _motors.move(act);
  _storage.appendLog("[MANUAL] " + _motors.getCurrentAction(), false);
  _httpServer.send(200, "application/json",
                   "{\"ok\":true,\"action\":\"" + escapeJson(_motors.getCurrentAction()) +
                   "\"," + _motors.getPinsJson() + "," + _runner.getStatusJson() + "}");
}

void RobotHttpServer::handleStatus() {
  sendCorsHeaders();
  String json = "{";
  json += "\"action\":\"" + escapeJson(_motors.getCurrentAction()) + "\",";
  json += _motors.getPinsJson() + ",";
  json += _runner.getStatusJson() + ",";
  json += _storage.getStorageStatusJson();
  json += "}";
  _httpServer.send(200, "application/json", json);
}

void RobotHttpServer::handleGetScript() {
  sendCorsHeaders();
  String script = _storage.loadScript();
  _httpServer.send(200, "text/plain; charset=utf-8", script);
}

void RobotHttpServer::handleSaveScript() {
  sendCorsHeaders();
  String body = _httpServer.hasArg("plain") ? _httpServer.arg("plain") : _httpServer.arg("script");
  body.replace("\r", "");

  String trimmed = body;
  trimmed.trim();
  if (trimmed.length() == 0) {
    _storage.saveScript("");
    _storage.appendLog("[FLASH] Cleared program.txt");
    _httpServer.send(200, "application/json", "{\"ok\":true,\"count\":0}");
    return;
  }

  String err;
  size_t count = 0;
  if (!_runner.validateScript(body, err, count)) {
    _storage.appendLog("[ERR] Save rejected: " + err);
    _httpServer.send(400, "text/plain; charset=utf-8", err);
    return;
  }

  if (!_storage.saveScript(body)) {
    _httpServer.send(500, "text/plain; charset=utf-8", "LittleFS write failed");
    return;
  }

  _storage.appendLog("[FLASH] Saved program (" + String(count) + " steps)");
  _httpServer.send(200, "application/json", "{\"ok\":true,\"count\":" + String(count) + "}");
}

void RobotHttpServer::handleRun() {
  sendCorsHeaders();
  if (_httpServer.method() == HTTP_OPTIONS) {
    _httpServer.send(204);
    return;
  }

  String script = _httpServer.hasArg("plain") ? _httpServer.arg("plain") : "";
  if (script.length() == 0) {
    script = _storage.loadScript();
  }

  String err;
  if (!_runner.runScript(script, err)) {
    _httpServer.send(400, "text/plain; charset=utf-8", err);
    return;
  }
  _httpServer.send(200, "application/json", "{\"ok\":true}");
}

void RobotHttpServer::handleStop() {
  sendCorsHeaders();
  if (_httpServer.method() == HTTP_OPTIONS) {
    _httpServer.send(204);
    return;
  }
  _runner.stop(true);
  _httpServer.send(200, "application/json",
                   "{\"ok\":true,\"action\":\"STOP\"," + _motors.getPinsJson() +
                   "," + _runner.getStatusJson() + "}");
}

void RobotHttpServer::handleGetConfig() {
  sendCorsHeaders();
  String json = "{\"stepMs\":" + String(_storage.getStepMs()) +
                ",\"turnMs\":" + String(_storage.getTurnMs()) + "}";
  _httpServer.send(200, "application/json", json);
}

void RobotHttpServer::handleSaveConfig() {
  sendCorsHeaders();
  uint16_t stepMs = _storage.getStepMs();
  uint16_t turnMs = _storage.getTurnMs();

  if (_httpServer.hasArg("stepMs")) stepMs = static_cast<uint16_t>(_httpServer.arg("stepMs").toInt());
  if (_httpServer.hasArg("turnMs")) turnMs = static_cast<uint16_t>(_httpServer.arg("turnMs").toInt());

  bool ok = _storage.saveEepromConfig(stepMs, turnMs);
  if (!ok) {
    _httpServer.send(500, "text/plain; charset=utf-8", "EEPROM commit failed");
    return;
  }
  _storage.appendLog("[EEPROM] Updated stepMs=" + String(_storage.getStepMs()) +
                     ", turnMs=" + String(_storage.getTurnMs()));
  _httpServer.send(200, "application/json",
                   "{\"ok\":true,\"stepMs\":" + String(_storage.getStepMs()) +
                   ",\"turnMs\":" + String(_storage.getTurnMs()) + "}");
}

void RobotHttpServer::handleGetLogs() {
  sendCorsHeaders();
  _httpServer.send(200, "text/plain; charset=utf-8", _storage.readLogs());
}

void RobotHttpServer::handleClearLogs() {
  sendCorsHeaders();
  if (_httpServer.method() == HTTP_OPTIONS) {
    _httpServer.send(204);
    return;
  }
  _storage.clearLogs();
  _httpServer.send(200, "application/json", "{\"ok\":true}");
}

void RobotHttpServer::handleNotFound() {
  sendCorsHeaders();
  if (_httpServer.method() == HTTP_OPTIONS) {
    _httpServer.send(204);
    return;
  }
  _httpServer.send(404, "text/plain; charset=utf-8", "Not found");
}
