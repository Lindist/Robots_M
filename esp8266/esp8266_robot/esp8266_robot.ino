/*
 * ====================================================================================
 * โครงการ: ควบคุมหุ่นยนต์ 3 ล้อผ่าน WebSocket + Web IDE Bytecode Rule Engine
 * บอร์ด: WeMos ESP-WROOM-02 / Wemos D1 Mini (ESP8266)
 * โปรโตคอล: WebSocket (Port 81) + Web Server (Port 80)
 * คุณสมบัติ: LittleFS Persistent Storage (/script.json, /config.json) + Bytecode VM
 * ====================================================================================
 */

#include <Arduino.h>

// รองรับตัวเลือก "Mapping defined by hardware and sketch" ใน Arduino IDE
#if FLASH_MAP_SUPPORT
#include <flash_hal.h>
FLASH_MAP_SETUP_CONFIG(FLASH_MAP_MAX_FS)
#endif

#include "src/RobotPins.h"
#include "src/MotorController.h"
#include "src/SensorManager.h"
#include "src/FlashStorage.h"
#include "src/BytecodeVM.h"
#include "src/RobotServer.h"

MotorController motors(M1_FWD, M1_REV, M2_FWD, M2_REV);
SensorManager sensors(SENSOR_TRIG, SENSOR_ECHO, SENSOR_DIG, SENSOR_ANA);
FlashStorage storage;
BytecodeVM bytecodeVM(motors, sensors, storage);
RobotServer robotServer(motors, sensors, storage, bytecodeVM);

void setup() {
  Serial.begin(115200);
  delay(500);
  Serial.println("\n\n--- ESP8266 Robot (Modular Class + Bytecode Rule Engine) ---");

  motors.begin();
  sensors.begin();

  if (storage.begin()) {
    String savedScript = storage.loadScript();
    if (savedScript.length() > 0) {
      int count = bytecodeVM.loadFromJson(savedScript);
      Serial.printf("[FLASH] โหลดโปรแกรม Bytecode เดิม %d คำสั่ง (พร้อมกด Run ได้ทันที)\n", count);
    }
    storage.loadConfig();
  }

  robotServer.begin();
  Serial.println("--- ระบบพร้อมทำงาน ---");
}

void loop() {
  robotServer.loop();
  bytecodeVM.update();
}
