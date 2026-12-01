#ifndef STORAGE_MANAGER_H
#define STORAGE_MANAGER_H

#include <Arduino.h>

struct StepTimingConfig {
  uint16_t magic;
  uint16_t stepMs;
  uint16_t turnMs;
  uint16_t checksum;
};

/**
 * Manages EEPROM settings (stepMs, turnMs) and LittleFS storage (/program.txt, /robot.log).
 */
class StorageManager {
public:
  bool begin();

  // EEPROM configuration
  void loadEepromConfig();
  bool saveEepromConfig(uint16_t stepMs, uint16_t turnMs);
  uint16_t getStepMs() const { return _stepMs; }
  uint16_t getTurnMs() const { return _turnMs; }

  // LittleFS program storage
  bool saveScript(const String& text);
  String loadScript();
  bool deleteScript();

  // Persistent log (LittleFS + RAM ring buffer)
  void appendLog(const String& message, bool persistToFlash = true);
  String readLogs();
  bool clearLogs();

  bool isFsReady() const { return _fsReady; }
  String getStorageStatusJson() const;

private:
  uint16_t computeChecksum(uint16_t magic, uint16_t stepMs, uint16_t turnMs) const;
  void trimLogFileIfNeeded();
  void loadLogsIntoRam();
  void appendRamLog(const String& line);

  static constexpr const char* SCRIPT_FILE = "/program.txt";
  static constexpr const char* LOG_FILE = "/robot.log";
  static constexpr size_t RAM_LOG_LINES = 40;

  bool _fsReady = false;
  uint16_t _stepMs = 500;
  uint16_t _turnMs = 300;
  String _ramLogs[RAM_LOG_LINES];
  size_t _ramLogHead = 0;
  size_t _ramLogCount = 0;
};

#endif
