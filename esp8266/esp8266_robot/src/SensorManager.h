#ifndef SENSOR_MANAGER_H
#define SENSOR_MANAGER_H

#include <Arduino.h>

#define MAX_SENSOR_KV 16

struct SensorKV {
  String key;
  String value;
  bool used = false;
};

/**
 * Manages hardware sensors (Ultrasonic D7/D8, Digital D0, Analog A0)
 * and a generic key-value store for {"key":"value"} WebSocket messages.
 */
class SensorManager {
public:
  SensorManager(uint8_t trigPin, uint8_t echoPin, uint8_t digPin, uint8_t anaPin);

  void begin();
  long readDistanceCm();
  int readDigital();
  int readAnalog();

  String getValue(const String& key);
  void putValue(const String& key, const String& value);
  String buildKeyValueJson(const String& key, const String& value) const;

private:
  String escapeJson(const String& input) const;

  uint8_t _trigPin;
  uint8_t _echoPin;
  uint8_t _digPin;
  uint8_t _anaPin;
  SensorKV _kv[MAX_SENSOR_KV];
};

#endif
