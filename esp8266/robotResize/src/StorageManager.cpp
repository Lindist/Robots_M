#include "StorageManager.h"
#include "RobotConfig.h"
#include <EEPROM.h>
#include <LittleFS.h>

bool StorageManager::begin() {
  EEPROM.begin(RobotDefaults::EEPROM_SIZE);
  loadEepromConfig();

  Serial.printf("[FLASH] Real chip size: %u bytes\n", ESP.getFlashChipRealSize());
  if (LittleFS.begin()) {
    _fsReady = true;
    Serial.println("[FLASH] LittleFS mounted");
  } else {
    Serial.println("[FLASH] LittleFS mount failed, formatting...");
    if (LittleFS.format() && LittleFS.begin()) {
      _fsReady = true;
      Serial.println("[FLASH] LittleFS formatted and mounted");
    } else {
      _fsReady = false;
      Serial.println("[FLASH] LittleFS unavailable (check Tools -> Flash Size)");
    }
  }

  loadLogsIntoRam();
  appendLog("System booted (EEPROM stepMs=" + String(_stepMs) + ", turnMs=" + String(_turnMs) + ")");
  return _fsReady;
}

uint16_t StorageManager::computeChecksum(uint16_t magic, uint16_t stepMs, uint16_t turnMs) const {
  return magic ^ stepMs ^ turnMs ^ 0xA55A;
}

void StorageManager::loadEepromConfig() {
  StepTimingConfig data;
  EEPROM.get(0, data);

  uint16_t expected = computeChecksum(data.magic, data.stepMs, data.turnMs);
  if (data.magic == RobotDefaults::EEPROM_MAGIC &&
      data.checksum == expected &&
      data.stepMs >= 50 && data.stepMs <= 10000 &&
      data.turnMs >= 50 && data.turnMs <= 10000) {
    _stepMs = data.stepMs;
    _turnMs = data.turnMs;
    Serial.printf("[EEPROM] Loaded stepMs=%u, turnMs=%u\n", _stepMs, _turnMs);
  } else {
    Serial.println("[EEPROM] No valid config found, saving defaults");
    saveEepromConfig(RobotDefaults::DEFAULT_STEP_MS, RobotDefaults::DEFAULT_TURN_MS);
  }
}

bool StorageManager::saveEepromConfig(uint16_t stepMs, uint16_t turnMs) {
  if (stepMs < 50) stepMs = 50;
  if (stepMs > 10000) stepMs = 10000;
  if (turnMs < 50) turnMs = 50;
  if (turnMs > 10000) turnMs = 10000;

  StepTimingConfig data;
  data.magic = RobotDefaults::EEPROM_MAGIC;
  data.stepMs = stepMs;
  data.turnMs = turnMs;
  data.checksum = computeChecksum(data.magic, data.stepMs, data.turnMs);

  EEPROM.put(0, data);
  bool ok = EEPROM.commit();
  if (ok) {
    _stepMs = stepMs;
    _turnMs = turnMs;
    Serial.printf("[EEPROM] Saved stepMs=%u, turnMs=%u\n", _stepMs, _turnMs);
  } else {
    Serial.println("[EEPROM] Commit failed");
  }
  return ok;
}

bool StorageManager::saveScript(const String& text) {
  if (!_fsReady) return false;
  File f = LittleFS.open(SCRIPT_FILE, "w");
  if (!f) {
    Serial.println("[FLASH] Failed to open program.txt for writing");
    return false;
  }
  f.print(text);
  f.close();
  Serial.printf("[FLASH] Saved program.txt (%u bytes)\n", text.length());
  return true;
}

String StorageManager::loadScript() {
  if (!_fsReady || !LittleFS.exists(SCRIPT_FILE)) return "";
  File f = LittleFS.open(SCRIPT_FILE, "r");
  if (!f) return "";
  String content = f.readString();
  f.close();
  return content;
}

bool StorageManager::deleteScript() {
  if (!_fsReady) return false;
  if (!LittleFS.exists(SCRIPT_FILE)) return true;
  return LittleFS.remove(SCRIPT_FILE);
}

void StorageManager::loadLogsIntoRam() {
  if (!_fsReady || !LittleFS.exists(LOG_FILE)) return;
  File f = LittleFS.open(LOG_FILE, "r");
  if (!f) return;
  while (f.available()) {
    String line = f.readStringUntil('\n');
    line.replace("\r", "");
    if (line.length() > 0) {
      appendRamLog(line);
    }
  }
  f.close();
}

void StorageManager::appendRamLog(const String& line) {
  _ramLogs[_ramLogHead] = line;
  _ramLogHead = (_ramLogHead + 1) % RAM_LOG_LINES;
  if (_ramLogCount < RAM_LOG_LINES) _ramLogCount++;
}

void StorageManager::trimLogFileIfNeeded() {
  if (!_fsReady || !LittleFS.exists(LOG_FILE)) return;
  File f = LittleFS.open(LOG_FILE, "r");
  if (!f) return;
  size_t fileSize = f.size();
  if (fileSize <= RobotDefaults::MAX_LOG_FILE_BYTES) {
    f.close();
    return;
  }

  size_t skipBytes = fileSize - RobotDefaults::LOG_TRIM_KEEP_BYTES;
  f.seek(skipBytes, SeekSet);
  f.readStringUntil('\n'); // Align to next full line
  String tail = f.readString();
  f.close();

  File out = LittleFS.open(LOG_FILE, "w");
  if (out) {
    out.print(tail);
    out.close();
  }
}

void StorageManager::appendLog(const String& message, bool persistToFlash) {
  unsigned long sec = millis() / 1000;
  String line = "[" + String(sec) + "s] " + message;
  Serial.println("[LOG] " + line);
  appendRamLog(line);

  if (!persistToFlash || !_fsReady) return;
  trimLogFileIfNeeded();
  File f = LittleFS.open(LOG_FILE, "a");
  if (f) {
    f.println(line);
    f.close();
  }
}

String StorageManager::readLogs() {
  String out = "";
  size_t start = (_ramLogHead + RAM_LOG_LINES - _ramLogCount) % RAM_LOG_LINES;
  for (size_t i = 0; i < _ramLogCount; i++) {
    size_t idx = (start + i) % RAM_LOG_LINES;
    out += _ramLogs[idx] + "\n";
  }
  return out;
}

bool StorageManager::clearLogs() {
  _ramLogHead = 0;
  _ramLogCount = 0;
  if (!_fsReady) return true;
  if (LittleFS.exists(LOG_FILE)) {
    return LittleFS.remove(LOG_FILE);
  }
  return true;
}

String StorageManager::getStorageStatusJson() const {
  size_t totalBytes = 0;
  size_t usedBytes = 0;
  if (_fsReady) {
    FSInfo fsInfo;
    if (LittleFS.info(fsInfo)) {
      totalBytes = fsInfo.totalBytes;
      usedBytes = fsInfo.usedBytes;
    }
  }
  return "\"storage\":{\"fsReady\":" + String(_fsReady ? "true" : "false") +
         ",\"flashChipSize\":" + String(ESP.getFlashChipRealSize()) +
         ",\"fsTotalBytes\":" + String(totalBytes) +
         ",\"fsUsedBytes\":" + String(usedBytes) +
         ",\"eepromSize\":" + String(RobotDefaults::EEPROM_SIZE) +
         ",\"stepMs\":" + String(_stepMs) +
         ",\"turnMs\":" + String(_turnMs) + "}";
}
