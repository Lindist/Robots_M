import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Run timed step-by-step local SVG simulations without touching hardware.
 */
export function useRobotSimulation({ onStepAction, onProgress }) {
  const [simRunning, setSimRunning] = useState(false);
  const timerRef = useRef(null);
  const simRunningRef = useRef(false);

  const stopSimulation = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    simRunningRef.current = false;
    setSimRunning(false);
  }, []);

  const startSimulation = useCallback((steps) => {
    stopSimulation();
    if (!steps || steps.length === 0) return;

    simRunningRef.current = true;
    setSimRunning(true);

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

  useEffect(() => stopSimulation, [stopSimulation]);

  return { simRunning, simRunningRef, startSimulation, stopSimulation };
}
