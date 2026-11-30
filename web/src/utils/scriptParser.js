import { DEFAULT_CALIBRATION } from '../constants/robot.js';
import { parseTokensToAst } from './scriptAstParser.js';
import { compileAstToBytecode } from './scriptBytecodeCompiler.js';
import { compileAstToSteps } from './scriptRuntime.js';
import { tokenizeRobotScript } from './scriptTokenizer.js';

/**
 * Tokenize, parse to AST, and compile ALL syntax into ESP8266 Rule Engine bytecode
 * while also producing static simulation steps when deterministic.
 */
export function parseRobotCode(code, calibration = DEFAULT_CALIBRATION) {
  const tokenResult = tokenizeRobotScript(code);
  if (tokenResult.error) {
    return { error: tokenResult.error };
  }

  const ast = parseTokensToAst(tokenResult.tokens);
  if (ast.error) {
    return { error: ast.error };
  }

  if (ast.body.length === 0) {
    return { error: 'ไม่มีคำสั่งในโค้ด' };
  }

  const bytecodeResult = compileAstToBytecode(ast);
  if (bytecodeResult.error) {
    return { error: bytecodeResult.error };
  }

  if (ast.usesSensorOrKeyboard) {
    return {
      ast,
      bytecode: bytecodeResult.bytecode,
      usesKeyboard: bytecodeResult.usesKeyboard,
      usesSensor: bytecodeResult.usesSensor,
      steps: [],
      totalMs: 0,
      isLive: true,
      liveReason: 'ใช้คำสั่ง sensor / keyboard',
    };
  }

  const compiled = compileAstToSteps(ast, calibration);
  if (compiled.error) {
    return { error: compiled.error };
  }

  return {
    ast,
    bytecode: bytecodeResult.bytecode,
    usesKeyboard: bytecodeResult.usesKeyboard,
    usesSensor: bytecodeResult.usesSensor,
    steps: compiled.steps,
    totalMs: compiled.totalMs,
    isLive: compiled.isLive,
    liveReason: compiled.liveReason,
  };
}
