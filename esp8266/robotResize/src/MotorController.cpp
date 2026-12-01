#include "MotorController.h"

MotorController::MotorController(uint8_t m1Fwd, uint8_t m1Rev, uint8_t m2Fwd, uint8_t m2Rev)
  : _m1Fwd(m1Fwd), _m1Rev(m1Rev), _m2Fwd(m2Fwd), _m2Rev(m2Rev) {}

void MotorController::begin() {
  pinMode(_m1Fwd, OUTPUT);
  pinMode(_m1Rev, OUTPUT);
  pinMode(_m2Fwd, OUTPUT);
  pinMode(_m2Rev, OUTPUT);
  stop();
}

void MotorController::setPins(int d1, int d2, int d5, int d6) {
  _d1 = d1;
  _d2 = d2;
  _d5 = d5;
  _d6 = d6;
  digitalWrite(_m1Fwd, d1 ? HIGH : LOW);
  digitalWrite(_m1Rev, d2 ? HIGH : LOW);
  digitalWrite(_m2Fwd, d5 ? HIGH : LOW);
  digitalWrite(_m2Rev, d6 ? HIGH : LOW);
}

void MotorController::move(const String& action) {
  String cmd = action;
  cmd.trim();
  cmd.toUpperCase();

  if (cmd == "FORWARD" || cmd == "FWD" || cmd == "F") {
    _currentAction = "FORWARD";
    setPins(1, 0, 1, 0);
  } else if (cmd == "BACKWARD" || cmd == "BACK" || cmd == "BWD" || cmd == "B") {
    _currentAction = "BACKWARD";
    setPins(0, 1, 0, 1);
  } else if (cmd == "LEFT" || cmd == "L") {
    _currentAction = "LEFT";
    setPins(0, 1, 1, 0);
  } else if (cmd == "RIGHT" || cmd == "R") {
    _currentAction = "RIGHT";
    setPins(1, 0, 0, 1);
  } else {
    _currentAction = "STOP";
    setPins(0, 0, 0, 0);
  }

  Serial.printf("[MOTOR] %s | D1:%d D2:%d D5:%d D6:%d\n",
                _currentAction.c_str(), _d1, _d2, _d5, _d6);
}

void MotorController::stop() {
  move("STOP");
}

String MotorController::getPinsJson() const {
  return "\"pins\":{\"d1\":" + String(_d1) +
         ",\"d2\":" + String(_d2) +
         ",\"d5\":" + String(_d5) +
         ",\"d6\":" + String(_d6) + "}";
}
