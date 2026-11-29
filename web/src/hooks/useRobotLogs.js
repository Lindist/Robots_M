import { useCallback, useRef, useState } from 'react';

const INITIAL_LOGS = [
  { id: 0, time: '', msg: '[IDE พร้อมทำงาน]', type: 'muted' },
];

/**
 * Manage packet and system logs with bounded history.
 */
export function useRobotLogs(maxEntries = 100) {
  const [logs, setLogs] = useState(INITIAL_LOGS);
  const nextIdRef = useRef(1);

  const addLog = useCallback((msg, type = 'info') => {
    const time = new Date().toLocaleTimeString();
    const id = nextIdRef.current++;
    setLogs((prev) => [...prev.slice(-(maxEntries - 1)), { id, time, msg, type }]);
  }, [maxEntries]);

  const clearLogs = useCallback(() => {
    setLogs([]);
  }, []);

  return { logs, addLog, clearLogs };
}
