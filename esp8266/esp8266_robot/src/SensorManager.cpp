#include "SensorManager.h"

SensorManager::SensorManager(uint8_t trigPin, uint8_t echoPin, uint8_t digPin, uint8_t anaPin)
  : _trigPin(trigPin), _echoPin(echoPin), _digPin(digPin), _anaPin(anaPin) {}

void SensorManager::begin() {
  pinMode(_trigPin, OUTPUT);
  digitalWrite(_trigPin, LOW);
  pinMode(_echoPin, INPUT);
  pinMode(_digPin, INPUT);

  // ค่า Mock Sensor เริ่มต้นสำหรับทดสอบรับ-ส่ง {"data1":"value"}
  putValue("data1", "25");
}

long SensorManager::readDistanceCm() {
  digitalWrite(_trigPin, LOW);
  delayMicroseconds(2);
  digitalWrite(_trigPin, HIGH);
  delayMicroseconds(10);
  digitalWrite(_trigPin, LOW);

  unsigned long duration = pulseIn(_echoPin, HIGH, 15000);
  if (duration == 0) return 999;
  return (long)(duration * 0.034 / 2.0);
}

int SensorManager::readDigital() {
  return digitalRead(_digPin);
}

int SensorManager::readAnalog() {
  return analogRead(_anaPin);
}

String SensorManager::getValue(const String& key) {
  if (key == "distance") return String(readDistanceCm());
  if (key == "d0" || key == "D0") return String(readDigital());
  if (key == "a0" || key == "A0") return String(readAnalog());

  for (int i = 0; i < MAX_SENSOR_KV; i++) {
    if (_kv[i].used && _kv[i].key == key) {
      return _kv[i].value;
    }
  }
  return "";
}

void SensorManager::putValue(const String& key, const String& value) {
  for (int i = 0; i < MAX_SENSOR_KV; i++) {
    if (_kv[i].used && _kv[i].key == key) {
      _kv[i].value = value;
      Serial.printf("[SENSOR] PUT %s = %s\n", key.c_str(), value.c_str());
      return;
    }
  }
  for (int i = 0; i < MAX_SENSOR_KV; i++) {
    if (!_kv[i].used) {
      _kv[i].used = true;
      _kv[i].key = key;
      _kv[i].value = value;
      Serial.printf("[SENSOR] PUT %s = %s\n", key.c_str(), value.c_str());
      return;
    }
  }
}

String SensorManager::escapeJson(const String& input) const {
  String out;
  out.reserve(input.length() + 4);
  for (unsigned int i = 0; i < input.length(); i++) {
    char c = input[i];
    if (c == '"' || c == '\\') out += '\\';
    out += c;
  }
  return out;
}

String SensorManager::buildKeyValueJson(const String& key, const String& value) const {
  return "{\"" + escapeJson(key) + "\":\"" + escapeJson(value) + "\"}";
}
