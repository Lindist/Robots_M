import { DEFAULT_CALIBRATION } from '../constants/robot.js';

const COMMAND_PATTERN = /^movement\.(forward|backward|left|right|wait|stop)\(([^)]*)\)$/i;
const VALUE_PATTERN = /^([0-9]+(?:\.[0-9]+)?)\s*(m|cm|s|ms|deg)?$/i;

function resolveDurationMs(func, num, unit, cal) {
  if (func === 'forward' || func === 'backward') {
    const multipliers = {
      m: cal.meter,
      cm: cal.cm,
      s: 1000,
      ms: 1,
      '': 1,
    };
    if (!(unit in multipliers)) {
      return { error: `ไม่รองรับหน่วย "${unit}"` };
    }
    return { action: func.toUpperCase(), ms: Math.round(num * multipliers[unit]) };
  }

  if (func === 'left' || func === 'right') {
    const multipliers = {
      s: 1000,
      ms: 1,
      deg: cal.turn / 90,
      '': cal.turn / 90,
    };
    if (!(unit in multipliers)) {
      return { error: `ไม่รองรับหน่วย "${unit}" สำหรับการเลี้ยว` };
    }
    return { action: func.toUpperCase(), ms: Math.round(num * multipliers[unit]) };
  }

  if (func === 'wait') {
    const multipliers = {
      s: 1000,
      '': 1000,
      ms: 1,
    };
    if (!(unit in multipliers)) {
      return { error: 'wait ใช้หน่วย s หรือ ms' };
    }
    return { action: 'STOP', ms: Math.round(num * multipliers[unit]) };
  }

  return { error: `ไม่รองรับคำสั่ง "${func}"` };
}

/**
 * Parse robot movement DSL lines into executable WebSocket step objects.
 */
export function parseRobotCode(code, calibration = DEFAULT_CALIBRATION) {
  const cal = {
    meter: Number(calibration.meter) || DEFAULT_CALIBRATION.meter,
    cm: Number(calibration.cm) || DEFAULT_CALIBRATION.cm,
    turn: Number(calibration.turn) || DEFAULT_CALIBRATION.turn,
  };

  const lines = String(code ?? '').split('\n');
  const steps = [];
  let totalMs = 0;

  for (let i = 0; i < lines.length; i++) {
    const original = lines[i].trim();
    if (!original || original.startsWith('//')) continue;

    const line = original.endsWith(';') ? original.slice(0, -1).trim() : original;
    const match = line.match(COMMAND_PATTERN);
    if (!match) {
      return { error: `บรรทัดที่ ${i + 1}: รูปแบบไม่ถูกต้อง → "${original}"` };
    }

    const func = match[1].toLowerCase();
    const rawArg = match[2].trim();

    if (func === 'stop') {
      steps.push({ a: 'STOP', ms: 100 });
      totalMs += 100;
      continue;
    }

    if (!rawArg) {
      return { error: `บรรทัดที่ ${i + 1}: ต้องระบุค่าพารามิเตอร์` };
    }

    const valMatch = rawArg.match(VALUE_PATTERN);
    if (!valMatch) {
      return { error: `บรรทัดที่ ${i + 1}: ค่าพารามิเตอร์ไม่ถูกต้อง → "${rawArg}"` };
    }

    const num = parseFloat(valMatch[1]);
    const unit = (valMatch[2] || '').toLowerCase();
    const resolved = resolveDurationMs(func, num, unit, cal);

    if (resolved.error) {
      return { error: `บรรทัดที่ ${i + 1}: ${resolved.error}` };
    }

    steps.push({ a: resolved.action, ms: resolved.ms });
    totalMs += resolved.ms;
  }

  if (steps.length === 0) {
    return { error: 'ไม่มีคำสั่งในโค้ด' };
  }

  return { steps, totalMs };
}
