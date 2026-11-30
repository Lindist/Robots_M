const MOVEMENT_ARG_ACTIONS = new Set(['forward', 'backward', 'left', 'right']);

class ParseError extends Error {
  constructor(message) {
    super(message);
  }
}

/**
 * Recursive-descent parser producing an AST for the robot programming language.
 */
export function parseTokensToAst(tokens) {
  let pos = 0;
  let usesSensorOrKeyboard = false;
  let commandCount = 0;

  const peek = (offset = 0) => tokens[pos + offset] || tokens[tokens.length - 1];
  const advance = () => tokens[pos++];
  const check = (type, value) => {
    const tok = peek();
    if (tok.type !== type) return false;
    return value === undefined || tok.value === value;
  };
  const match = (type, value) => {
    if (!check(type, value)) return false;
    advance();
    return true;
  };
  const expect = (type, value, msg) => {
    const tok = peek();
    if (!check(type, value)) {
      throw new ParseError(`บรรทัดที่ ${tok.line}: ${msg}`);
    }
    return advance();
  };
  const consumeOptionalSemi = () => {
    while (match('PUNC', ';')) {
      // consume one or more semicolons
    }
  };

  function parseProgram() {
    const body = [];
    while (!check('EOF')) {
      body.push(parseStatement());
    }
    if (commandCount === 0 && body.length === 0) {
      throw new ParseError('ไม่มีคำสั่งในโค้ด');
    }
    return { type: 'Program', body, usesSensorOrKeyboard, commandCount };
  }

  function parseBlockOrSingle() {
    if (match('PUNC', '{')) {
      const body = [];
      while (!check('EOF') && !check('PUNC', '}')) {
        body.push(parseStatement());
      }
      expect('PUNC', '}', 'ต้องปิดบล็อกด้วย "}"');
      return { type: 'Block', body };
    }
    return { type: 'Block', body: [parseStatement()] };
  }

  function parseStatement() {
    if (check('KEYWORD', 'let') || check('KEYWORD', 'var') || check('KEYWORD', 'const')) {
      return parseVarDecl(true);
    }
    if (match('KEYWORD', 'if')) return parseIf();
    if (match('KEYWORD', 'while')) return parseWhile();
    if (match('KEYWORD', 'repeat')) return parseRepeat();
    if (match('KEYWORD', 'for')) return parseFor();
    if (match('KEYWORD', 'break')) {
      consumeOptionalSemi();
      return { type: 'Break' };
    }
    if (match('KEYWORD', 'continue')) {
      consumeOptionalSemi();
      return { type: 'Continue' };
    }
    if (check('PUNC', '{')) {
      return parseBlockOrSingle();
    }

    const expr = parseStatementExpr();
    consumeOptionalSemi();
    return { type: 'ExprStmt', expression: expr };
  }

  function parseVarDecl(eatSemi) {
    const kw = advance();
    const nameTok = expect('IDENT', undefined, `ต้องระบุชื่อตัวแปรหลัง "${kw.value}"`);
    expect('OP', '=', `ต้องกำหนดค่าเริ่มต้นให้ตัวแปร "${nameTok.value}" ด้วย "="`);
    const init = parseExpr();
    if (eatSemi) consumeOptionalSemi();
    return {
      type: 'VarDecl',
      kind: kw.value,
      name: nameTok.value,
      init,
      line: kw.line,
    };
  }

  function parseIf() {
    const line = tokens[pos - 1].line;
    expect('PUNC', '(', 'ต้องใส่ "(" หลัง if');
    const test = parseExpr();
    expect('PUNC', ')', 'ต้องปิด ")" หลังเงื่อนไข if');
    const consequent = parseBlockOrSingle();
    let alternate = null;
    if (match('KEYWORD', 'else')) {
      alternate = match('KEYWORD', 'if') ? parseIf() : parseBlockOrSingle();
    }
    return { type: 'If', test, consequent, alternate, line };
  }

  function parseWhile() {
    const line = tokens[pos - 1].line;
    expect('PUNC', '(', 'ต้องใส่ "(" หลัง while');
    const test = parseExpr();
    expect('PUNC', ')', 'ต้องปิด ")" หลังเงื่อนไข while');
    const body = parseBlockOrSingle();
    return { type: 'While', test, body, line };
  }

  function parseRepeat() {
    const line = tokens[pos - 1].line;
    expect('PUNC', '(', 'ต้องใส่ "(" หลัง repeat');
    const count = parseExpr();
    expect('PUNC', ')', 'ต้องปิด ")" หลังจำนวนรอบ repeat');
    const body = parseBlockOrSingle();
    return { type: 'Repeat', count, body, line };
  }

  function parseFor() {
    const line = tokens[pos - 1].line;
    expect('PUNC', '(', 'ต้องใส่ "(" หลัง for');

    let init = null;
    if (!check('PUNC', ';')) {
      if (check('KEYWORD', 'let') || check('KEYWORD', 'var')) {
        init = parseVarDecl(false);
      } else {
        init = { type: 'ExprStmt', expression: parseStatementExpr() };
      }
    }
    expect('PUNC', ';', 'ต้องมี ";" หลังส่วนเริ่มต้นของ for');

    let test = null;
    if (!check('PUNC', ';')) {
      test = parseExpr();
    }
    expect('PUNC', ';', 'ต้องมี ";" หลังเงื่อนไขของ for');

    let update = null;
    if (!check('PUNC', ')')) {
      update = parseStatementExpr();
    }
    expect('PUNC', ')', 'ต้องปิด ")" หลังคำสั่ง for');

    const body = parseBlockOrSingle();
    return { type: 'For', init, test, update, body, line };
  }

  function parseStatementExpr() {
    if (check('IDENT')) {
      const next = peek(1);
      if (next.type === 'OP' && (next.value === '=' || next.value === '+=' || next.value === '-=')) {
        const nameTok = advance();
        const opTok = advance();
        const value = parseExpr();
        return {
          type: 'Assign',
          name: nameTok.value,
          operator: opTok.value,
          value,
          line: nameTok.line,
        };
      }
      if (next.type === 'OP' && (next.value === '++' || next.value === '--')) {
        const nameTok = advance();
        const opTok = advance();
        return {
          type: 'Update',
          name: nameTok.value,
          operator: opTok.value,
          line: nameTok.line,
        };
      }
    }
    return parseExpr();
  }

  const parseExpr = () => parseOr();

  function parseBinary(nextFn, operators) {
    let left = nextFn();
    while (peek().type === 'OP' && operators.includes(peek().value)) {
      const op = advance();
      const right = nextFn();
      left = { type: 'Binary', operator: op.value, left, right, line: op.line };
    }
    return left;
  }

  const parseOr = () => parseBinary(parseAnd, ['||']);
  const parseAnd = () => parseBinary(parseEquality, ['&&']);
  const parseEquality = () => parseBinary(parseCompare, ['==', '!=']);
  const parseCompare = () => parseBinary(parseTerm, ['<', '<=', '>', '>=']);
  const parseTerm = () => parseBinary(parseFactor, ['+', '-']);
  const parseFactor = () => parseBinary(parseUnary, ['*', '/', '%']);

  function parseUnary() {
    if (check('OP', '!') || check('OP', '-')) {
      const op = advance();
      return { type: 'Unary', operator: op.value, argument: parseUnary(), line: op.line };
    }
    return parsePostfix();
  }

  function parseArgList() {
    const args = [];
    if (!check('PUNC', ')')) {
      do {
        args.push(parseExpr());
      } while (match('PUNC', ','));
    }
    expect('PUNC', ')', 'ต้องปิดวงเล็บ ")"');
    return args;
  }

  function validateMemberCall(objName, methodName, args, line) {
    const obj = objName.toLowerCase();
    const method = methodName.toLowerCase();

    if (obj === 'movement') {
      if (method === 'wait') {
        throw new ParseError(`บรรทัดที่ ${line}: กรุณาใช้ wait(...) แทน movement.wait(...)`);
      }
      if (method === 'stop') {
        commandCount += 1;
        return;
      }
      if (!MOVEMENT_ARG_ACTIONS.has(method)) {
        throw new ParseError(`บรรทัดที่ ${line}: ไม่รู้จักคำสั่ง movement.${methodName}`);
      }
      if (args.length !== 1) {
        throw new ParseError(`บรรทัดที่ ${line}: movement.${method}() ต้องระบุค่าพารามิเตอร์ 1 ค่า`);
      }
      commandCount += 1;
      return;
    }

    if (obj === 'sensor') {
      if (method === 'get' && args.length !== 1) {
        throw new ParseError(`บรรทัดที่ ${line}: sensor.get() ต้องระบุชื่อ key 1 ค่า เช่น sensor.get("distance")`);
      }
      if (method === 'put' && (args.length < 1 || args.length > 2)) {
        throw new ParseError(`บรรทัดที่ ${line}: sensor.put() ต้องระบุ ("key") หรือ ("key", value)`);
      }
      if (!['get', 'put', 'distance', 'analog', 'digital', 'read'].includes(method)) {
        throw new ParseError(`บรรทัดที่ ${line}: ไม่รู้จักคำสั่ง sensor.${methodName} (ใช้ sensor.get / sensor.put)`);
      }
      usesSensorOrKeyboard = true;
      commandCount += 1;
      return;
    }

    if (obj === 'keyboard') {
      usesSensorOrKeyboard = true;
      commandCount += 1;
      return;
    }

    throw new ParseError(`บรรทัดที่ ${line}: ไม่รู้จักออบเจกต์ "${objName}"`);
  }

  function parsePostfix() {
    let expr = parsePrimary();

    while (true) {
      if (match('PUNC', '.')) {
        const prop = expect('IDENT', undefined, 'ต้องระบุชื่อคำสั่งหลัง "."');
        expect('PUNC', '(', `ต้องเรียกใช้ ${expr.name || ''}.${prop.value}() ด้วยวงเล็บ`);
        const args = parseArgList();
        if (expr.type !== 'Identifier') {
          throw new ParseError(`บรรทัดที่ ${prop.line}: รูปแบบคำสั่งไม่ถูกต้อง`);
        }
        validateMemberCall(expr.name, prop.value, args, prop.line);
        expr = {
          type: 'MemberCall',
          object: expr.name.toLowerCase(),
          method: prop.value.toLowerCase(),
          args,
          line: prop.line,
        };
        continue;
      }

      if (match('PUNC', '(')) {
        if (expr.type !== 'Identifier') {
          throw new ParseError(`บรรทัดที่ ${expr.line}: ไม่สามารถเรียกใช้งานได้`);
        }
        const fnName = expr.name.toLowerCase();
        const args = parseArgList();
        if (fnName === 'wait' && args.length !== 1) {
          throw new ParseError(`บรรทัดที่ ${expr.line}: wait() ต้องระบุเวลา 1 ค่า เช่น wait(1s);`);
        }
        if (!['wait', 'log', 'print'].includes(fnName)) {
          throw new ParseError(`บรรทัดที่ ${expr.line}: ไม่รู้จักฟังก์ชัน "${expr.name}"`);
        }
        commandCount += 1;
        expr = { type: 'Call', callee: fnName, args, line: expr.line };
        continue;
      }

      break;
    }

    return expr;
  }

  function parsePrimary() {
    const tok = peek();
    if (match('NUMBER')) {
      return { type: 'NumberLiteral', value: tok.value, unit: tok.unit, line: tok.line };
    }
    if (match('STRING')) {
      return { type: 'StringLiteral', value: tok.value, line: tok.line };
    }
    if (match('KEYWORD', 'true')) {
      return { type: 'BooleanLiteral', value: true, line: tok.line };
    }
    if (match('KEYWORD', 'false')) {
      return { type: 'BooleanLiteral', value: false, line: tok.line };
    }
    if (match('IDENT')) {
      return { type: 'Identifier', name: tok.value, line: tok.line };
    }
    if (match('PUNC', '(')) {
      const inner = parseExpr();
      expect('PUNC', ')', 'ต้องปิดวงเล็บ ")"');
      return inner;
    }
    throw new ParseError(`บรรทัดที่ ${tok.line}: ไม่คาดคิด token "${tok.value || 'EOF'}"`);
  }

  try {
    return parseProgram();
  } catch (err) {
    if (err instanceof ParseError) {
      return { error: err.message };
    }
    throw err;
  }
}
