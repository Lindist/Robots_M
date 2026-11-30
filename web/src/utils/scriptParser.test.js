import assert from 'node:assert/strict';
import test from 'node:test';
import { OP } from './scriptBytecodeCompiler.js';
import { parseRobotCode } from './scriptParser.js';
import { executeAstLive } from './scriptRuntime.js';

const CAL = { meter: 1500, cm: 15, turn: 600 };

test('parses valid movement script with wait() and mixed units', () => {
  const code = `
    // comment line
    movement.forward(2m);
    movement.right(90);
    wait(1s);
    movement.forward(50cm);
    movement.left(45deg);
    movement.backward(1.5s);
    movement.stop();
  `;
  const result = parseRobotCode(code, CAL);
  assert.equal(result.error, undefined);
  assert.equal(result.isLive, false);
  assert.deepEqual(result.steps, [
    { a: 'FORWARD', ms: 3000 },
    { a: 'RIGHT', ms: 600 },
    { a: 'STOP', ms: 1000 },
    { a: 'FORWARD', ms: 750 },
    { a: 'LEFT', ms: 300 },
    { a: 'BACKWARD', ms: 1500 },
    { a: 'STOP', ms: 100 },
  ]);
  assert.equal(result.totalMs, 7250);
});

test('guides user to use wait() instead of movement.wait()', () => {
  const result = parseRobotCode('movement.wait(1s);', CAL);
  assert.match(result.error, /wait\(\.\.\.\)/);
});

test('compiles variables, arithmetic, if/else, repeat, and for loops into Flash steps', () => {
  const code = `
    let dist = 100cm;
    let turnRight = true;
    repeat (2) {
      movement.forward(dist);
      if (turnRight) {
        movement.right(90);
      } else {
        movement.left(90);
      }
      turnRight = false;
    }
    for (let i = 0; i < 2; i++) {
      wait(200ms);
    }
  `;
  const result = parseRobotCode(code, CAL);
  assert.equal(result.error, undefined);
  assert.equal(result.isLive, false);
  assert.deepEqual(result.steps, [
    { a: 'FORWARD', ms: 1500 },
    { a: 'RIGHT', ms: 600 },
    { a: 'FORWARD', ms: 1500 },
    { a: 'LEFT', ms: 600 },
    { a: 'STOP', ms: 200 },
    { a: 'STOP', ms: 200 },
  ]);
});

test('executes sensor.get("key") and sensor.put("key", value) with keyboard in live runtime', async () => {
  const code = `
    let limit = 30;
    let d = sensor.get("distance");
    if (d < limit) {
      log("obstacle", d);
      sensor.put("alert", "on");
      sensor.put("ping");
      movement.backward(10ms);
    } else {
      movement.forward(10ms);
    }
    if (keyboard.isPressed("W")) {
      movement.left(10ms);
    }
  `;
  const compiled = parseRobotCode(code, CAL);
  assert.equal(compiled.error, undefined);
  assert.equal(compiled.isLive, true);

  const actions = [];
  const logs = [];
  const putEvents = [];
  const controller = new AbortController();

  const execRes = await executeAstLive(compiled.ast, {
    calibration: CAL,
    signal: controller.signal,
    onAction: async (act) => {
      actions.push(act);
    },
    sensor: {
      get: async (key) => (key === 'distance' ? 15 : 0),
      put: async (key, value) => {
        putEvents.push({ [key]: value });
      },
    },
    keyboard: {
      isPressed: (k) => k.toUpperCase() === 'W',
      getLast: () => 'W',
      waitForKey: async () => 'W',
    },
    onLog: (msg) => logs.push(msg),
  });

  assert.equal(execRes.error, undefined);
  assert.deepEqual(putEvents, [{ alert: 'on' }, { ping: '1' }]);
  assert.deepEqual(actions, ['BACKWARD', 'LEFT', 'STOP']);
  assert.equal(logs.length, 1);
  assert.match(logs[0], /obstacle 15/);
});

test('supports string-concatenated units like val + "m" or val + "ms"', async () => {
  const code = `
    let val = sensor.get("data1");
    movement.forward(val + "ms");
    wait(val + "ms");
  `;
  const compiled = parseRobotCode(code, CAL);
  assert.equal(compiled.error, undefined);

  const actions = [];
  const execRes = await executeAstLive(compiled.ast, {
    calibration: CAL,
    signal: new AbortController().signal,
    onAction: async (act) => actions.push(act),
    sensor: {
      get: async () => 5,
      put: async () => {},
    },
    keyboard: { isPressed: () => false, getLast: () => '', waitForKey: async () => '' },
  });

  assert.equal(execRes.error, undefined);
  assert.deepEqual(actions, ['FORWARD', 'STOP', 'STOP']);
});

test('returns descriptive error on invalid syntax or empty program', () => {
  assert.match(parseRobotCode('movement.fly(10m);').error, /บรรทัดที่ 1/);
  assert.match(parseRobotCode('sensor.get();').error, /sensor\.get/);
  assert.equal(parseRobotCode('// only comments\n\n').error, 'ไม่มีคำสั่งในโค้ด');
});

test('compiles sensor.get/put, string units, control flow, and keyboard into ESP8266 bytecode', () => {
  const code = `
    let val = sensor.get("data1");
    movement.forward(val + "m");
    sensor.put("data1", 80);
    log("ค่าใหม่:", sensor.get("data1"));
    movement.backward(val + "m");

    repeat (2) {
      if (sensor.distance() < 20 && !keyboard.isPressed("Space")) {
        movement.left(90);
        continue;
      }
      break;
    }

    for (let i = 0; i < 3; i++) {
      wait(100ms);
    }
  `;
  const result = parseRobotCode(code, CAL);
  assert.equal(result.error, undefined);
  assert.ok(result.bytecode);
  assert.equal(result.bytecode.cmd, 'UPLOAD_BYTECODE');
  assert.equal(result.usesSensor, true);
  assert.equal(result.usesKeyboard, true);
  assert.ok(result.bytecode.strings.includes('data1'));
  assert.ok(result.bytecode.strings.includes('m'));
  assert.ok(result.bytecode.ops.some((instr) => instr[0] === OP.SENSOR_GET));
  assert.ok(result.bytecode.ops.some((instr) => instr[0] === OP.SENSOR_PUT));
  assert.ok(result.bytecode.ops.some((instr) => instr[0] === OP.KEY_PRESSED));
  assert.ok(result.bytecode.ops.some((instr) => instr[0] === OP.MOVE));
  assert.ok(result.bytecode.ops.some((instr) => instr[0] === OP.LOG));
  assert.equal(result.bytecode.ops.at(-1)[0], OP.HALT);
});

test('rejects invalid variable mutation or break outside loop during bytecode compile', () => {
  const constErr = parseRobotCode('const x = 10;\nx = 20;\nmovement.stop();', CAL);
  assert.match(constErr.error, /const/);

  const undeclaredErr = parseRobotCode('y = 5;\nmovement.stop();', CAL);
  assert.match(undeclaredErr.error, /ยังไม่ได้ประกาศตัวแปร/);

  const breakErr = parseRobotCode('break;\nmovement.stop();', CAL);
  assert.match(breakErr.error, /break\/continue/);
});
