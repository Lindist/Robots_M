#ifndef BYTECODE_VM_H
#define BYTECODE_VM_H

#include <Arduino.h>
#include <functional>
#include "MotorController.h"
#include "SensorManager.h"
#include "FlashStorage.h"

#define MAX_VM_INSTRUCTIONS 256
#define MAX_VM_STRINGS      48
#define MAX_VM_VARS         32
#define MAX_VM_STACK        32
#define MAX_VM_KEYS         8
#define MAX_OPS_PER_TICK    32

enum VMOpCode : uint8_t {
  OP_NOP            = 0,
  OP_PUSH_NUM       = 1,
  OP_PUSH_BOOL      = 2,
  OP_PUSH_STR       = 3,
  OP_PUSH_UNIT      = 4,
  OP_PUSH_NULL      = 5,
  OP_POP            = 6,
  OP_LOAD           = 7,
  OP_STORE          = 8,
  OP_ADD            = 9,
  OP_SUB            = 10,
  OP_MUL            = 11,
  OP_DIV            = 12,
  OP_MOD            = 13,
  OP_NEG            = 14,
  OP_NOT            = 15,
  OP_TO_BOOL        = 16,
  OP_EQ             = 17,
  OP_NEQ            = 18,
  OP_LT             = 19,
  OP_LTE            = 20,
  OP_GT             = 21,
  OP_GTE            = 22,
  OP_JMP            = 23,
  OP_JMP_FALSE      = 24,
  OP_JMP_FALSE_KEEP = 25,
  OP_JMP_TRUE_KEEP  = 26,
  OP_MOVE           = 27,
  OP_WAIT           = 28,
  OP_SENSOR_GET     = 29,
  OP_SENSOR_PUT     = 30,
  OP_KEY_PRESSED    = 31,
  OP_KEY_LAST       = 32,
  OP_KEY_WAIT       = 33,
  OP_LOG            = 34,
  OP_HALT           = 35
};

enum VMUnitCode : int16_t {
  UNIT_MS  = 0,
  UNIT_S   = 1,
  UNIT_CM  = 2,
  UNIT_M   = 3,
  UNIT_DEG = 4
};

enum VMActionCode : int16_t {
  ACT_STOP     = 0,
  ACT_FORWARD  = 1,
  ACT_BACKWARD = 2,
  ACT_LEFT     = 3,
  ACT_RIGHT    = 4,
  ACT_WAIT     = 5
};

enum VMValueType : uint8_t {
  VAL_NULL = 0,
  VAL_NUM  = 1,
  VAL_BOOL = 2,
  VAL_STR  = 3,
  VAL_UNIT = 4
};

enum VMState : uint8_t {
  VM_IDLE       = 0,
  VM_RUNNING    = 1,
  VM_WAIT_TIMER = 2,
  VM_WAIT_KEY   = 3
};

struct VMInstruction {
  uint8_t op = OP_NOP;
  int16_t argI = 0;
  float argF = 0.0f;
};

struct VMValue {
  VMValueType type = VAL_NULL;
  float numVal = 0.0f;
  String strVal;
};

/**
 * Stack-based non-blocking Bytecode Rule Engine for autonomous execution
 * of the full Web IDE robot language on ESP8266.
 */
class BytecodeVM {
public:
  using ActionCallback = std::function<void(int pc, int totalOps, const String& action, unsigned long ms)>;
  using LogCallback = std::function<void(const String& message)>;
  using SensorPutCallback = std::function<void(const String& key, const String& value)>;
  using DoneCallback = std::function<void()>;
  using ErrorCallback = std::function<void(const String& message)>;

  BytecodeVM(MotorController& motors, SensorManager& sensors, FlashStorage& storage);

  int loadFromJson(const String& json);
  void clear();
  bool start();
  void stop();
  void update();

  void onKeyDown(const String& key);
  void onKeyUp(const String& key);
  void clearKeys();

  int getLength() const { return _codeLength; }
  bool isRunning() const { return _state != VM_IDLE; }

  void onAction(ActionCallback cb) { _actionCallback = cb; }
  void onLog(LogCallback cb) { _logCallback = cb; }
  void onSensorPut(SensorPutCallback cb) { _sensorPutCallback = cb; }
  void onDone(DoneCallback cb) { _doneCallback = cb; }
  void onError(ErrorCallback cb) { _errorCallback = cb; }

private:
  int loadBytecodeJson(const String& json);
  int loadLegacyStepsJson(const String& json);
  void resetRuntimeState();
  void fail(const String& msg);

  bool push(const VMValue& val);
  bool pop(VMValue& outVal);
  VMValue* peek();

  float resolveUnitMs(float val, int16_t unitCode) const;
  bool resolveCommandMs(int16_t actionCode, const VMValue& arg, unsigned long& outMs);
  const char* actionCodeToName(int16_t actionCode) const;

  bool isTruthy(const VMValue& v) const;
  float toNumber(const VMValue& v) const;
  String formatNumber(float v) const;
  String valueToString(const VMValue& v) const;
  bool parseNumberString(const String& s, float& outNum) const;
  bool valuesEqual(const VMValue& a, const VMValue& b) const;

  String normalizeKey(const String& raw) const;
  bool isKeyPressed(const String& raw) const;

  MotorController& _motors;
  SensorManager& _sensors;
  FlashStorage& _storage;

  VMInstruction _code[MAX_VM_INSTRUCTIONS];
  int _codeLength = 0;

  String _strings[MAX_VM_STRINGS];
  int _stringCount = 0;

  VMValue _vars[MAX_VM_VARS];
  int _varCount = 0;

  VMValue _stack[MAX_VM_STACK];
  int _sp = 0;

  VMState _state = VM_IDLE;
  int _pc = 0;
  unsigned long _waitStartMs = 0;
  unsigned long _waitDurationMs = 0;

  String _pressedKeys[MAX_VM_KEYS];
  bool _pressedUsed[MAX_VM_KEYS] = {false};
  String _lastKey;
  String _waitTargetKey;

  ActionCallback _actionCallback;
  LogCallback _logCallback;
  SensorPutCallback _sensorPutCallback;
  DoneCallback _doneCallback;
  ErrorCallback _errorCallback;
};

#endif
