# โครงการหุ่นยนต์ 3 ล้อควบคุมด้วย ESP8266 + React Web IDE

ระบบควบคุมและเขียนโปรแกรมหุ่นยนต์ 3 ล้อ (Differential Drive) ผ่าน **WebSocket (Port 81)** บน WiFi SoftAP พร้อมหน้าเว็บ **React Web IDE** ที่รองรับทั้งการจำลองบน SVG, การบันทึกโปรแกรม (`/script.json`) และการตั้งค่า (`/config.json`) ลง **LittleFS** บน Flash ของบอร์ด

---

## 🔌 ตารางการต่อวงจร (Wemos D1 Mini / ESP8266)

### 1. ขาควบคุมมอเตอร์ (4 ขา)
| ขาบนบอร์ด | GPIO | ฟังก์ชันควบคุม |
| :---: | :---: | :--- |
| **D1** | GPIO5 | ล้อ 1 เดินหน้า (M1 FWD) |
| **D2** | GPIO4 | ล้อ 1 ถอยหลัง (M1 REV) |
| **D5** | GPIO14 | ล้อ 2 เดินหน้า (M2 FWD) |
| **D6** | GPIO12 | ล้อ 2 ถอยหลัง (M2 REV) |

### 2. ขาเซนเซอร์ (Sensor Pins)
| ขาบนบอร์ด | GPIO | ฟังก์ชัน | คำสั่งใน Web IDE |
| :---: | :---: | :--- | :--- |
| **D7** | GPIO13 | Ultrasonic `TRIG` (HC-SR04) | `sensor.get("distance")` |
| **D8** | GPIO15 | Ultrasonic `ECHO` (HC-SR04) | `sensor.get("distance")` (คืนค่าเป็น cm, timeout = `999`) |
| **D0** | GPIO16 | Digital Sensor Input (`0` / `1`) | `sensor.get("d0")` |
| **A0** | ADC0 | Analog Sensor Input (`0` - `1023`) | `sensor.get("a0")` |

---

## 📊 ตาราง Logic การทำงานของมอเตอร์

| คำสั่ง (Action) | D1 (M1 FWD) | D2 (M1 REV) | D5 (M2 FWD) | D6 (M2 REV) | การเคลื่อนที่ |
| :---: | :---: | :---: | :---: | :---: | :--- |
| **FORWARD** | **1** | 0 | **1** | 0 | ล้อ 1 เดินหน้า + ล้อ 2 เดินหน้า |
| **BACKWARD** | 0 | **1** | 0 | **1** | ล้อ 1 ถอยหลัง + ล้อ 2 ถอยหลัง |
| **LEFT** | 0 | **1** | **1** | 0 | ล้อ 1 ถอยหลัง + ล้อ 2 เดินหน้า (หมุนซ้าย) |
| **RIGHT** | **1** | 0 | 0 | **1** | ล้อ 1 เดินหน้า + ล้อ 2 ถอยหลัง (หมุนขวา) |
| **STOP** | 0 | 0 | 0 | 0 | ดับทุกขา หุ่นยนต์หยุดนิ่ง |

---

## 🚀 วิธีเริ่มต้นใช้งาน

1. อัปโหลดโค้ด [esp8266_robot.ino](file:///d:/allproject/Robots/esp8266/esp8266_robot/esp8266_robot.ino) ลงบอร์ด ESP8266
2. เชื่อมต่อ WiFi ของบอร์ด: **`Robot_ESP8266`** (รหัสผ่าน `password123`)
3. รันหน้าเว็บ React Web IDE (ใช้ **Tailwind CSS**, **Lucide Icons** และ **SweetAlert2** ติดตั้งผ่าน npm ไม่ใช้ CDN):
   ```powershell
   cd D:\allproject\Robots\web
   npm install
   npm run dev
   ```
4. กดปุ่ม **"เชื่อมต่อ"** (`192.168.4.1` Port `81`)

---

## 🖥️ คู่มือการใช้งาน Editor สำหรับเขียนโปรแกรมควบคุมอุปกรณ์

หน้าเว็บ Web IDE แบ่งออกเป็น 2 ส่วนหลัก:

1. **ฝั่งซ้าย — โมเดลจำลอง (SVG) และสถานะการเชื่อมต่อ**
   - **โมเดลจำลอง (SVG):** แสดงทิศทางการหมุนของล้อซ้าย/ขวา ล้ออิสระ และลูกศรทิศทางแบบเรียลไทม์
   - **แถบความคืบหน้า (Progress Bar):** แสดงขั้นตอนและเปอร์เซ็นต์ระหว่างจำลองหรือรันโปรแกรมบนบอร์ด
   - **Pin Status Grid (`D1`, `D2`, `D5`, `D6`):** แสดงสถานะลอจิก `1 (ON)` / `0` ของขามอเตอร์ทั้ง 4 ขา
   - **แผงเชื่อมต่อหุ่นยนต์:** กรอก `IP` (ค่าเริ่มต้น `192.168.4.1`) และ `PORT` (ค่าเริ่มต้น `81`) แล้วกด **เชื่อมต่อ / ตัดการเชื่อมต่อ**

2. **ฝั่งขวา — พื้นที่ควบคุมและเขียนโปรแกรม (3 แท็บ + Log Panel)**
   - **แท็บ เขียนโปรแกรม (Code IDE):**
     - **Save / Open:** บันทึกโค้ดเป็นไฟล์ `.rbt` หรือเปิดไฟล์ `.rbt`, `.txt`, `.js` จากเครื่อง
     - **Simulate:** จำลองการทำงานบนโมเดล SVG ในเบราว์เซอร์ (รองรับตัวแปร ลูป เงื่อนไข เซนเซอร์ และคีย์บอร์ด) พร้อมแจ้งเตือน SweetAlert2 Toast และปิดการใช้งานปุ่มระหว่างจำลองเพื่อป้องกันการกดซ้ำ
     - **Upload:** คอมไพล์โค้ดเป็น VM Bytecode และอัปโหลดลง Flash (`/script.json`) ของบอร์ด พร้อมแจ้งเตือน SweetAlert2 Toast และปิดการใช้งานปุ่มระหว่างอัปโหลด (แจ้งเตือนแบบ Popup หากยังไม่ได้เชื่อมต่อ)
     - **Run Robot:** สั่งให้ Bytecode VM บนบอร์ด ESP8266 รันโปรแกรมที่อัปโหลดไว้ พร้อมแจ้งเตือน SweetAlert2 Toast และปิดการใช้งานปุ่มระหว่างรันบนบอร์ดจนกว่าจะทำงานเสร็จหรือกด STOP
     - **Clear Board:** ลบไฟล์ `/script.json` ออกจาก Flash ของบอร์ด (มีหน้าต่าง SweetAlert2 ยืนยันก่อนลบ)
     - **STOP:** หยุดฉุกเฉินทั้งการจำลองและมอเตอร์บนบอร์ดทันที
     - **แถบสถานะ Compile:** แสดงผลการคอมไพล์แบบเรียลไทม์ (จำนวนคำสั่ง Bytecode, ตัวแปร, เวลาประมาณ หรือข้อความ Error)
   - **แท็บ บังคับมือ (Manual Control):** ควบคุมหุ่นยนต์ด้วยปุ่มทิศทางบนหน้าจอ หรือคีย์บอร์ด (`W`/`A`/`S`/`D`, ปุ่มลูกศร, `Spacebar` = หยุด) พร้อมสวิตช์ **โหมดกดค้าง (ปล่อย = หยุด)**
   - **แท็บ ตั้งค่าเวลา (Calibration):** ปรับเวลา `1 เมตร (ms)`, `1 เซนติเมตร (ms)`, `เลี้ยว 90 องศา (ms)`, คำนวณค่า `cm` จาก `1 เมตร`, ทดสอบวิ่งจริง และบันทึกลง `/config.json` บนบอร์ด
   - **Log Panel:** แสดงประวัติการรับ-ส่งคำสั่ง WebSocket และ `log()` จากโปรแกรม สามารถลากขอบด้านบนเพื่อปรับความสูง ย่อ/ขยาย หรือกดล้าง Log ได้

---

## 📘 คู่มือคำสั่งโปรแกรมมิ่ง (Robot Script Language)

> **การทำงานแบบ Bytecode Rule Engine บน ESP8266 (อัปโหลดได้ทุกคำสั่ง):**
> - โค้ด **ทุก Syntax** (ตัวแปร, `if/else`, `repeat`, `for`, `while`, `break/continue`, `sensor.get`/`sensor.put`, `keyboard.*`, `log/print`, และการต่อหน่วยเช่น `val + "m"`) จะถูกคอมไพล์เป็น **VM Bytecode** และกด **Upload** ลง `/script.json` บน Flash ของบอร์ดได้ทั้งหมด
> - กด **Run Robot** เพื่อสั่งให้ **Bytecode VM (`BytecodeVM`)** บนบอร์ด ESP8266 ประมวลผลและควบคุมมอเตอร์/เซนเซอร์ได้เองโดยตรง (และหากใช้ `keyboard.*` ระบบจะส่งปุ่มกดจากหน้าเว็บไปที่บอร์ดอัตโนมัติขณะเชื่อมต่อ)
> - กด **Simulate** เพื่อจำลองการทำงานทั้งหมดบน SVG ในเบราว์เซอร์ก่อนอัปโหลดจริง

### ข้อจำกัดทรัพยากรของ Rule Engine บน ESP8266
- สูงสุด **256** คำสั่ง Bytecode ต่อโปรแกรม, **32** ตัวแปร, **48** ข้อความ (String Pool)
- ข้อมูล Calibration (`meter`, `cm`, `turn` ใน `/config.json`) ถูกนำมาคำนวณระยะทาง/เวลาแบบไดนามิกบนบอร์ดโดยตรง

### 1. คำสั่งเคลื่อนที่และหน่วงเวลา
| คำสั่ง | ตัวอย่าง | คำอธิบาย |
| :--- | :--- | :--- |
| `movement.forward(ค่า)` | `movement.forward(2m);` `movement.forward(50cm);` `movement.forward(1.5s);` | เดินหน้าตามระยะทางหรือเวลา (เลขเปล่า = `ms`) |
| `movement.backward(ค่า)` | `movement.backward(500ms);` | ถอยหลังตามระยะทางหรือเวลา (เลขเปล่า = `ms`) |
| `movement.left(ค่า)` | `movement.left(90);` `movement.left(90deg);` `movement.left(500ms);` | หมุนซ้ายตามองศาหรือเวลา (เลขเปล่า = `deg`) |
| `movement.right(ค่า)` | `movement.right(90);` `movement.right(1s);` | หมุนขวาตามองศาหรือเวลา (เลขเปล่า = `deg`) |
| `movement.stop()` | `movement.stop();` | หยุดมอเตอร์ |
| `wait(เวลา)` | `wait(1s);` `wait(500ms);` `wait(2);` | หยุดรอชั่วคราว (เปลี่ยนจาก `movement.wait()` เดิม; เลขเปล่า = `s`) |

**หน่วยที่รองรับ:** `m` (เมตร), `cm` (เซนติเมตร), `s` (วินาที), `ms` (มิลลิวินาที), `deg` (องศา) — ค่า `m`, `cm`, `deg` คำนวณจากตาราง **Calibration** (`/config.json`)

---

### 2. ตัวแปรและการคำนวณ (Variables & Operators)
ประกาศตัวแปรได้ด้วย `let`, `var`, `const` และใช้งานร่วมกับเครื่องหมาย `+`, `-`, `*`, `/`, `%`, `+=`, `-=`, `++`, `--`

```js
let dist = 50cm;
const turnAngle = 90;
let count = 0;

count = count + 1;
count++;
movement.forward(dist * 2);
movement.right(turnAngle);
```

---

### 3. เงื่อนไข (If / Else If / Else)
รองรับตัวดำเนินการเปรียบเทียบ `==`, `!=`, `<`, `<=`, `>`, `>=` และตรรกะ `&&`, `||`, `!`

```js
let d = sensor.get("distance");

if (d < 20) {
  movement.backward(500ms);
  movement.right(90);
} else if (d < 50) {
  movement.forward(30cm);
} else {
  movement.forward(1m);
}
```

---

### 4. การวนซ้ำ (Loops: `repeat`, `for`, `while`)
รองรับคำสั่ง `break;` (ออกจากลูป) และ `continue;` (ข้ามรอบ)

```js
// 1) repeat: วนซ้ำตามจำนวนรอบที่กำหนด
repeat (4) {
  movement.forward(1m);
  movement.right(90);
  wait(500ms);
}

// 2) for: วนซ้ำพร้อมตัวนับ
for (let i = 1; i <= 3; i++) {
  log("รอบที่", i);
  movement.forward(i * 20cm);
  wait(300ms);
}

// 3) while: วนซ้ำตามเงื่อนไข
let step = 0;
while (step < 2) {
  movement.left(45);
  step++;
}
```

---

### 5. การรับ-ส่งข้อมูลกับบอร์ด (`sensor.get` / `sensor.put`)
ใช้รูปแบบ JSON **`{"key":"value"}`** ในการรับ-ส่งข้อมูลระหว่างบอร์ด ESP8266 และ Web IDE:

| คำสั่ง | รูปแบบ WebSocket ที่ส่ง / รับ | คำอธิบาย |
| :--- | :--- | :--- |
| `sensor.get("distance")` | ส่ง `{"get":"distance"}` ← บอร์ดตอบ `{"distance":"25"}` | อ่านระยะทางจาก Ultrasonic (`D7`/`D8`) |
| `sensor.get("d0")` | ส่ง `{"get":"d0"}` ← บอร์ดตอบ `{"d0":"1"}` | อ่านค่าดิจิทัลจากขา `D0` (`0` หรือ `1`) |
| `sensor.get("a0")` | ส่ง `{"get":"a0"}` ← บอร์ดตอบ `{"a0":"512"}` | อ่านค่าอนาล็อกจากขา `A0` (`0` – `1023`) |
| `sensor.get("key")` | รับ `{"key":"value"}` จากบอร์ด | อ่านค่าตามชื่อ `key` ที่บอร์ดเก็บหรือส่งมา (มี mock เริ่มต้น `"data1": "25"`) |
| `sensor.put("key", value)` | ส่ง `{"key":"value"}` ไปยังบอร์ด | ส่ง/บันทึกค่าคู่ `key: value` ไปยังบอร์ด (เช่น `sensor.put("data1", 50);`) |
| `sensor.put("key")` | ส่ง `{"key":"1"}` ไปยังบอร์ด | ส่งสัญญาณ `key` (ค่าเริ่มต้น `"1"`) ไปยังบอร์ด |

---

### 6. การรับค่าจากคีย์บอร์ด (`keyboard.*`)
| คำสั่ง | ค่าที่คืนกลับ | คำอธิบาย |
| :--- | :--- | :--- |
| `keyboard.isPressed("W")` | `true` / `false` | ตรวจสอบว่ากำลังกดปุ่มที่ระบุอยู่หรือไม่ (รองรับ `"W"`, `"A"`, `"S"`, `"D"`, `"Space"`, `"ArrowUp"` ฯลฯ) |
| `keyboard.last()` | ข้อความชื่อปุ่ม | คืนชื่อปุ่มล่าสุดที่ถูกกด |
| `keyboard.wait()` | ข้อความชื่อปุ่ม | หยุดรอจนกว่าจะมีการกดปุ่มใดๆ บนแป้นพิมพ์ |
| `keyboard.wait("Space")` | `"Space"` | หยุดรอจนกว่าจะกดปุ่มที่กำหนด |

---

### 7. แสดงผลใน Log (`log` / `print`)
```js
log("ระยะทาง:", sensor.get("distance"), "cm");
print("พร้อมทำงาน");
```

---

## 💡 ตัวอย่างโปรแกรมครบชุด

### ตัวอย่างที่ 1: เดินเป็นรูปสี่เหลี่ยม (Upload Bytecode ลง Flash ได้)
```js
let side = 1m;

repeat (4) {
  movement.forward(side);
  wait(300ms);
  movement.right(90);
  wait(300ms);
}
movement.stop();
```

### ตัวอย่างที่ 2: หุ่นยนต์หลบสิ่งกีดขวางอัตโนมัติ + ส่งสถานะด้วย `sensor.put()` (Upload & รันบนบอร์ดได้โดยตรง)
```js
const safeDistance = 25;
log("เริ่มระบบหลบสิ่งกีดขวาง กด Space เพื่อหยุด");

while (!keyboard.isPressed("Space")) {
  let d = sensor.get("distance");

  if (d < safeDistance) {
    log("เจอสิ่งกีดขวางที่", d, "cm");
    sensor.put("alert", "1");
    movement.backward(400ms);
    movement.right(90);
  } else {
    sensor.put("alert", "0");
    movement.forward(250ms);
  }

  wait(100ms);
}

movement.stop();
log("หยุดการทำงานเรียบร้อย");
```

### ตัวอย่างที่ 3: อ่าน-เขียนค่า `data1` และต่อหน่วยระยะทาง (`val + "m"`) แล้วอัปโหลดลงบอร์ด
```js
let val = sensor.get("data1");
log("ค่าเดิม:", val);
movement.forward(val + "m");

sensor.put("data1", 80);
log("ค่าใหม่:", sensor.get("data1"));
movement.backward(val + "m");
movement.stop();
```

### ตัวอย่างที่ 4: รอคำสั่งจากแป้นพิมพ์ด้วย `keyboard.wait()`
```js
log("กด Space เพื่อเริ่มเดินหน้า");
keyboard.wait("Space");

movement.forward(1m);
wait(500ms);
movement.stop();
```

---

## 📦 เวอร์ชันแบบฝังบนบอร์ดโดยตรง (`robotResize`) — Editor + Log + Manual Control

สำหรับกรณีที่ต้องการใช้งานแบบเรียบง่าย เปิดหน้าเว็บจาก IP ของบอร์ดโดยตรง (`http://192.168.4.1`) โดยไม่ต้องรัน React Web IDE บนคอมพิวเตอร์ และไม่ใช้ Bytecode / `if-else` / `loop` / `keyboard` สามารถอัปโหลดโค้ดจาก [robotResize.ino](file:///d:/allproject/Robots/esp8266/robotResize/robotResize.ino) ได้ทันที (ใช้ไลบรารีมาตรฐานในชุดบอร์ด ESP8266 Core ไม่ต้องติดตั้งไลบรารีเพิ่ม)

### โครงสร้างไฟล์ของ `robotResize`
- [robotResize.ino](file:///d:/allproject/Robots/esp8266/robotResize/robotResize.ino) — ไฟล์หลัก (`setup` / `loop`)
- [RobotConfig.h](file:///d:/allproject/Robots/esp8266/robotResize/src/RobotConfig.h) — กำหนดขามอเตอร์ (`D1`, `D2`, `D5`, `D6`), ค่า WiFi SoftAP และค่าเริ่มต้น EEPROM/LittleFS
- [MotorController.h](file:///d:/allproject/Robots/esp8266/robotResize/src/MotorController.h) / [MotorController.cpp](file:///d:/allproject/Robots/esp8266/robotResize/src/MotorController.cpp) — ควบคุมมอเตอร์ 4 ขา (`FORWARD`, `BACKWARD`, `LEFT`, `RIGHT`, `STOP`)
- [StorageManager.h](file:///d:/allproject/Robots/esp8266/robotResize/src/StorageManager.h) / [StorageManager.cpp](file:///d:/allproject/Robots/esp8266/robotResize/src/StorageManager.cpp) — จัดการบันทึกค่าเวลาต่อ Step (`stepMs`, `turnMs`) ลง **EEPROM** (`512 bytes`) และเก็บโปรแกรม (`/program.txt`) กับ Log (`/robot.log`) ลง **LittleFS** (Flash Size)
- [StepRunner.h](file:///d:/allproject/Robots/esp8266/robotResize/src/StepRunner.h) / [StepRunner.cpp](file:///d:/allproject/Robots/esp8266/robotResize/src/StepRunner.cpp) — แปลงคำสั่งทีละบรรทัดและสั่งวิ่งแบบ Non-blocking
- [WebUi.h](file:///d:/allproject/Robots/esp8266/robotResize/src/WebUi.h) — หน้าเว็บ **Step Editor + Manual Control + Log** ฝังใน `PROGMEM` (ไม่ใช้ CDN)
- [RobotHttpServer.h](file:///d:/allproject/Robots/esp8266/robotResize/src/RobotHttpServer.h) / [RobotHttpServer.cpp](file:///d:/allproject/Robots/esp8266/robotResize/src/RobotHttpServer.cpp) — Web Server พอร์ต `80` และ HTTP API

### คู่มือการใช้งาน Editor และ Manual Control บนบอร์ด (`robotResize`)

1. เชื่อมต่อ WiFi **`Robot_ESP8266`** (รหัสผ่าน `password123`) แล้วเปิดเบราว์เซอร์ไปที่ **`http://192.168.4.1`**
2. **การเชื่อมต่อ IP และหน้าต่างสถานะการทำงาน (Status Window + คิวส่งคำสั่ง):**
   - ช่อง `IP` ด้านบนจะดึง `192.168.4.1` ให้อัตโนมัติ (หรือกรอก IP ใหม่แล้วกด **Connect**)
   - มี **หน้าต่างสถานะการทำงาน** แสดงตลอดเวลาว่ากำลังดำเนินการอะไรอยู่ (เช่น `พร้อมทำงาน (Idle)`, `กำลังบันทึกโปรแกรมลง Flash...`, `กำลังรัน Step 2/5...`, `กำลังส่งคำสั่งบังคับ...`) พร้อมตัวนับ **คิว (`คิว: N`)**
   - คำสั่งทั้งหมดถูกส่งผ่าน **FIFO Command Queue (ทีละ 1 คำสั่ง)** เพื่อป้องกันคำสั่งชนกันหรือแซงกัน และจะ **Disable ปุ่มที่เกี่ยวข้องอัตโนมัติ** ระหว่างทำงาน (ยกเว้นปุ่ม **STOP / หยุด** และ `Spacebar` ที่กดหยุดฉุกเฉินได้ตลอดเวลา โดยกดแล้วจะล้างคิวค้างและสั่งหยุดทันที)
3. **Step Editor (ซ้าย ขวา หน้า หลัง + จำนวน Step):**
   - เขียนคำสั่งบรรทัดละ 1 คำสั่ง (หรือกดปุ่ม `+ FORWARD`, `+ BACKWARD`, `+ LEFT`, `+ RIGHT`, `+ STOP` เพื่อแทรก):
     ```text
     FORWARD 3
     RIGHT 1
     FORWARD 2
     LEFT 1
     BACKWARD 2
     ```
   - กด **Save Flash** เพื่อบันทึกลง `/program.txt` ใน LittleFS, **Load** เพื่อโหลดกลับมา, **Run** เพื่อสั่งวิ่ง, และ **STOP** เพื่อหยุดทันที
   - ปรับค่าเวลา `Move` (`stepMs`) และ `Turn` (`turnMs`) แล้วกด **Save EEPROM** เพื่อบันทึกลง EEPROM
4. **Manual Control และการยิงคำสั่งผ่าน IP แบบ Manual:**
   - ปุ่ม D-Pad 5 ทิศทาง (**เดินหน้า**, **ซ้าย**, **หยุด**, **ขวา**, **ถอยหลัง**) พร้อมควบคุมด้วยคีย์บอร์ด **`W` / `A` / `S` / `D`**, **ปุ่มลูกศร**, และ **`Spacebar`** = หยุด (ทำงานเมื่อไม่ได้พิมพ์อยู่ในช่อง Input/Editor)
   - สวิตช์ Checkbox **`โหมดกดค้าง (ปล่อย = หยุด)`**:
     - **เปิด (ติ๊กถูก):** กดปุ่มหรือกดคีย์ค้างเพื่อให้หุ่นยนต์เคลื่อนที่ และจะหยุดอัตโนมัติทันทีเมื่อปล่อยปุ่ม/ปล่อยคีย์
     - **ปิด (ไม่ติ๊ก):** กดแล้วมอเตอร์จะหมุนต่อเนื่องตลอด จนกว่าจะกดทิศทางอื่นหรือกดปุ่ม **หยุด** / **`Spacebar`**
   - ตัวเลือก **Step Mode**: หากติ๊กเลือก จะสั่งวิ่งตามจำนวน Step ที่กำหนดแล้วหยุดเอง
   - สามารถยิงคำสั่งผ่าน URL ในเบราว์เซอร์ได้โดยตรง เช่น:
     - `http://192.168.4.1/cmd?action=FORWARD&step=3` (เดินหน้า 3 step แล้วหยุด)
     - `http://192.168.4.1/cmd?action=LEFT&step=1` (หมุนซ้าย 1 step)
     - `http://192.168.4.1/cmd?action=FORWARD` (เดินหน้าต่อเนื่องจนกว่าจะสั่งหยุด)
     - `http://192.168.4.1/cmd?action=STOP` (หยุดมอเตอร์ทันที)
     - `http://192.168.4.1/api/run` / `/api/stop` / `/api/status` / `/api/logs`
5. **Board Log:** แสดงประวัติคำสั่งและการทำงานที่บันทึกใน `/robot.log` บน Flash พร้อมปุ่ม **Refresh** และ **Clear Log**

