#include "SensorManager.h"

SensorManager::SensorManager(uint8_t trigPin, uint8_t echoPin, uint8_t digPin, uint8_t anaPin)
  : _trigPin(trigPin), _echoPin(echoPin), _digPin(digPin), _anaPin(anaPin) {}

void SensorManager::begin() {
  pinMode(_trigPin, OUTPUT);
  digitalWrite(_trigPin, LOW);
  pinMode(_echoPin, INPUT);
  pinMode(_digPin, INPUT);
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

String SensorManager::getSensorsJson() {
  long dist = readDistanceCm();
  int d0Val = readDigital();
  int a0Val = readAnalog();
  return "{\"status\":\"SENSORS\",\"distance\":" + String(dist) +
         ",\"d0\":" + String(d0Val) +
         ",\"a0\":" + String(a0Val) + "}";
}
