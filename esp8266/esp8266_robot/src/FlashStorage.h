#ifndef FLASH_STORAGE_H
#define FLASH_STORAGE_H

#include <Arduino.h>

struct CalibrationConfig {
  int meter = 1500;
  int cm = 15;
  int turn = 600;
};

/**
 * Manages persistent LittleFS storage for /script.json and /config.json.
 */
class FlashStorage {
public:
  bool begin();

  void saveScript(const String& rawJson);
  String loadScript();
  bool deleteScript();

  void updateConfigFromJson(const String& json);
  bool saveConfig();
  void loadConfig();

  const CalibrationConfig& getConfig() const { return _config; }
  String getConfigJson() const;

private:
  int extractIntField(const String& json, const String& key, int fallback) const;

  static constexpr const char* SCRIPT_FILE = "/script.json";
  static constexpr const char* CONFIG_FILE = "/config.json";

  CalibrationConfig _config;
};

#endif
