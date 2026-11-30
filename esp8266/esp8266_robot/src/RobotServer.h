#ifndef ROBOT_SERVER_H
#define ROBOT_SERVER_H

#include <Arduino.h>
#include <ESP8266WiFi.h>
#include <ESP8266WebServer.h>
#include <WebSocketsServer.h>

#include "MotorController.h"
#include "SensorManager.h"
#include "FlashStorage.h"
#include "BytecodeVM.h"

/**
 * Coordinates WiFi SoftAP, HTTP endpoints, and WebSocket command routing.
 */
class RobotServer {
public:
  RobotServer(MotorController& motors,
              SensorManager& sensors,
              FlashStorage& storage,
              BytecodeVM& vm);

  void begin();
  void loop();

  void broadcastStatus();
  void broadcastVmAction(int pc, int totalOps, const String& action, unsigned long ms);
  void broadcastVmLog(const String& message);
  void broadcastScriptDone();
  void broadcastError(const String& message);

private:
  void setupWifiAp();
  void setupHttpRoutes();
  void handleRoot();
  void handleHttpCmd();
  void handleWebSocketEvent(uint8_t num, WStype_t type, uint8_t* payload, size_t length);
  void handleTextCommand(uint8_t num, const String& msg);
  bool extractJsonStringField(const String& json, const String& field, String& outValue) const;
  bool parseJsonStringPair(const String& json, String& outKey, String& outValue) const;
  String escapeJson(const String& input) const;

  MotorController& _motors;
  SensorManager& _sensors;
  FlashStorage& _storage;
  BytecodeVM& _vm;

  ESP8266WebServer _httpServer;
  WebSocketsServer _webSocket;

  WiFiEventHandler _stationConnectedHandler;
  WiFiEventHandler _stationDisconnectedHandler;
};

#endif
