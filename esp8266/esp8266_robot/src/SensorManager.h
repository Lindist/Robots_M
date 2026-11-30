#ifndef SENSOR_MANAGER_H
#define SENSOR_MANAGER_H

#include <Arduino.h>

/**
 * Reads Ultrasonic (HC-SR04), digital (D0), and analog (A0) hardware sensors.
 */
class SensorManager {
public:
  SensorManager(uint8_t trigPin, uint8_t echoPin, uint8_t digPin, uint8_t anaPin);

  void begin();
  long readDistanceCm();
  int readDigital();
  int readAnalog();
  String getSensorsJson();

private:
  uint8_t _trigPin;
  uint8_t _echoPin;
  uint8_t _digPin;
  uint8_t _anaPin;
};

#endif
