export const VM_LIMITS = {
  MAX_INSTRUCTIONS: 256,
  MAX_STRINGS: 48,
  MAX_VARS: 32,
};

export const OP = {
  NOP: 0,
  PUSH_NUM: 1,
  PUSH_BOOL: 2,
  PUSH_STR: 3,
  PUSH_UNIT: 4,
  PUSH_NULL: 5,
  POP: 6,
  LOAD: 7,
  STORE: 8,
  ADD: 9,
  SUB: 10,
  MUL: 11,
  DIV: 12,
  MOD: 13,
  NEG: 14,
  NOT: 15,
  TO_BOOL: 16,
  EQ: 17,
  NEQ: 18,
  LT: 19,
  LTE: 20,
  GT: 21,
  GTE: 22,
  JMP: 23,
  JMP_FALSE: 24,
  JMP_FALSE_KEEP: 25,
  JMP_TRUE_KEEP: 26,
  MOVE: 27,
  WAIT: 28,
  SENSOR_GET: 29,
  SENSOR_PUT: 30,
  KEY_PRESSED: 31,
  KEY_LAST: 32,
  KEY_WAIT: 33,
  LOG: 34,
  HALT: 35,
};

export const UNIT_CODE = {
  ms: 0,
  s: 1,
  cm: 2,
  m: 3,
  deg: 4,
};

export const ACTION_CODE = {
  stop: 0,
  forward: 1,
  backward: 2,
  left: 3,
  right: 4,
};

const BINARY_OP_CODE = {
  '+': OP.ADD,
  '-': OP.SUB,
  '*': OP.MUL,
  '/': OP.DIV,
  '%': OP.MOD,
  '==': OP.EQ,
  '!=': OP.NEQ,
  '<': OP.LT,
  '<=': OP.LTE,
  '>': OP.GT,
  '>=': OP.GTE,
};

class BytecodeCompileError extends Error {}

class CompileScope {
  constructor(parent = null) {
    this.parent = parent;
    this.vars = Object.create(null);
  }

  resolve(name) {
    if (Object.prototype.hasOwnProperty.call(this.vars, name)) {
      return this.vars[name];
    }
    return this.parent ? this.parent.resolve(name) : null;
  }
}

/**
 * Compile the full Robot Script AST into compact stack-based VM bytecode
 * suitable for persistent upload and execution on the ESP8266 firmware.
 */
export function compileAstToBytecode(ast) {
  const ops = [];
  const strings = [];
  const stringMap = new Map();
  const loopStack = [];

  let nextSlot = 0;
  let maxVars = 0;
  let usesKeyboard = false;
  let usesSensor = false;

  const allocSlot = () => {
    if (nextSlot >= VM_LIMITS.MAX_VARS) {
      throw new BytecodeCompileError(
        `ตัวแปรเกินขีดจำกัดของบอร์ด (สูงสุด ${VM_LIMITS.MAX_VARS} ตัวแปร)`
      );
    }
    const slot = nextSlot;
    nextSlot += 1;
    if (nextSlot > maxVars) maxVars = nextSlot;
    return slot;
  };

  const defineVar = (scope, name, isConst, line) => {
    if (Object.prototype.hasOwnProperty.call(scope.vars, name)) {
      throw new BytecodeCompileError(`บรรทัดที่ ${line}: ประกาศตัวแปร "${name}" ซ้ำในบล็อกเดียวกัน`);
    }
    const slot = allocSlot();
    scope.vars[name] = { slot, isConst };
    return slot;
  };

  const resolveVar = (scope, name, line, requireMutable = false) => {
    const info = scope.resolve(name);
    if (!info) {
      throw new BytecodeCompileError(`บรรทัดที่ ${line}: ยังไม่ได้ประกาศตัวแปร "${name}"`);
    }
    if (requireMutable && info.isConst) {
      throw new BytecodeCompileError(`บรรทัดที่ ${line}: ไม่สามารถแก้ไขค่า const "${name}" ได้`);
    }
    return info.slot;
  };

  const internString = (str) => {
    const val = String(str ?? '');
    if (stringMap.has(val)) {
      return stringMap.get(val);
    }
    if (strings.length >= VM_LIMITS.MAX_STRINGS) {
      throw new BytecodeCompileError(
        `ข้อความในโปรแกรมเกินขีดจำกัดของบอร์ด (สูงสุด ${VM_LIMITS.MAX_STRINGS} ข้อความ)`
      );
    }
    const idx = strings.length;
    strings.push(val);
    stringMap.set(val, idx);
    return idx;
  };

  const emit = (op, argI = undefined, argF = undefined) => {
    if (ops.length >= VM_LIMITS.MAX_INSTRUCTIONS) {
      throw new BytecodeCompileError(
        `โปรแกรมใหญ่เกินขีดจำกัดของบอร์ด (สูงสุด ${VM_LIMITS.MAX_INSTRUCTIONS} คำสั่ง Bytecode)`
      );
    }
    const idx = ops.length;
    if (argF !== undefined) {
      ops.push([op, argI ?? 0, argF]);
    } else if (argI !== undefined) {
      ops.push([op, argI]);
    } else {
      ops.push([op]);
    }
    return idx;
  };

  const patchJump = (instrIdx, targetPc) => {
    ops[instrIdx][1] = targetPc;
  };

  function compileExpr(node, scope) {
    switch (node.type) {
      case 'NumberLiteral':
        if (node.unit && Object.prototype.hasOwnProperty.call(UNIT_CODE, node.unit)) {
          emit(OP.PUSH_UNIT, UNIT_CODE[node.unit], node.value);
        } else {
          emit(OP.PUSH_NUM, 0, node.value);
        }
        return;

      case 'StringLiteral':
        emit(OP.PUSH_STR, internString(node.value));
        return;

      case 'BooleanLiteral':
        emit(OP.PUSH_BOOL, node.value ? 1 : 0);
        return;

      case 'Identifier': {
        const slot = resolveVar(scope, node.name, node.line, false);
        emit(OP.LOAD, slot);
        return;
      }

      case 'Unary':
        compileExpr(node.argument, scope);
        emit(node.operator === '!' ? OP.NOT : OP.NEG);
        return;

      case 'Binary': {
        if (node.operator === '&&') {
          compileExpr(node.left, scope);
          const jmpFalse = emit(OP.JMP_FALSE_KEEP, -1);
          compileExpr(node.right, scope);
          emit(OP.TO_BOOL);
          patchJump(jmpFalse, ops.length);
          return;
        }
        if (node.operator === '||') {
          compileExpr(node.left, scope);
          const jmpTrue = emit(OP.JMP_TRUE_KEEP, -1);
          compileExpr(node.right, scope);
          emit(OP.TO_BOOL);
          patchJump(jmpTrue, ops.length);
          return;
        }
        const binOp = BINARY_OP_CODE[node.operator];
        if (binOp === undefined) {
          throw new BytecodeCompileError(`บรรทัดที่ ${node.line}: ไม่รองรับตัวดำเนินการ "${node.operator}"`);
        }
        compileExpr(node.left, scope);
        compileExpr(node.right, scope);
        emit(binOp);
        return;
      }

      case 'Assign': {
        const slot = resolveVar(scope, node.name, node.line, true);
        if (node.operator === '=') {
          compileExpr(node.value, scope);
          emit(OP.STORE, slot);
          return;
        }
        emit(OP.LOAD, slot);
        compileExpr(node.value, scope);
        emit(node.operator === '+=' ? OP.ADD : OP.SUB);
        emit(OP.STORE, slot);
        return;
      }

      case 'Update': {
        const slot = resolveVar(scope, node.name, node.line, true);
        emit(OP.LOAD, slot);
        emit(OP.PUSH_NUM, 0, 1);
        emit(node.operator === '++' ? OP.ADD : OP.SUB);
        emit(OP.STORE, slot);
        return;
      }

      case 'Call': {
        if (node.callee === 'wait') {
          compileExpr(node.args[0], scope);
          emit(OP.WAIT);
          return;
        }
        if (node.callee === 'log' || node.callee === 'print') {
          for (const arg of node.args) {
            compileExpr(arg, scope);
          }
          emit(OP.LOG, node.args.length);
          return;
        }
        throw new BytecodeCompileError(`บรรทัดที่ ${node.line}: ไม่รู้จักฟังก์ชัน "${node.callee}"`);
      }

      case 'MemberCall': {
        if (node.object === 'movement') {
          if (node.method === 'stop') {
            emit(OP.MOVE, ACTION_CODE.stop, 0);
            return;
          }
          const actionCode = ACTION_CODE[node.method];
          if (actionCode === undefined) {
            throw new BytecodeCompileError(`บรรทัดที่ ${node.line}: ไม่รู้จักคำสั่ง movement.${node.method}`);
          }
          compileExpr(node.args[0], scope);
          emit(OP.MOVE, actionCode, 1);
          return;
        }

        if (node.object === 'sensor') {
          usesSensor = true;
          if (node.method === 'get') {
            compileExpr(node.args[0], scope);
            emit(OP.SENSOR_GET);
            return;
          }
          if (node.method === 'put') {
            compileExpr(node.args[0], scope);
            if (node.args.length >= 2) {
              compileExpr(node.args[1], scope);
              emit(OP.SENSOR_PUT, 2);
            } else {
              emit(OP.SENSOR_PUT, 1);
            }
            return;
          }
          if (node.method === 'distance') {
            emit(OP.PUSH_STR, internString('distance'));
            emit(OP.SENSOR_GET);
            return;
          }
          if (node.method === 'analog') {
            emit(OP.PUSH_STR, internString('a0'));
            emit(OP.SENSOR_GET);
            return;
          }
          if (node.method === 'digital') {
            if (node.args.length >= 1) {
              compileExpr(node.args[0], scope);
            } else {
              emit(OP.PUSH_STR, internString('d0'));
            }
            emit(OP.SENSOR_GET);
            return;
          }
          if (node.method === 'read') {
            if (node.args.length >= 1) {
              compileExpr(node.args[0], scope);
            } else {
              emit(OP.PUSH_STR, internString('distance'));
            }
            emit(OP.SENSOR_GET);
            return;
          }
          throw new BytecodeCompileError(`บรรทัดที่ ${node.line}: ไม่รู้จักคำสั่ง sensor.${node.method}`);
        }

        if (node.object === 'keyboard') {
          usesKeyboard = true;
          if (node.method === 'ispressed') {
            if (node.args.length >= 1) {
              compileExpr(node.args[0], scope);
            } else {
              emit(OP.PUSH_STR, internString(''));
            }
            emit(OP.KEY_PRESSED);
            return;
          }
          if (node.method === 'last') {
            emit(OP.KEY_LAST);
            return;
          }
          if (node.method === 'wait') {
            if (node.args.length >= 1) {
              compileExpr(node.args[0], scope);
              emit(OP.KEY_WAIT, 1);
            } else {
              emit(OP.KEY_WAIT, 0);
            }
            return;
          }
          throw new BytecodeCompileError(`บรรทัดที่ ${node.line}: ไม่รู้จักคำสั่ง keyboard.${node.method}`);
        }

        throw new BytecodeCompileError(`บรรทัดที่ ${node.line}: ไม่รู้จักคำสั่ง ${node.object}.${node.method}`);
      }

      default:
        emit(OP.PUSH_NULL);
    }
  }

  function compileStmt(stmt, scope) {
    switch (stmt.type) {
      case 'VarDecl': {
        const slot = defineVar(scope, stmt.name, stmt.kind === 'const', stmt.line);
        compileExpr(stmt.init, scope);
        emit(OP.STORE, slot);
        emit(OP.POP);
        return;
      }

      case 'ExprStmt':
        compileExpr(stmt.expression, scope);
        emit(OP.POP);
        return;

      case 'Block': {
        const savedSlot = nextSlot;
        const child = new CompileScope(scope);
        for (const s of stmt.body) {
          compileStmt(s, child);
        }
        nextSlot = savedSlot;
        return;
      }

      case 'If': {
        compileExpr(stmt.test, scope);
        const jmpElse = emit(OP.JMP_FALSE, -1);
        compileStmt(stmt.consequent, scope);
        if (stmt.alternate) {
          const jmpEnd = emit(OP.JMP, -1);
          patchJump(jmpElse, ops.length);
          compileStmt(stmt.alternate, scope);
          patchJump(jmpEnd, ops.length);
        } else {
          patchJump(jmpElse, ops.length);
        }
        return;
      }

      case 'Repeat': {
        const savedSlot = nextSlot;
        const counterSlot = allocSlot();
        compileExpr(stmt.count, scope);
        emit(OP.STORE, counterSlot);
        emit(OP.POP);

        const loopCtx = { breakJumps: [], continueJumps: [] };
        loopStack.push(loopCtx);

        const testPc = ops.length;
        emit(OP.LOAD, counterSlot);
        emit(OP.PUSH_NUM, 0, 1);
        emit(OP.GTE);
        const jmpEnd = emit(OP.JMP_FALSE, -1);

        compileStmt(stmt.body, scope);

        const continuePc = ops.length;
        emit(OP.LOAD, counterSlot);
        emit(OP.PUSH_NUM, 0, 1);
        emit(OP.SUB);
        emit(OP.STORE, counterSlot);
        emit(OP.POP);
        emit(OP.JMP, testPc);

        const endPc = ops.length;
        patchJump(jmpEnd, endPc);
        loopCtx.breakJumps.forEach((idx) => patchJump(idx, endPc));
        loopCtx.continueJumps.forEach((idx) => patchJump(idx, continuePc));
        loopStack.pop();
        nextSlot = savedSlot;
        return;
      }

      case 'While': {
        const loopCtx = { breakJumps: [], continueJumps: [] };
        loopStack.push(loopCtx);

        const testPc = ops.length;
        compileExpr(stmt.test, scope);
        const jmpEnd = emit(OP.JMP_FALSE, -1);

        compileStmt(stmt.body, scope);
        emit(OP.JMP, testPc);

        const endPc = ops.length;
        patchJump(jmpEnd, endPc);
        loopCtx.breakJumps.forEach((idx) => patchJump(idx, endPc));
        loopCtx.continueJumps.forEach((idx) => patchJump(idx, testPc));
        loopStack.pop();
        return;
      }

      case 'For': {
        const savedSlot = nextSlot;
        const loopScope = new CompileScope(scope);
        if (stmt.init) {
          compileStmt(stmt.init, loopScope);
        }

        const loopCtx = { breakJumps: [], continueJumps: [] };
        loopStack.push(loopCtx);

        const testPc = ops.length;
        let jmpEnd = -1;
        if (stmt.test) {
          compileExpr(stmt.test, loopScope);
          jmpEnd = emit(OP.JMP_FALSE, -1);
        }

        compileStmt(stmt.body, loopScope);

        const updatePc = ops.length;
        if (stmt.update) {
          compileExpr(stmt.update, loopScope);
          emit(OP.POP);
        }
        emit(OP.JMP, testPc);

        const endPc = ops.length;
        if (jmpEnd >= 0) {
          patchJump(jmpEnd, endPc);
        }
        loopCtx.breakJumps.forEach((idx) => patchJump(idx, endPc));
        loopCtx.continueJumps.forEach((idx) => patchJump(idx, updatePc));
        loopStack.pop();
        nextSlot = savedSlot;
        return;
      }

      case 'Break': {
        if (loopStack.length === 0) {
          throw new BytecodeCompileError('คำสั่ง break/continue ใช้ได้เฉพาะภายในลูปเท่านั้น');
        }
        const jmp = emit(OP.JMP, -1);
        loopStack[loopStack.length - 1].breakJumps.push(jmp);
        return;
      }

      case 'Continue': {
        if (loopStack.length === 0) {
          throw new BytecodeCompileError('คำสั่ง break/continue ใช้ได้เฉพาะภายในลูปเท่านั้น');
        }
        const jmp = emit(OP.JMP, -1);
        loopStack[loopStack.length - 1].continueJumps.push(jmp);
        return;
      }

      default:
        break;
    }
  }

  try {
    const rootScope = new CompileScope();
    for (const stmt of ast.body) {
      compileStmt(stmt, rootScope);
    }
    emit(OP.HALT);

    return {
      bytecode: {
        cmd: 'UPLOAD_BYTECODE',
        vars: maxVars,
        strings,
        ops,
      },
      usesKeyboard,
      usesSensor,
    };
  } catch (err) {
    if (err instanceof BytecodeCompileError) {
      return { error: err.message };
    }
    throw err;
  }
}
