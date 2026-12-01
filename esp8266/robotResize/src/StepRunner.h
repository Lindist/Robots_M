#ifndef STEP_RUNNER_H
#define STEP_RUNNER_H

#include <Arduino.h>
#include "RobotConfig.h"
#include "MotorController.h"
#include "StorageManager.h"

struct StepCommand {
  char action[12];
  uint16_t steps;
};

/**
 * Parses simple line-by-line movement commands (FORWARD/BACKWARD/LEFT/RIGHT/STOP + steps)
 * and executes them non-blockingly using millis() and EEPROM step timings.
 */
class StepRunner {
public:
  StepRunner(MotorController& motors, StorageManager& storage);

  bool validateScript(const String& scriptText, String& outError, size_t& outCount);
  bool runScript(const String& scriptText, String& outError);
  bool runSingle(const String& action, uint16_t steps, String& outError);
  void stop(bool logStop = true);
  void update();

  bool isRunning() const { return _running; }
  String getStatusJson() const;

private:
  bool parseScriptLines(const String& scriptText, StepCommand* outArr, size_t maxItems, size_t& outCount, String& outError) const;
  bool normalizeAction(const String& rawCmd, String& outAction) const;
  bool parsePositiveInt(const String& token, uint16_t& outVal) const;
  void startCurrentStep();
  unsigned long computeDurationMs(const char* action, uint16_t steps) const;

  MotorController& _motors;
  StorageManager& _storage;

  StepCommand _steps[RobotDefaults::MAX_SCRIPT_STEPS];
  size_t _stepCount = 0;
  size_t _currentIndex = 0;
  bool _running = false;
  bool _inGap = false;
  unsigned long _stepStartMs = 0;
  unsigned long _stepDurationMs = 0;
};

#endif
