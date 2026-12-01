#ifndef ROBOT_CONFIG_H
#define ROBOT_CONFIG_H

#include <Arduino.h>

// --- 4 ขาควบคุมมอเตอร์ (Wemos D1 Mini / ESP8266) ---
#define M1_FWD D1
#define M1_REV D2
#define M2_FWD D5
#define M2_REV D6

namespace RobotNetConfig {
  constexpr const char* AP_SSID = "Robot_ESP8266";
  constexpr const char* AP_PASSWORD = "password123";
  constexpr uint16_t HTTP_PORT = 80;
}

namespace RobotDefaults {
  constexpr uint16_t EEPROM_SIZE = 512;
  constexpr uint16_t EEPROM_MAGIC = 0x5253; // "RS" (RobotStep)
  constexpr uint16_t DEFAULT_STEP_MS = 500; // เวลาต่อ 1 step สำหรับเดินหน้า/ถอยหลัง
  constexpr uint16_t DEFAULT_TURN_MS = 300; // เวลาต่อ 1 step สำหรับเลี้ยวซ้าย/ขวา
  constexpr unsigned long STEP_GAP_MS = 100; // หน่วงหยุดสั้นๆ ระหว่างเปลี่ยนคำสั่ง
  constexpr size_t MAX_SCRIPT_STEPS = 128;
  constexpr size_t MAX_LOG_FILE_BYTES = 6144;
  constexpr size_t LOG_TRIM_KEEP_BYTES = 3072;
}

#endif
