#include "StepRunner.h"

StepRunner::StepRunner(MotorController& motors, StorageManager& storage)
  : _motors(motors), _storage(storage) {}

bool StepRunner::normalizeAction(const String& rawCmd, String& outAction) const {
  String cmd = rawCmd;
  cmd.trim();
  cmd.toUpperCase();

  if (cmd == "FORWARD" || cmd == "FWD" || cmd == "F") {
    outAction = "FORWARD";
    return true;
  }
  if (cmd == "BACKWARD" || cmd == "BACK" || cmd == "BWD" || cmd == "B") {
    outAction = "BACKWARD";
    return true;
  }
  if (cmd == "LEFT" || cmd == "L") {
    outAction = "LEFT";
    return true;
  }
  if (cmd == "RIGHT" || cmd == "R") {
    outAction = "RIGHT";
    return true;
  }
  if (cmd == "STOP" || cmd == "S") {
    outAction = "STOP";
    return true;
  }
  return false;
}

bool StepRunner::parsePositiveInt(const String& token, uint16_t& outVal) const {
  if (token.length() == 0 || token.length() > 4) return false;
  for (size_t i = 0; i < token.length(); i++) {
    if (!isDigit(token.charAt(i))) return false;
  }
  long val = token.toInt();
  if (val < 1 || val > 1000) return false;
  outVal = static_cast<uint16_t>(val);
  return true;
}

bool StepRunner::parseScriptLines(const String& scriptText,
                                  StepCommand* outArr,
                                  size_t maxItems,
                                  size_t& outCount,
                                  String& outError) const {
  outCount = 0;
  outError = "";

  int start = 0;
  int lineNum = 0;
  int len = scriptText.length();

  while (start <= len) {
    int nl = scriptText.indexOf('\n', start);
    if (nl < 0) nl = len;

    String line = scriptText.substring(start, nl);
    line.replace("\r", "");
    line.trim();
    lineNum++;

    if (line.length() > 0 && !line.startsWith("#") && !line.startsWith("//")) {
      if (outCount >= maxItems) {
        outError = "Too many lines (max " + String(maxItems) + ")";
        return false;
      }

      // Split into command and optional step count (separated by space, tab, or comma)
      line.replace(",", " ");
      line.replace("\t", " ");
      int spaceIdx = line.indexOf(' ');
      String cmdToken = (spaceIdx < 0) ? line : line.substring(0, spaceIdx);
      String argToken = (spaceIdx < 0) ? "" : line.substring(spaceIdx + 1);
      cmdToken.trim();
      argToken.trim();

      String action;
      if (!normalizeAction(cmdToken, action)) {
        outError = "Line " + String(lineNum) + ": unknown command '" + cmdToken + "'";
        return false;
      }

      uint16_t stepCount = 1;
      if (argToken.length() > 0) {
        // Reject extra tokens after step count
        if (argToken.indexOf(' ') >= 0) {
          outError = "Line " + String(lineNum) + ": unexpected extra arguments";
          return false;
        }
        if (!parsePositiveInt(argToken, stepCount)) {
          outError = "Line " + String(lineNum) + ": step must be integer 1..1000";
          return false;
        }
      }

      StepCommand& item = outArr[outCount++];
      action.toCharArray(item.action, sizeof(item.action));
      item.steps = stepCount;
    }

    if (nl == len) break;
    start = nl + 1;
  }

  if (outCount == 0) {
    outError = "Script is empty";
    return false;
  }
  return true;
}

bool StepRunner::validateScript(const String& scriptText, String& outError, size_t& outCount) {
  StepCommand temp[RobotDefaults::MAX_SCRIPT_STEPS];
  return parseScriptLines(scriptText, temp, RobotDefaults::MAX_SCRIPT_STEPS, outCount, outError);
}

bool StepRunner::runScript(const String& scriptText, String& outError) {
  stop(false);
  size_t count = 0;
  if (!parseScriptLines(scriptText, _steps, RobotDefaults::MAX_SCRIPT_STEPS, count, outError)) {
    _storage.appendLog("[ERR] " + outError);
    return false;
  }

  _stepCount = count;
  _currentIndex = 0;
  _running = true;
  _inGap = false;
  _storage.appendLog("[RUN] Started program (" + String(_stepCount) + " commands)");
  startCurrentStep();
  return true;
}

bool StepRunner::runSingle(const String& action, uint16_t steps, String& outError) {
  String normalized;
  if (!normalizeAction(action, normalized)) {
    outError = "Unknown action '" + action + "'";
    return false;
  }
  if (steps < 1 || steps > 1000) {
    outError = "Step must be 1..1000";
    return false;
  }

  stop(false);
  normalized.toCharArray(_steps[0].action, sizeof(_steps[0].action));
  _steps[0].steps = steps;
  _stepCount = 1;
  _currentIndex = 0;
  _running = true;
  _inGap = false;
  _storage.appendLog("[MANUAL] " + normalized + " x" + String(steps));
  startCurrentStep();
  return true;
}

void StepRunner::stop(bool logStop) {
  bool wasRunning = _running;
  _running = false;
  _inGap = false;
  _stepCount = 0;
  _currentIndex = 0;
  _motors.stop();
  if (logStop && wasRunning) {
    _storage.appendLog("[STOP] Program stopped");
  }
}

unsigned long StepRunner::computeDurationMs(const char* action, uint16_t steps) const {
  String act(action);
  unsigned long perStep = (act == "LEFT" || act == "RIGHT")
                            ? _storage.getTurnMs()
                            : _storage.getStepMs();
  return perStep * static_cast<unsigned long>(steps);
}

void StepRunner::startCurrentStep() {
  if (_currentIndex >= _stepCount) {
    _motors.stop();
    _running = false;
    _storage.appendLog("[RUN] Completed");
    return;
  }

  const StepCommand& cmd = _steps[_currentIndex];
  _stepDurationMs = computeDurationMs(cmd.action, cmd.steps);
  _stepStartMs = millis();
  _inGap = false;

  _motors.move(String(cmd.action));
  _storage.appendLog("[STEP " + String(_currentIndex + 1) + "/" + String(_stepCount) + "] " +
                     String(cmd.action) + " x" + String(cmd.steps) +
                     " (" + String(_stepDurationMs) + " ms)");
}

void StepRunner::update() {
  if (!_running) return;

  unsigned long now = millis();
  if (now - _stepStartMs < _stepDurationMs) return;

  if (!_inGap) {
    if (_currentIndex + 1 < _stepCount) {
      _motors.stop();
      _inGap = true;
      _stepStartMs = now;
      _stepDurationMs = RobotDefaults::STEP_GAP_MS;
    } else {
      _motors.stop();
      _running = false;
      _inGap = false;
      _storage.appendLog("[RUN] Completed");
    }
  } else {
    _currentIndex++;
    startCurrentStep();
  }
}

String StepRunner::getStatusJson() const {
  unsigned long remainingMs = 0;
  if (_running) {
    unsigned long elapsed = millis() - _stepStartMs;
    if (elapsed < _stepDurationMs) {
      remainingMs = _stepDurationMs - elapsed;
    }
  }

  return "\"runner\":{\"running\":" + String(_running ? "true" : "false") +
         ",\"currentStep\":" + String(_running ? (_currentIndex + 1) : 0) +
         ",\"totalSteps\":" + String(_stepCount) +
         ",\"remainingMs\":" + String(remainingMs) + "}";
}
