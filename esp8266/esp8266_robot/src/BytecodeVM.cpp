#include "BytecodeVM.h"
#include <math.h>
#include <stdlib.h>

namespace {

int skipWhitespace(const String& s, int pos) {
  int len = (int)s.length();
  while (pos < len) {
    char c = s[pos];
    if (c == ' ' || c == '\t' || c == '\r' || c == '\n') {
      pos++;
    } else {
      break;
    }
  }
  return pos;
}

bool readJsonString(const String& s, int& pos, String& outStr) {
  int len = (int)s.length();
  pos = skipWhitespace(s, pos);
  if (pos >= len || s[pos] != '"') return false;
  pos++;

  outStr = "";
  while (pos < len) {
    char c = s[pos++];
    if (c == '"') {
      return true;
    }
    if (c == '\\' && pos < len) {
      char esc = s[pos++];
      switch (esc) {
        case '"':  outStr += '"';  break;
        case '\\': outStr += '\\'; break;
        case '/':  outStr += '/';  break;
        case 'n':  outStr += '\n'; break;
        case 'r':  outStr += '\r'; break;
        case 't':  outStr += '\t'; break;
        default:   outStr += esc;  break;
      }
    } else {
      outStr += c;
    }
  }
  return false;
}

bool readJsonFloat(const String& s, int& pos, float& outVal) {
  int len = (int)s.length();
  pos = skipWhitespace(s, pos);
  int start = pos;
  if (pos < len && (s[pos] == '-' || s[pos] == '+')) pos++;
  bool hasDigit = false;
  while (pos < len) {
    char c = s[pos];
    if ((c >= '0' && c <= '9') || c == '.' || c == 'e' || c == 'E' ||
        ((c == '-' || c == '+') && pos > start && (s[pos - 1] == 'e' || s[pos - 1] == 'E'))) {
      if (c >= '0' && c <= '9') hasDigit = true;
      pos++;
    } else {
      break;
    }
  }
  if (!hasDigit) return false;
  outVal = s.substring(start, pos).toFloat();
  return true;
}

int findJsonKeyOutsideStrings(const String& s, const char* key, int fromPos = 0) {
  int len = (int)s.length();
  int keyLen = strlen(key);
  bool inString = false;
  for (int i = fromPos; i < len; i++) {
    char c = s[i];
    if (inString) {
      if (c == '\\') {
        i++;
      } else if (c == '"') {
        inString = false;
      }
      continue;
    }
    if (c == '"') {
      if (i + 1 + keyLen < len && s[i + 1 + keyLen] == '"') {
        bool match = true;
        for (int k = 0; k < keyLen; k++) {
          if (s[i + 1 + k] != key[k]) {
            match = false;
            break;
          }
        }
        if (match) {
          int afterQuote = skipWhitespace(s, i + 2 + keyLen);
          if (afterQuote < len && s[afterQuote] == ':') {
            return afterQuote + 1;
          }
        }
      }
      inString = true;
    }
  }
  return -1;
}

} // namespace

BytecodeVM::BytecodeVM(MotorController& motors, SensorManager& sensors, FlashStorage& storage)
  : _motors(motors), _sensors(sensors), _storage(storage) {}

int BytecodeVM::loadFromJson(const String& json) {
  stop();
  _codeLength = 0;
  _stringCount = 0;
  _varCount = 0;

  if (findJsonKeyOutsideStrings(json, "ops") >= 0) {
    return loadBytecodeJson(json);
  }
  if (findJsonKeyOutsideStrings(json, "steps") >= 0) {
    return loadLegacyStepsJson(json);
  }
  return 0;
}

int BytecodeVM::loadBytecodeJson(const String& json) {
  int len = (int)json.length();

  int varsPos = findJsonKeyOutsideStrings(json, "vars");
  if (varsPos >= 0) {
    float v = 0;
    if (readJsonFloat(json, varsPos, v)) {
      _varCount = constrain((int)lroundf(v), 0, MAX_VM_VARS);
    }
  }

  int strPos = findJsonKeyOutsideStrings(json, "strings");
  if (strPos >= 0) {
    strPos = skipWhitespace(json, strPos);
    if (strPos < len && json[strPos] == '[') {
      strPos++;
      while (strPos < len) {
        strPos = skipWhitespace(json, strPos);
        if (strPos >= len || json[strPos] == ']') break;
        if (json[strPos] == ',') {
          strPos++;
          continue;
        }
        String item;
        if (!readJsonString(json, strPos, item)) break;
        if (_stringCount < MAX_VM_STRINGS) {
          _strings[_stringCount++] = item;
        }
      }
    }
  }

  int opsPos = findJsonKeyOutsideStrings(json, "ops");
  if (opsPos < 0) return 0;

  opsPos = skipWhitespace(json, opsPos);
  if (opsPos >= len || json[opsPos] != '[') return 0;
  opsPos++;

  while (opsPos < len && _codeLength < MAX_VM_INSTRUCTIONS) {
    opsPos = skipWhitespace(json, opsPos);
    if (opsPos >= len || json[opsPos] == ']') break;
    if (json[opsPos] == ',') {
      opsPos++;
      continue;
    }
    if (json[opsPos] != '[') break;
    opsPos++;

    VMInstruction instr;
    float nums[3] = {0.0f, 0.0f, 0.0f};
    int count = 0;
    while (opsPos < len) {
      opsPos = skipWhitespace(json, opsPos);
      if (opsPos >= len) break;
      if (json[opsPos] == ']') {
        opsPos++;
        break;
      }
      if (json[opsPos] == ',') {
        opsPos++;
        continue;
      }
      float val = 0;
      if (!readJsonFloat(json, opsPos, val)) break;
      if (count < 3) {
        nums[count++] = val;
      }
    }

    if (count >= 1) {
      instr.op = (uint8_t)lroundf(nums[0]);
      instr.argI = (count >= 2) ? (int16_t)lroundf(nums[1]) : 0;
      instr.argF = (count >= 3) ? nums[2] : 0.0f;
      _code[_codeLength++] = instr;
    }
  }

  return _codeLength;
}

int BytecodeVM::loadLegacyStepsJson(const String& json) {
  int searchIdx = 0;
  while (_codeLength + 2 < MAX_VM_INSTRUCTIONS) {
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
    unsigned long msVal = (unsigned long)json.substring(msStart, msEnd).toInt();

    int16_t actCode = ACT_STOP;
    if (act == "FORWARD") actCode = ACT_FORWARD;
    else if (act == "BACKWARD") actCode = ACT_BACKWARD;
    else if (act == "LEFT") actCode = ACT_LEFT;
    else if (act == "RIGHT") actCode = ACT_RIGHT;

    VMInstruction pushDur;
    pushDur.op = OP_PUSH_UNIT;
    pushDur.argI = UNIT_MS;
    pushDur.argF = (float)msVal;
    _code[_codeLength++] = pushDur;

    VMInstruction moveOp;
    moveOp.op = OP_MOVE;
    moveOp.argI = actCode;
    moveOp.argF = 1.0f;
    _code[_codeLength++] = moveOp;

    VMInstruction popOp;
    popOp.op = OP_POP;
    _code[_codeLength++] = popOp;

    searchIdx = msEnd;
  }

  if (_codeLength > 0 && _codeLength < MAX_VM_INSTRUCTIONS) {
    VMInstruction haltOp;
    haltOp.op = OP_HALT;
    _code[_codeLength++] = haltOp;
  }

  return _codeLength;
}

void BytecodeVM::resetRuntimeState() {
  _sp = 0;
  _pc = 0;
  _waitStartMs = 0;
  _waitDurationMs = 0;
  _waitTargetKey = "";
  for (int i = 0; i < MAX_VM_VARS; i++) {
    _vars[i] = VMValue();
  }
  for (int i = 0; i < MAX_VM_STACK; i++) {
    _stack[i] = VMValue();
  }
}

void BytecodeVM::clear() {
  stop();
  _codeLength = 0;
  _stringCount = 0;
  _varCount = 0;
  resetRuntimeState();
}

bool BytecodeVM::start() {
  if (_codeLength <= 0) {
    return false;
  }
  resetRuntimeState();
  _state = VM_RUNNING;
  Serial.printf("[VM] เริ่มรันโปรแกรม Bytecode (%d คำสั่ง, %d ตัวแปร)\n", _codeLength, _varCount);
  return true;
}

void BytecodeVM::stop() {
  if (_state != VM_IDLE) {
    _state = VM_IDLE;
    _waitTargetKey = "";
    Serial.println("[VM] หยุดการทำงานของโปรแกรม");
  }
}

void BytecodeVM::fail(const String& msg) {
  _state = VM_IDLE;
  _motors.stop();
  Serial.printf("[VM ERROR] %s\n", msg.c_str());
  if (_errorCallback) {
    _errorCallback(msg);
  }
}

bool BytecodeVM::push(const VMValue& val) {
  if (_sp >= MAX_VM_STACK) {
    fail("VM Stack Overflow");
    return false;
  }
  _stack[_sp++] = val;
  return true;
}

bool BytecodeVM::pop(VMValue& outVal) {
  if (_sp <= 0) {
    fail("VM Stack Underflow");
    return false;
  }
  outVal = _stack[--_sp];
  _stack[_sp] = VMValue();
  return true;
}

VMValue* BytecodeVM::peek() {
  if (_sp <= 0) {
    fail("VM Stack Empty");
    return nullptr;
  }
  return &_stack[_sp - 1];
}

float BytecodeVM::resolveUnitMs(float val, int16_t unitCode) const {
  const CalibrationConfig& cal = _storage.getConfig();
  switch (unitCode) {
    case UNIT_MS:  return val;
    case UNIT_S:   return val * 1000.0f;
    case UNIT_CM:  return val * (float)cal.cm;
    case UNIT_M:   return val * (float)cal.meter;
    case UNIT_DEG: return val * ((float)cal.turn / 90.0f);
    default:       return val;
  }
}

bool BytecodeVM::resolveCommandMs(int16_t actionCode, const VMValue& arg, unsigned long& outMs) {
  if (arg.type == VAL_UNIT) {
    long ms = lroundf(arg.numVal);
    outMs = (ms > 0) ? (unsigned long)ms : 0;
    return true;
  }

  float num = 0.0f;
  bool hasUnit = false;
  int16_t unitCode = UNIT_MS;

  if (arg.type == VAL_STR) {
    String s = arg.strVal;
    s.trim();
    int len = (int)s.length();
    int idx = 0;
    bool hasDigit = false;
    bool hasDot = false;
    while (idx < len) {
      char c = s[idx];
      if (c >= '0' && c <= '9') {
        hasDigit = true;
        idx++;
      } else if (c == '.' && !hasDot) {
        hasDot = true;
        idx++;
      } else {
        break;
      }
    }
    if (!hasDigit) {
      fail("ค่าเวลา/ระยะทางไม่ถูกต้อง: \"" + arg.strVal + "\"");
      return false;
    }
    num = s.substring(0, idx).toFloat();
    String unitStr = s.substring(idx);
    unitStr.trim();
    unitStr.toLowerCase();
    if (unitStr.length() > 0) {
      hasUnit = true;
      if (unitStr == "ms") unitCode = UNIT_MS;
      else if (unitStr == "s") unitCode = UNIT_S;
      else if (unitStr == "cm") unitCode = UNIT_CM;
      else if (unitStr == "m") unitCode = UNIT_M;
      else if (unitStr == "deg") unitCode = UNIT_DEG;
      else {
        fail("ไม่รู้จักหน่วยเวลา/ระยะทาง: \"" + arg.strVal + "\"");
        return false;
      }
    }
  } else {
    num = toNumber(arg);
  }

  if (isnan(num) || num < 0.0f) {
    fail("ค่าเวลา/ระยะทางไม่ถูกต้อง: \"" + valueToString(arg) + "\"");
    return false;
  }

  if (hasUnit) {
    long ms = lroundf(resolveUnitMs(num, unitCode));
    outMs = (ms > 0) ? (unsigned long)ms : 0;
    return true;
  }

  const CalibrationConfig& cal = _storage.getConfig();
  if (actionCode == ACT_LEFT || actionCode == ACT_RIGHT) {
    outMs = (unsigned long)lroundf((num / 90.0f) * (float)cal.turn);
  } else if (actionCode == ACT_WAIT) {
    outMs = (unsigned long)lroundf(num * 1000.0f);
  } else {
    outMs = (unsigned long)lroundf(num);
  }
  return true;
}

const char* BytecodeVM::actionCodeToName(int16_t actionCode) const {
  switch (actionCode) {
    case ACT_FORWARD:  return "FORWARD";
    case ACT_BACKWARD: return "BACKWARD";
    case ACT_LEFT:     return "LEFT";
    case ACT_RIGHT:    return "RIGHT";
    default:           return "STOP";
  }
}

bool BytecodeVM::isTruthy(const VMValue& v) const {
  switch (v.type) {
    case VAL_NULL: return false;
    case VAL_BOOL: return v.numVal != 0.0f;
    case VAL_NUM:
    case VAL_UNIT: return v.numVal != 0.0f && !isnan(v.numVal);
    case VAL_STR:  return v.strVal.length() > 0;
    default:       return false;
  }
}

float BytecodeVM::toNumber(const VMValue& v) const {
  switch (v.type) {
    case VAL_NUM:
    case VAL_UNIT: return v.numVal;
    case VAL_BOOL: return (v.numVal != 0.0f) ? 1.0f : 0.0f;
    case VAL_NULL: return 0.0f;
    case VAL_STR: {
      float out = 0.0f;
      if (parseNumberString(v.strVal, out)) return out;
      return NAN;
    }
    default: return 0.0f;
  }
}

String BytecodeVM::formatNumber(float v) const {
  if (isnan(v)) return "NaN";
  if (isinf(v)) return v > 0 ? "Infinity" : "-Infinity";
  float rounded = roundf(v);
  if (fabsf(v - rounded) < 0.0001f && fabsf(rounded) < 2000000000.0f) {
    return String((long)rounded);
  }
  String s = String(v, 3);
  while (s.endsWith("0")) s.remove(s.length() - 1);
  if (s.endsWith(".")) s.remove(s.length() - 1);
  return s;
}

String BytecodeVM::valueToString(const VMValue& v) const {
  switch (v.type) {
    case VAL_NULL: return "null";
    case VAL_BOOL: return (v.numVal != 0.0f) ? "true" : "false";
    case VAL_NUM:  return formatNumber(v.numVal);
    case VAL_UNIT: return String((long)lroundf(v.numVal)) + "ms";
    case VAL_STR:  return v.strVal;
    default:       return "";
  }
}

bool BytecodeVM::parseNumberString(const String& s, float& outNum) const {
  String trimmed = s;
  trimmed.trim();
  int len = (int)trimmed.length();
  if (len == 0) return false;

  int i = 0;
  if (trimmed[i] == '+' || trimmed[i] == '-') i++;
  bool hasDigit = false;
  bool hasDot = false;
  while (i < len) {
    char c = trimmed[i];
    if (c >= '0' && c <= '9') {
      hasDigit = true;
    } else if (c == '.' && !hasDot) {
      hasDot = true;
    } else {
      return false;
    }
    i++;
  }
  if (!hasDigit) return false;
  outNum = trimmed.toFloat();
  return true;
}

bool BytecodeVM::valuesEqual(const VMValue& a, const VMValue& b) const {
  if (a.type == VAL_STR && b.type == VAL_STR) {
    return a.strVal == b.strVal;
  }
  if (a.type == VAL_BOOL && b.type == VAL_BOOL) {
    return (a.numVal != 0.0f) == (b.numVal != 0.0f);
  }
  if (a.type == VAL_NULL && b.type == VAL_NULL) {
    return true;
  }
  if ((a.type == VAL_NUM || a.type == VAL_UNIT) &&
      (b.type == VAL_NUM || b.type == VAL_UNIT)) {
    return fabsf(a.numVal - b.numVal) < 0.0001f;
  }
  return false;
}

String BytecodeVM::normalizeKey(const String& raw) const {
  String s = raw;
  s.trim();
  s.toLowerCase();
  if (s == " " || s == "spacebar" || s == "space") return "space";
  if (s.startsWith("key") && s.length() == 4) return s.substring(3);
  return s;
}

bool BytecodeVM::isKeyPressed(const String& raw) const {
  String norm = normalizeKey(raw);
  if (norm.length() == 0) return false;
  for (int i = 0; i < MAX_VM_KEYS; i++) {
    if (_pressedUsed[i] && _pressedKeys[i] == norm) {
      return true;
    }
  }
  return false;
}

void BytecodeVM::onKeyDown(const String& key) {
  String norm = normalizeKey(key);
  if (norm.length() == 0) return;

  _lastKey = key;

  bool exists = false;
  for (int i = 0; i < MAX_VM_KEYS; i++) {
    if (_pressedUsed[i] && _pressedKeys[i] == norm) {
      exists = true;
      break;
    }
  }
  if (!exists) {
    for (int i = 0; i < MAX_VM_KEYS; i++) {
      if (!_pressedUsed[i]) {
        _pressedUsed[i] = true;
        _pressedKeys[i] = norm;
        break;
      }
    }
  }

  if (_state == VM_WAIT_KEY) {
    if (_waitTargetKey.length() == 0 || _waitTargetKey == norm) {
      VMValue keyVal;
      keyVal.type = VAL_STR;
      keyVal.strVal = _lastKey;
      if (push(keyVal)) {
        _waitTargetKey = "";
        _state = VM_RUNNING;
      }
    }
  }
}

void BytecodeVM::onKeyUp(const String& key) {
  String norm = normalizeKey(key);
  for (int i = 0; i < MAX_VM_KEYS; i++) {
    if (_pressedUsed[i] && _pressedKeys[i] == norm) {
      _pressedUsed[i] = false;
      _pressedKeys[i] = "";
    }
  }
}

void BytecodeVM::clearKeys() {
  for (int i = 0; i < MAX_VM_KEYS; i++) {
    _pressedUsed[i] = false;
    _pressedKeys[i] = "";
  }
}

void BytecodeVM::update() {
  if (_state == VM_IDLE || _state == VM_WAIT_KEY) return;

  if (_state == VM_WAIT_TIMER) {
    if (millis() - _waitStartMs < _waitDurationMs) {
      return;
    }
    _state = VM_RUNNING;
  }

  int opsBudget = MAX_OPS_PER_TICK;
  while (_state == VM_RUNNING && opsBudget > 0) {
    opsBudget--;

    if (_pc < 0 || _pc >= _codeLength) {
      _state = VM_IDLE;
      _motors.stop();
      if (_doneCallback) _doneCallback();
      return;
    }

    const VMInstruction& instr = _code[_pc++];
    switch (instr.op) {
      case OP_NOP:
        break;

      case OP_PUSH_NUM: {
        VMValue v;
        v.type = VAL_NUM;
        v.numVal = instr.argF;
        if (!push(v)) return;
        break;
      }

      case OP_PUSH_BOOL: {
        VMValue v;
        v.type = VAL_BOOL;
        v.numVal = (instr.argI != 0) ? 1.0f : 0.0f;
        if (!push(v)) return;
        break;
      }

      case OP_PUSH_STR: {
        VMValue v;
        v.type = VAL_STR;
        if (instr.argI >= 0 && instr.argI < _stringCount) {
          v.strVal = _strings[instr.argI];
        }
        if (!push(v)) return;
        break;
      }

      case OP_PUSH_UNIT: {
        VMValue v;
        v.type = VAL_UNIT;
        v.numVal = resolveUnitMs(instr.argF, instr.argI);
        if (!push(v)) return;
        break;
      }

      case OP_PUSH_NULL: {
        VMValue v;
        v.type = VAL_NULL;
        if (!push(v)) return;
        break;
      }

      case OP_POP: {
        VMValue dummy;
        if (!pop(dummy)) return;
        break;
      }

      case OP_LOAD: {
        if (instr.argI < 0 || instr.argI >= MAX_VM_VARS) {
          fail("Invalid variable slot");
          return;
        }
        if (!push(_vars[instr.argI])) return;
        break;
      }

      case OP_STORE: {
        if (instr.argI < 0 || instr.argI >= MAX_VM_VARS) {
          fail("Invalid variable slot");
          return;
        }
        VMValue* top = peek();
        if (!top) return;
        _vars[instr.argI] = *top;
        break;
      }

      case OP_ADD: {
        VMValue b, a, res;
        if (!pop(b) || !pop(a)) return;
        if (a.type == VAL_STR || b.type == VAL_STR) {
          res.type = VAL_STR;
          res.strVal = valueToString(a) + valueToString(b);
        } else {
          res.type = (a.type == VAL_UNIT || b.type == VAL_UNIT) ? VAL_UNIT : VAL_NUM;
          res.numVal = toNumber(a) + toNumber(b);
        }
        if (!push(res)) return;
        break;
      }

      case OP_SUB:
      case OP_MUL:
      case OP_DIV:
      case OP_MOD: {
        VMValue b, a, res;
        if (!pop(b) || !pop(a)) return;
        float la = toNumber(a);
        float rb = toNumber(b);
        if ((instr.op == OP_DIV || instr.op == OP_MOD) && fabsf(rb) < 0.000001f) {
          fail("หารด้วยศูนย์ไม่ได้");
          return;
        }
        res.type = (a.type == VAL_UNIT || b.type == VAL_UNIT) ? VAL_UNIT : VAL_NUM;
        if (instr.op == OP_SUB) res.numVal = la - rb;
        else if (instr.op == OP_MUL) res.numVal = la * rb;
        else if (instr.op == OP_DIV) res.numVal = la / rb;
        else res.numVal = fmodf(la, rb);
        if (!push(res)) return;
        break;
      }

      case OP_NEG: {
        VMValue a, res;
        if (!pop(a)) return;
        res.type = (a.type == VAL_UNIT) ? VAL_UNIT : VAL_NUM;
        res.numVal = -toNumber(a);
        if (!push(res)) return;
        break;
      }

      case OP_NOT: {
        VMValue a, res;
        if (!pop(a)) return;
        res.type = VAL_BOOL;
        res.numVal = isTruthy(a) ? 0.0f : 1.0f;
        if (!push(res)) return;
        break;
      }

      case OP_TO_BOOL: {
        VMValue a, res;
        if (!pop(a)) return;
        res.type = VAL_BOOL;
        res.numVal = isTruthy(a) ? 1.0f : 0.0f;
        if (!push(res)) return;
        break;
      }

      case OP_EQ:
      case OP_NEQ: {
        VMValue b, a, res;
        if (!pop(b) || !pop(a)) return;
        bool eq = valuesEqual(a, b);
        res.type = VAL_BOOL;
        res.numVal = ((instr.op == OP_EQ) ? eq : !eq) ? 1.0f : 0.0f;
        if (!push(res)) return;
        break;
      }

      case OP_LT:
      case OP_LTE:
      case OP_GT:
      case OP_GTE: {
        VMValue b, a, res;
        if (!pop(b) || !pop(a)) return;
        res.type = VAL_BOOL;
        bool cmp = false;
        if (a.type == VAL_STR && b.type == VAL_STR) {
          if (instr.op == OP_LT) cmp = a.strVal < b.strVal;
          else if (instr.op == OP_LTE) cmp = a.strVal <= b.strVal;
          else if (instr.op == OP_GT) cmp = a.strVal > b.strVal;
          else cmp = a.strVal >= b.strVal;
        } else {
          float la = toNumber(a);
          float rb = toNumber(b);
          if (instr.op == OP_LT) cmp = la < rb;
          else if (instr.op == OP_LTE) cmp = la <= rb;
          else if (instr.op == OP_GT) cmp = la > rb;
          else cmp = la >= rb;
        }
        res.numVal = cmp ? 1.0f : 0.0f;
        if (!push(res)) return;
        break;
      }

      case OP_JMP:
        _pc = instr.argI;
        break;

      case OP_JMP_FALSE: {
        VMValue cond;
        if (!pop(cond)) return;
        if (!isTruthy(cond)) {
          _pc = instr.argI;
        }
        break;
      }

      case OP_JMP_FALSE_KEEP: {
        VMValue* top = peek();
        if (!top) return;
        if (!isTruthy(*top)) {
          top->type = VAL_BOOL;
          top->numVal = 0.0f;
          top->strVal = "";
          _pc = instr.argI;
        } else {
          VMValue dummy;
          if (!pop(dummy)) return;
        }
        break;
      }

      case OP_JMP_TRUE_KEEP: {
        VMValue* top = peek();
        if (!top) return;
        if (isTruthy(*top)) {
          top->type = VAL_BOOL;
          top->numVal = 1.0f;
          top->strVal = "";
          _pc = instr.argI;
        } else {
          VMValue dummy;
          if (!pop(dummy)) return;
        }
        break;
      }

      case OP_MOVE: {
        unsigned long ms = 100;
        if (instr.argF > 0.5f) {
          VMValue argVal;
          if (!pop(argVal)) return;
          if (!resolveCommandMs(instr.argI, argVal, ms)) return;
        }
        String actName = actionCodeToName(instr.argI);
        _motors.move(actName);

        VMValue ret;
        ret.type = VAL_NULL;
        if (!push(ret)) return;

        if (_actionCallback) {
          _actionCallback(_pc, _codeLength, actName, ms);
        }

        if (ms > 0) {
          _state = VM_WAIT_TIMER;
          _waitStartMs = millis();
          _waitDurationMs = ms;
          return;
        }
        break;
      }

      case OP_WAIT: {
        VMValue argVal;
        if (!pop(argVal)) return;
        unsigned long ms = 0;
        if (!resolveCommandMs(ACT_WAIT, argVal, ms)) return;

        _motors.stop();

        VMValue ret;
        ret.type = VAL_NULL;
        if (!push(ret)) return;

        if (_actionCallback) {
          _actionCallback(_pc, _codeLength, "STOP", ms);
        }

        if (ms > 0) {
          _state = VM_WAIT_TIMER;
          _waitStartMs = millis();
          _waitDurationMs = ms;
          return;
        }
        break;
      }

      case OP_SENSOR_GET: {
        VMValue keyVal;
        if (!pop(keyVal)) return;
        String key = valueToString(keyVal);
        String raw = _sensors.getValue(key);

        if (key == "distance") {
          opsBudget = min(opsBudget, 1);
        }

        VMValue res;
        float numVal = 0.0f;
        if (parseNumberString(raw, numVal)) {
          res.type = VAL_NUM;
          res.numVal = numVal;
        } else {
          res.type = VAL_STR;
          res.strVal = raw;
        }
        if (!push(res)) return;
        break;
      }

      case OP_SENSOR_PUT: {
        String valStr = "1";
        if (instr.argI >= 2) {
          VMValue v;
          if (!pop(v)) return;
          valStr = valueToString(v);
        }
        VMValue keyVal;
        if (!pop(keyVal)) return;
        String key = valueToString(keyVal);

        _sensors.putValue(key, valStr);
        if (_sensorPutCallback) {
          _sensorPutCallback(key, valStr);
        }

        VMValue res;
        res.type = VAL_STR;
        res.strVal = valStr;
        if (!push(res)) return;
        break;
      }

      case OP_KEY_PRESSED: {
        VMValue keyVal;
        if (!pop(keyVal)) return;
        String key = valueToString(keyVal);
        VMValue res;
        res.type = VAL_BOOL;
        res.numVal = isKeyPressed(key) ? 1.0f : 0.0f;
        if (!push(res)) return;
        break;
      }

      case OP_KEY_LAST: {
        VMValue res;
        res.type = VAL_STR;
        res.strVal = _lastKey;
        if (!push(res)) return;
        break;
      }

      case OP_KEY_WAIT: {
        if (instr.argI >= 1) {
          VMValue targetVal;
          if (!pop(targetVal)) return;
          _waitTargetKey = normalizeKey(valueToString(targetVal));
        } else {
          _waitTargetKey = "";
        }
        _state = VM_WAIT_KEY;
        return;
      }

      case OP_LOG: {
        int count = instr.argI;
        if (count < 0 || count > _sp) {
          fail("Invalid log argument count");
          return;
        }
        String text;
        int base = _sp - count;
        for (int i = 0; i < count; i++) {
          if (i > 0) text += " ";
          text += valueToString(_stack[base + i]);
        }
        for (int i = 0; i < count; i++) {
          _stack[base + i] = VMValue();
        }
        _sp = base;

        Serial.printf("[VM LOG] %s\n", text.c_str());
        if (_logCallback) {
          _logCallback(text);
        }

        VMValue ret;
        ret.type = VAL_NULL;
        if (!push(ret)) return;
        break;
      }

      case OP_HALT:
      default:
        _state = VM_IDLE;
        _motors.stop();
        if (_doneCallback) _doneCallback();
        Serial.println("[VM] รันโปรแกรมเสร็จสมบูรณ์แล้ว!");
        return;
    }
  }
}
