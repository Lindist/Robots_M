import { DEFAULT_CALIBRATION } from '../constants/robot.js';

const MAX_STATIC_STEPS = 50;
const MAX_STATIC_ITERATIONS = 500;
const MAX_LIVE_LOOP_GUARD = 100000;

class BreakSignal {}
class ContinueSignal {}

export class RuntimeError extends Error {}

function isUnitValue(val) {
  return val !== null && typeof val === 'object' && val.__unit === 'ms';
}

function makeUnitMs(value) {
  return { __unit: 'ms', value };
}

function unwrap(val) {
  return isUnitValue(val) ? val.value : val;
}

export function formatValue(val) {
  if (isUnitValue(val)) return `${Math.round(val.value)}ms`;
  return String(val);
}

function normalizeCalibration(calibration = DEFAULT_CALIBRATION) {
  return {
    meter: Number(calibration.meter) || DEFAULT_CALIBRATION.meter,
    cm: Number(calibration.cm) || DEFAULT_CALIBRATION.cm,
    turn: Number(calibration.turn) || DEFAULT_CALIBRATION.turn,
  };
}

function resolveLiteralUnit(value, unit, cal) {
  if (!unit) return value;
  const multipliers = {
    m: cal.meter,
    cm: cal.cm,
    s: 1000,
    ms: 1,
    deg: cal.turn / 90,
  };
  return makeUnitMs(value * multipliers[unit]);
}

const STRING_UNIT_PATTERN = /^([0-9]+(?:\.[0-9]+)?)\s*(m|cm|s|ms|deg)?$/i;

function resolveCommandMs(commandName, argVal, cal) {
  if (isUnitValue(argVal)) {
    return Math.max(0, Math.round(argVal.value));
  }
  if (typeof argVal === 'string') {
    const match = argVal.trim().match(STRING_UNIT_PATTERN);
    if (match) {
      const parsedNum = parseFloat(match[1]);
      const parsedUnit = (match[2] || '').toLowerCase();
      if (parsedUnit) {
        return Math.max(0, Math.round(resolveLiteralUnit(parsedNum, parsedUnit, cal).value));
      }
      return resolveCommandMs(commandName, parsedNum, cal);
    }
  }
  const num = Number(argVal);
  if (Number.isNaN(num) || num < 0) {
    throw new RuntimeError(`ค่าเวลา/ระยะทางไม่ถูกต้อง: "${argVal}"`);
  }
  if (commandName === 'left' || commandName === 'right') {
    return Math.round((num / 90) * cal.turn);
  }
  if (commandName === 'wait') {
    return Math.round(num * 1000);
  }
  return Math.round(num);
}

class Scope {
  constructor(parent = null) {
    this.parent = parent;
    this.vars = Object.create(null);
    this.consts = new Set();
  }

  define(name, value, isConst = false) {
    this.vars[name] = value;
    if (isConst) this.consts.add(name);
  }

  resolveScope(name) {
    if (Object.prototype.hasOwnProperty.call(this.vars, name)) return this;
    return this.parent ? this.parent.resolveScope(name) : null;
  }

  get(name, line) {
    const scope = this.resolveScope(name);
    if (!scope) {
      throw new RuntimeError(`บรรทัดที่ ${line}: ยังไม่ได้ประกาศตัวแปร "${name}"`);
    }
    return scope.vars[name];
  }

  assign(name, value, line) {
    const scope = this.resolveScope(name);
    if (!scope) {
      throw new RuntimeError(`บรรทัดที่ ${line}: ยังไม่ได้ประกาศตัวแปร "${name}"`);
    }
    if (scope.consts.has(name)) {
      throw new RuntimeError(`บรรทัดที่ ${line}: ไม่สามารถแก้ไขค่า const "${name}" ได้`);
    }
    scope.vars[name] = value;
    return value;
  }

  snapshot() {
    const out = this.parent ? this.parent.snapshot() : {};
    for (const [k, v] of Object.entries(this.vars)) {
      out[k] = formatValue(v);
    }
    return out;
  }
}

function applyBinaryOp(op, left, right, line) {
  const lRaw = unwrap(left);
  const rRaw = unwrap(right);

  if (op === '+' && (typeof lRaw === 'string' || typeof rRaw === 'string')) {
    return String(lRaw) + String(rRaw);
  }

  const preserveMs =
    (isUnitValue(left) || isUnitValue(right)) &&
    ['+', '-', '*', '/'].includes(op);

  const ops = {
    '+': () => lRaw + rRaw,
    '-': () => lRaw - rRaw,
    '*': () => lRaw * rRaw,
    '/': () => {
      if (rRaw === 0) throw new RuntimeError(`บรรทัดที่ ${line}: หารด้วยศูนย์ไม่ได้`);
      return lRaw / rRaw;
    },
    '%': () => lRaw % rRaw,
    '==': () => lRaw === rRaw,
    '!=': () => lRaw !== rRaw,
    '<': () => lRaw < rRaw,
    '<=': () => lRaw <= rRaw,
    '>': () => lRaw > rRaw,
    '>=': () => lRaw >= rRaw,
  };

  if (!(op in ops)) {
    throw new RuntimeError(`บรรทัดที่ ${line}: ไม่รองรับตัวดำเนินการ "${op}"`);
  }

  const result = ops[op]();
  return preserveMs ? makeUnitMs(result) : result;
}

function isTruthy(val) {
  return Boolean(unwrap(val));
}

function sleepAbortable(ms, signal) {
  if (ms <= 0) return Promise.resolve();
  return new Promise((resolve) => {
    if (signal?.aborted) {
      resolve();
      return;
    }
    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', onAbort);
      resolve();
    }, ms);
    const onAbort = () => {
      clearTimeout(timer);
      resolve();
    };
    signal?.addEventListener('abort', onAbort, { once: true });
  });
}

/**
 * Statically compile deterministic AST (no sensors/keyboard) into flat step list for ESP8266 Flash.
 */
export function compileAstToSteps(ast, calibration) {
  const cal = normalizeCalibration(calibration);
  const steps = [];
  let totalMs = 0;
  let iterations = 0;

  function tickLoop(line) {
    iterations += 1;
    if (iterations > MAX_STATIC_ITERATIONS) {
      throw new RuntimeError(`__LIVE_REQUIRED__:บรรทัดที่ ${line}: ลูปทำงานเกิน ${MAX_STATIC_ITERATIONS} รอบ`);
    }
  }

  function pushStep(action, ms) {
    if (steps.length >= MAX_STATIC_STEPS) {
      throw new RuntimeError(`__LIVE_REQUIRED__:จำนวนขั้นตอนเกิน ${MAX_STATIC_STEPS} ขั้นตอนสำหรับ Flash`);
    }
    steps.push({ a: action, ms });
    totalMs += ms;
  }

  function evalStaticExpr(node, scope) {
    switch (node.type) {
      case 'NumberLiteral':
        return resolveLiteralUnit(node.value, node.unit, cal);
      case 'StringLiteral':
      case 'BooleanLiteral':
        return node.value;
      case 'Identifier':
        return scope.get(node.name, node.line);
      case 'Unary': {
        const val = evalStaticExpr(node.argument, scope);
        if (node.operator === '!') return !isTruthy(val);
        return isUnitValue(val) ? makeUnitMs(-val.value) : -val;
      }
      case 'Binary': {
        if (node.operator === '&&') {
          return isTruthy(evalStaticExpr(node.left, scope)) && isTruthy(evalStaticExpr(node.right, scope));
        }
        if (node.operator === '||') {
          return isTruthy(evalStaticExpr(node.left, scope)) || isTruthy(evalStaticExpr(node.right, scope));
        }
        return applyBinaryOp(
          node.operator,
          evalStaticExpr(node.left, scope),
          evalStaticExpr(node.right, scope),
          node.line
        );
      }
      case 'Assign': {
        const rhs = evalStaticExpr(node.value, scope);
        const cur = scope.get(node.name, node.line);
        const nextVal =
          node.operator === '='
            ? rhs
            : applyBinaryOp(node.operator[0], cur, rhs, node.line);
        return scope.assign(node.name, nextVal, node.line);
      }
      case 'Update': {
        const cur = scope.get(node.name, node.line);
        const delta = node.operator === '++' ? 1 : -1;
        return scope.assign(node.name, applyBinaryOp('+', cur, delta, node.line), node.line);
      }
      case 'Call': {
        if (node.callee === 'wait') {
          const ms = resolveCommandMs('wait', evalStaticExpr(node.args[0], scope), cal);
          pushStep('STOP', ms);
          return null;
        }
        // log/print evaluated for argument validity, ignored in Flash steps
        node.args.forEach((arg) => evalStaticExpr(arg, scope));
        return null;
      }
      case 'MemberCall': {
        if (node.object === 'movement') {
          if (node.method === 'stop') {
            pushStep('STOP', 100);
            return null;
          }
          const ms = resolveCommandMs(node.method, evalStaticExpr(node.args[0], scope), cal);
          pushStep(node.method.toUpperCase(), ms);
          return null;
        }
        throw new RuntimeError(`__LIVE_REQUIRED__:คำสั่ง ${node.object}.${node.method}() ต้องรันแบบ Live`);
      }
      default:
        return null;
    }
  }

  function execStaticStmt(stmt, scope) {
    switch (stmt.type) {
      case 'VarDecl':
        scope.define(stmt.name, evalStaticExpr(stmt.init, scope), stmt.kind === 'const');
        break;
      case 'ExprStmt':
        evalStaticExpr(stmt.expression, scope);
        break;
      case 'Block': {
        const child = new Scope(scope);
        for (const s of stmt.body) execStaticStmt(s, child);
        break;
      }
      case 'If': {
        if (isTruthy(evalStaticExpr(stmt.test, scope))) {
          execStaticStmt(stmt.consequent, scope);
        } else if (stmt.alternate) {
          execStaticStmt(stmt.alternate, scope);
        }
        break;
      }
      case 'Repeat': {
        const count = Math.max(0, Math.floor(unwrap(evalStaticExpr(stmt.count, scope))));
        for (let i = 0; i < count; i += 1) {
          tickLoop(stmt.line);
          try {
            execStaticStmt(stmt.body, scope);
          } catch (sig) {
            if (sig instanceof ContinueSignal) continue;
            if (sig instanceof BreakSignal) break;
            throw sig;
          }
        }
        break;
      }
      case 'While': {
        while (isTruthy(evalStaticExpr(stmt.test, scope))) {
          tickLoop(stmt.line);
          try {
            execStaticStmt(stmt.body, scope);
          } catch (sig) {
            if (sig instanceof ContinueSignal) continue;
            if (sig instanceof BreakSignal) break;
            throw sig;
          }
        }
        break;
      }
      case 'For': {
        const loopScope = new Scope(scope);
        if (stmt.init) execStaticStmt(stmt.init, loopScope);
        while (!stmt.test || isTruthy(evalStaticExpr(stmt.test, loopScope))) {
          tickLoop(stmt.line);
          try {
            execStaticStmt(stmt.body, loopScope);
          } catch (sig) {
            if (sig instanceof BreakSignal) break;
            if (!(sig instanceof ContinueSignal)) throw sig;
          }
          if (stmt.update) evalStaticExpr(stmt.update, loopScope);
        }
        break;
      }
      case 'Break':
        throw new BreakSignal();
      case 'Continue':
        throw new ContinueSignal();
      default:
        break;
    }
  }

  try {
    const rootScope = new Scope();
    for (const stmt of ast.body) {
      execStaticStmt(stmt, rootScope);
    }
    return { steps, totalMs, isLive: false };
  } catch (err) {
    if (err instanceof RuntimeError && err.message.startsWith('__LIVE_REQUIRED__:')) {
      return {
        steps: [],
        totalMs: 0,
        isLive: true,
        liveReason: err.message.replace('__LIVE_REQUIRED__:', ''),
      };
    }
    if (err instanceof BreakSignal || err instanceof ContinueSignal) {
      return { error: 'คำสั่ง break/continue ใช้ได้เฉพาะภายในลูปเท่านั้น' };
    }
    return { error: err.message };
  }
}

/**
 * Execute robot AST asynchronously with live sensor, keyboard, variable, and control-flow support.
 */
export async function executeAstLive(ast, {
  calibration,
  signal,
  onAction,
  sensor,
  keyboard,
  onLog,
  onSnapshot,
}) {
  const cal = normalizeCalibration(calibration);
  const rootScope = new Scope();
  let loopTicks = 0;

  const checkAborted = () => {
    if (signal?.aborted) throw new RuntimeError('__ABORTED__');
  };

  const emitSnapshot = (scope, statusText) => {
    onSnapshot?.({ variables: scope.snapshot(), statusText });
  };

  async function yieldLoopTick() {
    checkAborted();
    loopTicks += 1;
    if (loopTicks > MAX_LIVE_LOOP_GUARD) {
      throw new RuntimeError('หยุดอัตโนมัติ: ลูปทำงานต่อเนื่องเกินขีดจำกัด');
    }
    if (loopTicks % 20 === 0) {
      await sleepAbortable(10, signal);
    }
  }

  async function evalLiveExpr(node, scope) {
    checkAborted();
    switch (node.type) {
      case 'NumberLiteral':
        return resolveLiteralUnit(node.value, node.unit, cal);
      case 'StringLiteral':
      case 'BooleanLiteral':
        return node.value;
      case 'Identifier':
        return scope.get(node.name, node.line);
      case 'Unary': {
        const val = await evalLiveExpr(node.argument, scope);
        if (node.operator === '!') return !isTruthy(val);
        return isUnitValue(val) ? makeUnitMs(-val.value) : -val;
      }
      case 'Binary': {
        if (node.operator === '&&') {
          if (!isTruthy(await evalLiveExpr(node.left, scope))) return false;
          return isTruthy(await evalLiveExpr(node.right, scope));
        }
        if (node.operator === '||') {
          if (isTruthy(await evalLiveExpr(node.left, scope))) return true;
          return isTruthy(await evalLiveExpr(node.right, scope));
        }
        const left = await evalLiveExpr(node.left, scope);
        const right = await evalLiveExpr(node.right, scope);
        return applyBinaryOp(node.operator, left, right, node.line);
      }
      case 'Assign': {
        const rhs = await evalLiveExpr(node.value, scope);
        const cur = scope.get(node.name, node.line);
        const nextVal =
          node.operator === '='
            ? rhs
            : applyBinaryOp(node.operator[0], cur, rhs, node.line);
        const assigned = scope.assign(node.name, nextVal, node.line);
        emitSnapshot(scope, `${node.name} = ${formatValue(assigned)}`);
        return assigned;
      }
      case 'Update': {
        const cur = scope.get(node.name, node.line);
        const delta = node.operator === '++' ? 1 : -1;
        const nextVal = scope.assign(node.name, applyBinaryOp('+', cur, delta, node.line), node.line);
        emitSnapshot(scope, `${node.name} = ${formatValue(nextVal)}`);
        return nextVal;
      }
      case 'Call': {
        const evalArgs = [];
        for (const arg of node.args) {
          evalArgs.push(await evalLiveExpr(arg, scope));
        }
        if (node.callee === 'wait') {
          const ms = resolveCommandMs('wait', evalArgs[0], cal);
          emitSnapshot(scope, `wait(${ms}ms)`);
          await onAction('STOP');
          await sleepAbortable(ms, signal);
          return null;
        }
        const text = evalArgs.map((a) => formatValue(a)).join(' ');
        onLog?.(`💬 ${text}`, 'info');
        return null;
      }
      case 'MemberCall': {
        const evalArgs = [];
        for (const arg of node.args) {
          evalArgs.push(await evalLiveExpr(arg, scope));
        }

        if (node.object === 'movement') {
          if (node.method === 'stop') {
            emitSnapshot(scope, 'movement.stop()');
            await onAction('STOP');
            await sleepAbortable(100, signal);
            return null;
          }
          const ms = resolveCommandMs(node.method, evalArgs[0], cal);
          const action = node.method.toUpperCase();
          emitSnapshot(scope, `movement.${node.method}(${ms}ms)`);
          await onAction(action);
          await sleepAbortable(ms, signal);
          return null;
        }

        if (node.object === 'sensor') {
          if (node.method === 'get') {
            const key = String(unwrap(evalArgs[0]));
            const reading = await sensor.get(key);
            emitSnapshot(scope, `sensor.get("${key}") → ${reading}`);
            return reading;
          }
          if (node.method === 'put') {
            const key = String(unwrap(evalArgs[0]));
            const rawVal = evalArgs.length >= 2 ? unwrap(evalArgs[1]) : '1';
            const valStr = String(rawVal);
            await sensor.put(key, valStr);
            emitSnapshot(scope, `sensor.put("${key}", "${valStr}")`);
            return valStr;
          }
          const target = evalArgs[0] !== undefined ? String(unwrap(evalArgs[0])) : '';
          const fallbackKey =
            node.method === 'read'
              ? target
              : node.method === 'analog'
                ? 'a0'
                : node.method === 'digital'
                  ? (target || 'd0')
                  : 'distance';
          const reading = await sensor.get(fallbackKey);
          emitSnapshot(scope, `sensor.${node.method}() → ${reading}`);
          return reading;
        }

        if (node.object === 'keyboard') {
          if (node.method === 'ispressed') {
            const keyName = evalArgs[0] !== undefined ? String(unwrap(evalArgs[0])) : '';
            return keyboard.isPressed(keyName);
          }
          if (node.method === 'last') {
            return keyboard.getLast();
          }
          if (node.method === 'wait') {
            const targetKey = evalArgs[0] !== undefined ? String(unwrap(evalArgs[0])) : '';
            emitSnapshot(scope, targetKey ? `รอการกดปุ่ม "${targetKey}"...` : 'รอการกดปุ่มใดๆ...');
            return keyboard.waitForKey(targetKey, signal);
          }
        }
        return null;
      }
      default:
        return null;
    }
  }

  async function execLiveStmt(stmt, scope) {
    checkAborted();
    switch (stmt.type) {
      case 'VarDecl': {
        const val = await evalLiveExpr(stmt.init, scope);
        scope.define(stmt.name, val, stmt.kind === 'const');
        emitSnapshot(scope, `${stmt.kind} ${stmt.name} = ${formatValue(val)}`);
        break;
      }
      case 'ExprStmt':
        await evalLiveExpr(stmt.expression, scope);
        break;
      case 'Block': {
        const child = new Scope(scope);
        for (const s of stmt.body) await execLiveStmt(s, child);
        break;
      }
      case 'If': {
        if (isTruthy(await evalLiveExpr(stmt.test, scope))) {
          await execLiveStmt(stmt.consequent, scope);
        } else if (stmt.alternate) {
          await execLiveStmt(stmt.alternate, scope);
        }
        break;
      }
      case 'Repeat': {
        const count = Math.max(0, Math.floor(unwrap(await evalLiveExpr(stmt.count, scope))));
        for (let i = 0; i < count; i += 1) {
          await yieldLoopTick();
          try {
            await execLiveStmt(stmt.body, scope);
          } catch (sig) {
            if (sig instanceof ContinueSignal) continue;
            if (sig instanceof BreakSignal) break;
            throw sig;
          }
        }
        break;
      }
      case 'While': {
        while (isTruthy(await evalLiveExpr(stmt.test, scope))) {
          await yieldLoopTick();
          try {
            await execLiveStmt(stmt.body, scope);
          } catch (sig) {
            if (sig instanceof ContinueSignal) continue;
            if (sig instanceof BreakSignal) break;
            throw sig;
          }
        }
        break;
      }
      case 'For': {
        const loopScope = new Scope(scope);
        if (stmt.init) await execLiveStmt(stmt.init, loopScope);
        while (!stmt.test || isTruthy(await evalLiveExpr(stmt.test, loopScope))) {
          await yieldLoopTick();
          try {
            await execLiveStmt(stmt.body, loopScope);
          } catch (sig) {
            if (sig instanceof BreakSignal) break;
            if (!(sig instanceof ContinueSignal)) throw sig;
          }
          if (stmt.update) await evalLiveExpr(stmt.update, loopScope);
        }
        break;
      }
      case 'Break':
        throw new BreakSignal();
      case 'Continue':
        throw new ContinueSignal();
      default:
        break;
    }
  }

  try {
    for (const stmt of ast.body) {
      await execLiveStmt(stmt, rootScope);
    }
    await onAction('STOP');
    emitSnapshot(rootScope, 'เสร็จสิ้นการทำงาน');
    return { aborted: false };
  } catch (err) {
    await onAction('STOP');
    if (err instanceof RuntimeError && err.message === '__ABORTED__') {
      return { aborted: true };
    }
    if (err instanceof BreakSignal || err instanceof ContinueSignal) {
      return { error: 'คำสั่ง break/continue ใช้ได้เฉพาะภายในลูปเท่านั้น' };
    }
    return { error: err.message };
  }
}
