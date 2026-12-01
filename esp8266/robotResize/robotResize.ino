/*
 * ====================================================================================
 * โครงการ: RobotStep ESP8266 (Editor + Log + Manual Control บนบอร์ด)
 * บอร์ด: WeMos ESP-WROOM-02 / Wemos D1 Mini (ESP8266)
 * โปรโตคอล: WiFi SoftAP (192.168.4.1) + HTTP Web Server (Port 80)
 * การจัดเก็บ:
 *   - Web UI (PROGMEM): ฝังหน้าเว็บ Editor + Log + Manual Control ใน Flash
 *   - LittleFS (Flash Size): เก็บโปรแกรม (/program.txt) และบันทึก Log (/robot.log)
 *   - EEPROM: เก็บค่าเวลาต่อ 1 step (stepMs, turnMs)
 * ====================================================================================
 */

#include <Arduino.h>

// รองรับตัวเลือก "Mapping defined by hardware and sketch" ใน Arduino IDE
#if FLASH_MAP_SUPPORT
#include <flash_hal.h>
FLASH_MAP_SETUP_CONFIG(FLASH_MAP_MAX_FS)
#endif

#include "src/RobotConfig.h"
#include "src/MotorController.h"
#include "src/StorageManager.h"
#include "src/StepRunner.h"
#include "src/RobotHttpServer.h"

MotorController motors(M1_FWD, M1_REV, M2_FWD, M2_REV);
StorageManager storage;
StepRunner stepRunner(motors, storage);
RobotHttpServer httpServer(motors, storage, stepRunner);

void setup() {
  Serial.begin(115200);
  delay(400);
  Serial.println("\n--- RobotStep ESP8266 (Embedded Editor + Log + Manual) ---");

  motors.begin();
  storage.begin();
  httpServer.begin();

  Serial.println("--- Ready: http://192.168.4.1 ---");
}

void loop() {
  httpServer.loop();
  stepRunner.update();
}
