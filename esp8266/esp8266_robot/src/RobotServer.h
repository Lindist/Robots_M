#ifndef ROBOT_SERVER_H
#define ROBOT_SERVER_H

#include <Arduino.h>
#include <ESP8266WiFi.h>
#include <ESP8266WebServer.h>
#include <WebSocketsServer.h>

#include "MotorController.h"
#include "SensorManager.h"
#include "FlashStorage.h"
#include "ScriptEngine.h"

/**
 * Coordinates WiFi SoftAP, HTTP endpoints, and WebSocket command routing.
 */
class RobotServer {
public:
  RobotServer(MotorController& motors,
              SensorManager& sensors,
              FlashStorage& storage,
              ScriptEngine& scriptEngine);

  void begin();
  void loop();

  void broadcastStatus();
  void broadcastScriptStep(int stepIndex, int totalSteps, const RobotStep& step);
  void broadcastScriptDone();

private:
  void setupWifiAp();
  void setupHttpRoutes();
  void handleRoot();
  void handleHttpCmd();
  void handleWebSocketEvent(uint8_t num, WStype_t type, uint8_t* payload, size_t length);
  void handleTextCommand(uint8_t num, const String& msg);
  bool parseJsonStringPair(const String& json, String& outKey, String& outValue) const;

  MotorController& _motors;
  SensorManager& _sensors;
  FlashStorage& _storage;
  ScriptEngine& _scriptEngine;

  ESP8266WebServer _httpServer;
  WebSocketsServer _webSocket;

  WiFiEventHandler _stationConnectedHandler;
  WiFiEventHandler _stationDisconnectedHandler;
};

#endif
