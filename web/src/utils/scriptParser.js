import { DEFAULT_CALIBRATION } from '../constants/robot.js';
import { parseTokensToAst } from './scriptAstParser.js';
import { compileAstToSteps } from './scriptRuntime.js';
import { tokenizeRobotScript } from './scriptTokenizer.js';

/**
 * Tokenize, parse to AST, and compile deterministic scripts into Flash steps
 * or mark dynamic scripts (sensor/keyboard/unbounded loops) for live execution.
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

  if (ast.usesSensorOrKeyboard) {
    return {
      ast,
      steps: [],
      totalMs: 0,
      isLive: true,
      liveReason: 'ใช้คำสั่ง sensor / keyboard (รันแบบ Real-time)',
    };
  }

  const compiled = compileAstToSteps(ast, calibration);
  if (compiled.error) {
    return { error: compiled.error };
  }

  return {
    ast,
    steps: compiled.steps,
    totalMs: compiled.totalMs,
    isLive: compiled.isLive,
    liveReason: compiled.liveReason,
  };
}
