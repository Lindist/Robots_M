const KEYWORDS = new Set([
  'let',
  'var',
  'const',
  'if',
  'else',
  'while',
  'for',
  'repeat',
  'break',
  'continue',
  'true',
  'false',
]);

const TWO_CHAR_OPS = new Set(['==', '!=', '<=', '>=', '&&', '||', '++', '--', '+=', '-=']);
const SINGLE_CHAR_OPS = new Set(['+', '-', '*', '/', '%', '=', '<', '>', '!']);
const PUNCTUATION = new Set(['(', ')', '{', '}', ';', ',', '.']);
const UNIT_SUFFIXES = new Set(['m', 'cm', 's', 'ms', 'deg']);

function isDigit(ch) {
  return ch >= '0' && ch <= '9';
}

function isIdentStart(ch) {
  return (ch >= 'a' && ch <= 'z') || (ch >= 'A' && ch <= 'Z') || ch === '_';
}

function isIdentPart(ch) {
  return isIdentStart(ch) || isDigit(ch);
}

/**
 * Tokenize robot script source code into typed tokens with line numbers.
 */
export function tokenizeRobotScript(source) {
  const src = String(source ?? '');
  const tokens = [];
  let i = 0;
  let line = 1;

  while (i < src.length) {
    const ch = src[i];

    if (ch === '\n') {
      line += 1;
      i += 1;
      continue;
    }

    if (ch === ' ' || ch === '\t' || ch === '\r') {
      i += 1;
      continue;
    }

    // Single-line comment
    if (ch === '/' && src[i + 1] === '/') {
      while (i < src.length && src[i] !== '\n') i += 1;
      continue;
    }

    // Block comment
    if (ch === '/' && src[i + 1] === '*') {
      i += 2;
      while (i < src.length && !(src[i] === '*' && src[i + 1] === '/')) {
        if (src[i] === '\n') line += 1;
        i += 1;
      }
      if (i >= src.length) {
        return { error: `บรรทัดที่ ${line}: คอมเมนต์ /* ... */ ไม่ได้ปิด` };
      }
      i += 2;
      continue;
    }

    // String literal
    if (ch === '"' || ch === "'") {
      const quote = ch;
      const startLine = line;
      i += 1;
      let str = '';
      while (i < src.length && src[i] !== quote) {
        if (src[i] === '\n') {
          return { error: `บรรทัดที่ ${startLine}: ข้อความยังไม่ได้ปิดเครื่องหมายคำพูด` };
        }
        if (src[i] === '\\' && i + 1 < src.length) {
          i += 1;
        }
        str += src[i];
        i += 1;
      }
      if (i >= src.length) {
        return { error: `บรรทัดที่ ${startLine}: ข้อความยังไม่ได้ปิดเครื่องหมายคำพูด` };
      }
      i += 1;
      tokens.push({ type: 'STRING', value: str, line: startLine });
      continue;
    }

    // Number or unit-suffixed number (e.g. 2m, 50cm, 1.5s, 500ms, 90deg)
    if (isDigit(ch)) {
      const start = i;
      while (i < src.length && isDigit(src[i])) i += 1;
      if (src[i] === '.' && isDigit(src[i + 1])) {
        i += 1;
        while (i < src.length && isDigit(src[i])) i += 1;
      }
      const numVal = parseFloat(src.slice(start, i));

      let unit = '';
      if (i < src.length && isIdentStart(src[i])) {
        const unitStart = i;
        while (i < src.length && isIdentStart(src[i])) i += 1;
        unit = src.slice(unitStart, i).toLowerCase();
        if (!UNIT_SUFFIXES.has(unit)) {
          return { error: `บรรทัดที่ ${line}: ไม่รู้จักหน่วย "${unit}"` };
        }
      }

      tokens.push({ type: 'NUMBER', value: numVal, unit, line });
      continue;
    }

    // Identifier or keyword
    if (isIdentStart(ch)) {
      const start = i;
      while (i < src.length && isIdentPart(src[i])) i += 1;
      const word = src.slice(start, i);
      if (KEYWORDS.has(word)) {
        tokens.push({ type: 'KEYWORD', value: word, line });
      } else {
        tokens.push({ type: 'IDENT', value: word, line });
      }
      continue;
    }

    // Two-character operators
    const two = src.slice(i, i + 2);
    if (TWO_CHAR_OPS.has(two)) {
      tokens.push({ type: 'OP', value: two, line });
      i += 2;
      continue;
    }

    // Single-character operators
    if (SINGLE_CHAR_OPS.has(ch)) {
      tokens.push({ type: 'OP', value: ch, line });
      i += 1;
      continue;
    }

    // Punctuation
    if (PUNCTUATION.has(ch)) {
      tokens.push({ type: 'PUNC', value: ch, line });
      i += 1;
      continue;
    }

    return { error: `บรรทัดที่ ${line}: พบอักขระที่ไม่รองรับ "${ch}"` };
  }

  tokens.push({ type: 'EOF', value: '', line });
  return { tokens };
}
