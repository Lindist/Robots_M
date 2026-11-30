#include "ScriptEngine.h"

ScriptEngine::ScriptEngine(MotorController& motors) : _motors(motors) {}

int ScriptEngine::loadFromJson(const String& json) {
  _scriptLength = 0;
  int searchIdx = 0;

  while (_scriptLength < MAX_SCRIPT_STEPS) {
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

    _steps[_scriptLength].action = act;
    _steps[_scriptLength].durationMs = msVal;
    _scriptLength++;
    searchIdx = msEnd;
  }

  return _scriptLength;
}

void ScriptEngine::clear() {
  _isRunning = false;
  _scriptLength = 0;
  _currentStepIndex = 0;
}

bool ScriptEngine::start() {
  if (_scriptLength <= 0) {
    return false;
  }

  _isRunning = true;
  _currentStepIndex = 0;
  _stepStartTime = millis();
  _motors.move(_steps[0].action);
  if (_stepCallback) {
    _stepCallback(_currentStepIndex, _scriptLength, _steps[0]);
  }
  Serial.printf("[SCRIPT] เริ่มรันโปรแกรม (%d ขั้นตอน)\n", _scriptLength);
  return true;
}

void ScriptEngine::stop() {
  _isRunning = false;
}

void ScriptEngine::update() {
  if (!_isRunning) return;

  if (millis() - _stepStartTime >= _steps[_currentStepIndex].durationMs) {
    _currentStepIndex++;
    if (_currentStepIndex < _scriptLength) {
      _stepStartTime = millis();
      _motors.move(_steps[_currentStepIndex].action);
      if (_stepCallback) {
        _stepCallback(_currentStepIndex, _scriptLength, _steps[_currentStepIndex]);
      }
    } else {
      _isRunning = false;
      _motors.stop();
      if (_doneCallback) {
        _doneCallback();
      }
      Serial.println("[SCRIPT] รันครบทุกขั้นตอนแล้ว!");
    }
  }
}
