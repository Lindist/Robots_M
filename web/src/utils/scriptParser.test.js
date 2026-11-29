import assert from 'node:assert/strict';
import test from 'node:test';
import { parseRobotCode } from './scriptParser.js';

test('parses valid movement script with mixed units', () => {
  const code = `
    // comment line
    movement.forward(2m);
    movement.right(90);
    movement.wait(1s);
    movement.forward(50cm);
    movement.left(45deg);
    movement.backward(1.5s);
    movement.stop();
  `;
  const result = parseRobotCode(code, { meter: 1500, cm: 15, turn: 600 });
  assert.equal(result.error, undefined);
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

test('returns descriptive error on invalid syntax', () => {
  const result = parseRobotCode('movement.fly(10m);');
  assert.match(result.error, /บรรทัดที่ 1/);
});

test('returns error when script has no commands', () => {
  const result = parseRobotCode('// only comments\n\n');
  assert.equal(result.error, 'ไม่มีคำสั่งในโค้ด');
});
