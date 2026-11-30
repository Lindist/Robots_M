#ifndef ROBOT_PINS_H
#define ROBOT_PINS_H

#include <Arduino.h>

// --- 4 ขาควบคุมมอเตอร์ ---
#define M1_FWD  D1
#define M1_REV  D2
#define M2_FWD  D5
#define M2_REV  D6

// --- ขาเซนเซอร์ (Sensor Pins) ---
#define SENSOR_TRIG D7
#define SENSOR_ECHO D8
#define SENSOR_DIG  D0
#define SENSOR_ANA  A0

// --- WiFi Hotspot ---
namespace RobotNetConfig {
  constexpr const char* AP_SSID = "Robot_ESP8266";
  constexpr const char* AP_PASSWORD = "password123";
  constexpr uint16_t HTTP_PORT = 80;
  constexpr uint16_t WS_PORT = 81;
}

#endif
