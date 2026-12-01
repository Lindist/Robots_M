#ifndef ROBOT_HTTP_SERVER_H
#define ROBOT_HTTP_SERVER_H

#include <Arduino.h>
#include <ESP8266WiFi.h>
#include <ESP8266WebServer.h>

#include "MotorController.h"
#include "StorageManager.h"
#include "StepRunner.h"

/**
 * Coordinates WiFi SoftAP and HTTP API / embedded Web UI on port 80.
 */
class RobotHttpServer {
public:
  RobotHttpServer(MotorController& motors, StorageManager& storage, StepRunner& runner);

  void begin();
  void loop();

private:
  void setupWifiAp();
  void setupRoutes();
  void sendCorsHeaders();
  String escapeJson(const String& input) const;

  void handleRoot();
  void handleCmd();
  void handleStatus();
  void handleGetScript();
  void handleSaveScript();
  void handleRun();
  void handleStop();
  void handleGetConfig();
  void handleSaveConfig();
  void handleGetLogs();
  void handleClearLogs();
  void handleNotFound();

  MotorController& _motors;
  StorageManager& _storage;
  StepRunner& _runner;
  ESP8266WebServer _httpServer;

  WiFiEventHandler _stationConnectedHandler;
  WiFiEventHandler _stationDisconnectedHandler;
};

#endif
