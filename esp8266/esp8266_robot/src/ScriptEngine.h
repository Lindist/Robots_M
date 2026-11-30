#ifndef SCRIPT_ENGINE_H
#define SCRIPT_ENGINE_H

#include <Arduino.h>
#include <functional>
#include "MotorController.h"

#define MAX_SCRIPT_STEPS 50

struct RobotStep {
  String action;
  unsigned long durationMs;
};

/**
 * Non-blocking step-by-step script execution engine for uploaded robot programs.
 */
class ScriptEngine {
public:
  using StepCallback = std::function<void(int stepIndex, int totalSteps, const RobotStep& step)>;
  using DoneCallback = std::function<void()>;

  explicit ScriptEngine(MotorController& motors);

  int loadFromJson(const String& json);
  void clear();
  bool start();
  void stop();
  void update();

  int getLength() const { return _scriptLength; }
  bool isRunning() const { return _isRunning; }

  void onStep(StepCallback cb) { _stepCallback = cb; }
  void onDone(DoneCallback cb) { _doneCallback = cb; }

private:
  MotorController& _motors;
  RobotStep _steps[MAX_SCRIPT_STEPS];
  int _scriptLength = 0;
  bool _isRunning = false;
  int _currentStepIndex = 0;
  unsigned long _stepStartTime = 0;

  StepCallback _stepCallback;
  DoneCallback _doneCallback;
};

#endif
