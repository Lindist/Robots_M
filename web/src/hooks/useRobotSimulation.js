import { useCallback, useEffect, useRef, useState } from 'react';
import { executeAstLive } from '../utils/scriptRuntime';

/**
 * Run either timed static step simulations or async AST programs (with variables/sensors/keyboard).
 */
export function useRobotSimulation({ onStepAction, onProgress, onLog }) {
  const [simRunning, setSimRunning] = useState(false);
  const [liveSnapshot, setLiveSnapshot] = useState({ variables: {}, statusText: '' });
  const timerRef = useRef(null);
  const abortRef = useRef(null);
  const simRunningRef = useRef(false);

  const stopSimulation = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    if (abortRef.current) {
      abortRef.current.abort();
      abortRef.current = null;
    }
    simRunningRef.current = false;
    setSimRunning(false);
  }, []);

  const startSimulation = useCallback((steps) => {
    stopSimulation();
    if (!steps || steps.length === 0) return;

    simRunningRef.current = true;
    setSimRunning(true);
    setLiveSnapshot({ variables: {}, statusText: '' });

    let idx = 0;
    const runNext = () => {
      if (!simRunningRef.current || idx >= steps.length) {
        onStepAction('STOP');
        onProgress({
          visible: true,
          text: `เสร็จสิ้น (${steps.length}/${steps.length})`,
          percent: 100,
        });
        simRunningRef.current = false;
        setSimRunning(false);
        timerRef.current = null;
        return;
      }

      const step = steps[idx];
      const percent = Math.round(((idx + 1) / steps.length) * 100);
      onProgress({
        visible: true,
        text: `Step ${idx + 1}/${steps.length}: ${step.a} (${step.ms}ms)`,
        percent,
      });
      onStepAction(step.a);
      idx += 1;
      timerRef.current = setTimeout(runNext, step.ms);
    };

    runNext();
  }, [onProgress, onStepAction, stopSimulation]);

  const startAstProgram = useCallback(async (ast, { calibration, onAction, sensor, keyboard }) => {
    stopSimulation();
    const controller = new AbortController();
    abortRef.current = controller;
    simRunningRef.current = true;
    setSimRunning(true);
    setLiveSnapshot({ variables: {}, statusText: 'กำลังเริ่มโปรแกรม...' });
    onProgress({ visible: true, text: 'กำลังรันโปรแกรม (Live AST)...', percent: 50 });

    const res = await executeAstLive(ast, {
      calibration,
      signal: controller.signal,
      onAction,
      sensor,
      keyboard,
      onLog,
      onSnapshot: (snap) => {
        setLiveSnapshot(snap);
        if (snap.statusText) {
          onProgress({ visible: true, text: snap.statusText, percent: 100 });
        }
      },
    });

    if (abortRef.current === controller) {
      abortRef.current = null;
      simRunningRef.current = false;
      setSimRunning(false);
      if (res.error) {
        onLog?.(`[ERROR] Runtime Error: ${res.error}`, 'err');
        onProgress({ visible: true, text: `Error: ${res.error}`, percent: 100 });
      } else if (!res.aborted) {
        onLog?.('[DONE] โปรแกรมทำงานเสร็จสมบูรณ์', 'rx');
        onProgress({ visible: true, text: 'เสร็จสิ้นการทำงาน', percent: 100 });
      }
    }
  }, [onLog, onProgress, stopSimulation]);

  useEffect(() => stopSimulation, [stopSimulation]);

  return {
    simRunning,
    simRunningRef,
    liveSnapshot,
    startSimulation,
    startAstProgram,
    stopSimulation,
  };
}
