#include "FlashStorage.h"
#include <LittleFS.h>

bool FlashStorage::begin() {
  Serial.printf("[FLASH] ขนาดชิป Flash จริง: %u bytes\n", ESP.getFlashChipRealSize());
  if (LittleFS.begin()) {
    Serial.println("[FLASH] LittleFS เริ่มต้นสำเร็จ");
    return true;
  }

  Serial.println("[FLASH] LittleFS เริ่มต้นล้มเหลว! กำลังฟอร์แมต...");
  if (LittleFS.format() && LittleFS.begin()) {
    Serial.println("[FLASH] ฟอร์แมตและเริ่มต้น LittleFS สำเร็จ!");
    return true;
  }

  Serial.println("[FLASH] ฟอร์แมตล้มเหลว! กรุณาตรวจสอบ Tools -> Flash Size ใน Arduino IDE");
  return false;
}

void FlashStorage::saveScript(const String& rawJson) {
  File f = LittleFS.open(SCRIPT_FILE, "w");
  if (f) {
    f.print(rawJson);
    f.close();
    Serial.println("[FLASH] บันทึกสคริปต์ลง Flash สำเร็จ");
  } else {
    Serial.println("[FLASH] เกิดข้อผิดพลาดในการเขียนไฟล์!");
  }
}

String FlashStorage::loadScript() {
  if (!LittleFS.exists(SCRIPT_FILE)) {
    Serial.println("[FLASH] ไม่พบไฟล์สคริปต์บน Flash");
    return "";
  }
  File f = LittleFS.open(SCRIPT_FILE, "r");
  if (!f) return "";
  String content = f.readString();
  f.close();
  Serial.printf("[FLASH] โหลดสคริปต์จาก Flash สำเร็จ (%d bytes)\n", content.length());
  return content;
}

bool FlashStorage::deleteScript() {
  if (!LittleFS.exists(SCRIPT_FILE)) {
    Serial.println("[FLASH] ไม่มีไฟล์ script.json ให้ลบ");
    return true;
  }
  bool removed = LittleFS.remove(SCRIPT_FILE);
  if (removed) {
    Serial.println("[FLASH] ลบไฟล์ script.json ออกจาก Flash สำเร็จ");
  } else {
    Serial.println("[FLASH] เกิดข้อผิดพลาดในการลบไฟล์ script.json!");
  }
  return removed;
}

int FlashStorage::extractIntField(const String& json, const String& key, int fallback) const {
  String pattern = "\"" + key + "\":";
  int pos = json.indexOf(pattern);
  if (pos < 0) return fallback;

  int start = pos + pattern.length();
  int end = json.indexOf(",", start);
  int braceEnd = json.indexOf("}", start);
  if (end < 0 || (braceEnd >= 0 && braceEnd < end)) end = braceEnd;
  if (end < 0) return fallback;

  int val = json.substring(start, end).toInt();
  return val > 0 ? val : fallback;
}

void FlashStorage::updateConfigFromJson(const String& json) {
  _config.meter = extractIntField(json, "meter", _config.meter);
  _config.cm = extractIntField(json, "cm", _config.cm);
  _config.turn = extractIntField(json, "turn", _config.turn);
}

bool FlashStorage::saveConfig() {
  String cleanConfig = "{\"meter\":" + String(_config.meter) +
                       ",\"cm\":" + String(_config.cm) +
                       ",\"turn\":" + String(_config.turn) + "}";
  File f = LittleFS.open(CONFIG_FILE, "w");
  if (f) {
    f.print(cleanConfig);
    f.close();
    Serial.println("[FLASH] บันทึก config.json ลง Flash สำเร็จ");
    return true;
  }
  Serial.println("[FLASH] เกิดข้อผิดพลาดในการเขียน config.json!");
  return false;
}

void FlashStorage::loadConfig() {
  if (!LittleFS.exists(CONFIG_FILE)) {
    Serial.println("[FLASH] ไม่พบไฟล์ config.json (ใช้ค่าเริ่มต้น)");
    return;
  }
  File f = LittleFS.open(CONFIG_FILE, "r");
  if (!f) return;
  String content = f.readString();
  f.close();
  Serial.printf("[FLASH] โหลด config.json จาก Flash สำเร็จ (%d bytes)\n", content.length());
  updateConfigFromJson(content);
  Serial.printf("[FLASH] โหลด config.json: meter=%d, cm=%d, turn=%d\n",
                _config.meter, _config.cm, _config.turn);
}

String FlashStorage::getConfigJson() const {
  return "\"config\":{\"meter\":" + String(_config.meter) +
         ",\"cm\":" + String(_config.cm) +
         ",\"turn\":" + String(_config.turn) + "}";
}
