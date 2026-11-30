import { useCallback, useEffect, useRef, useState } from 'react';
import { showError } from '../utils/alerts';

const PROTOCOL_KEYS = new Set([
  'status',
  'action',
  'pins',
  'config',
  'scriptLoaded',
  'totalSteps',
  'step',
  'pc',
  'total',
  'ms',
  'msg',
]);

function normalizeSensorValue(raw) {
  if (typeof raw === 'number' || typeof raw === 'boolean') return raw;
  const str = String(raw ?? '').trim();
  if (str !== '' && !Number.isNaN(Number(str))) {
    return Number(str);
  }
  return str;
}

/**
 * Manage WebSocket connection lifecycle, ESP8266 protocol messages, and {"key":"value"} sensor data.
 */
export function useRobotConnection({
  addLog,
  onRobotState,
  onScriptUploaded,
  onScriptStep,
  onVmAction,
  onScriptDone,
  onScriptDeleted,
  onConfigLoaded,
  onBoardError,
  onDisconnectReset,
}) {
  const [isConnected, setIsConnected] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const socketRef = useRef(null);
  const sensorStoreRef = useRef(Object.create(null));
  const keyWaitersRef = useRef(new Map());

  const callbacksRef = useRef({
    addLog,
    onRobotState,
    onScriptUploaded,
    onScriptStep,
    onVmAction,
    onScriptDone,
    onScriptDeleted,
    onConfigLoaded,
    onBoardError,
    onDisconnectReset,
  });
  callbacksRef.current = {
    addLog,
    onRobotState,
    onScriptUploaded,
    onScriptStep,
    onVmAction,
    onScriptDone,
    onScriptDeleted,
    onConfigLoaded,
    onBoardError,
    onDisconnectReset,
  };

  const disconnect = useCallback(() => {
    if (socketRef.current) {
      socketRef.current.close();
      socketRef.current = null;
    }
  }, []);

  const connect = useCallback((ip, port) => {
    const cleanIp = ip.trim();
    const cleanPort = port.trim() || '81';
    const url = `ws://${cleanIp}:${cleanPort}/`;

    callbacksRef.current.addLog(`เชื่อมต่อ ${url}...`, 'info');
    setIsConnecting(true);

    try {
      const ws = new WebSocket(url);
      socketRef.current = ws;

      ws.onopen = () => {
        setIsConnected(true);
        setIsConnecting(false);
        callbacksRef.current.addLog('เชื่อมต่อสำเร็จ', 'rx');
      };

      ws.onclose = () => {
        setIsConnected(false);
        setIsConnecting(false);
        socketRef.current = null;
        callbacksRef.current.addLog('การเชื่อมต่อปิด', 'err');
        callbacksRef.current.onDisconnectReset();
      };

      ws.onerror = () => {
        setIsConnecting(false);
        callbacksRef.current.addLog('WebSocket error: ตรวจสอบ WiFi Robot_ESP8266', 'err');
      };

      ws.onmessage = (event) => {
        const rawText = String(event.data ?? '');
        try {
          const data = JSON.parse(rawText);

          if (data.status === 'VM_LOG') {
            callbacksRef.current.addLog(`[บอร์ด] ${data.msg ?? ''}`, 'info');
            return;
          }

          callbacksRef.current.addLog(`RX: ${rawText}`, 'rx');

          // Store any {"key":"value"} pairs sent from the board
          if (data && typeof data === 'object' && !Array.isArray(data)) {
            for (const [k, v] of Object.entries(data)) {
              if (PROTOCOL_KEYS.has(k)) continue;
              const normalized = normalizeSensorValue(v);
              sensorStoreRef.current[k] = normalized;
              const waiters = keyWaitersRef.current.get(k);
              if (waiters && waiters.length > 0) {
                keyWaitersRef.current.delete(k);
                waiters.forEach((resolve) => resolve(normalized));
              }
            }
          }

          if (data.status === 'SCRIPT_UPLOADED') {
            callbacksRef.current.onScriptUploaded?.(data);
            callbacksRef.current.addLog(
              `[OK] Upload สำเร็จ (${data.totalSteps} คำสั่ง Bytecode) ถูกบันทึกลง Flash ถาวรแล้ว!`,
              'rx'
            );
          } else if (data.status === 'SCRIPT_STEP') {
            callbacksRef.current.onScriptStep?.(data);
          } else if (data.status === 'VM_ACTION') {
            callbacksRef.current.onVmAction?.(data);
          } else if (data.status === 'SCRIPT_DONE') {
            callbacksRef.current.onScriptDone?.();
            callbacksRef.current.addLog('[DONE] รันโปรแกรมบนบอร์ดเสร็จสมบูรณ์!', 'rx');
          } else if (data.status === 'SCRIPT_DELETED') {
            callbacksRef.current.onScriptDeleted?.();
            callbacksRef.current.addLog('[DEL] ลบไฟล์ script.json ออกจาก Flash ของบอร์ดแล้ว', 'rx');
          } else if (data.status === 'CONFIG_SAVED') {
            if (data.config) {
              callbacksRef.current.onConfigLoaded?.(data.config);
            }
            callbacksRef.current.addLog('[SAVE] บันทึก config.json ลง Flash ของบอร์ดแล้ว!', 'rx');
          } else if (data.status === 'ERROR') {
            const msg = data.msg || 'เกิดข้อผิดพลาด';
            callbacksRef.current.onBoardError?.(msg);
            callbacksRef.current.addLog(`[ERROR] ${msg}`, 'err');
            showError('เกิดข้อผิดพลาดจากบอร์ด', msg);
          } else if (data.status === 'OK') {
            if (data.scriptLoaded !== undefined && data.scriptLoaded > 0) {
              callbacksRef.current.addLog(
                `[FLASH] บอร์ดมีโปรแกรม Bytecode เดิมอยู่ ${data.scriptLoaded} คำสั่ง (โหลดจาก Flash) พร้อมกด Run ได้ทันที`,
                'rx'
              );
            }
            if (data.config) {
              callbacksRef.current.onConfigLoaded?.(data.config);
              callbacksRef.current.addLog(
                `[CONFIG] โหลด config.json จากบอร์ด (1m: ${data.config.meter}ms, 1cm: ${data.config.cm}ms, 90°: ${data.config.turn}ms)`,
                'rx'
              );
            }
          }

          if (data.action || data.pins) {
            callbacksRef.current.onRobotState({ action: data.action, pins: data.pins });
          }
        } catch {
          callbacksRef.current.addLog(`RX: ${rawText}`, 'rx');
        }
      };
    } catch (err) {
      setIsConnecting(false);
      callbacksRef.current.addLog(`Error: ${err.message}`, 'err');
    }
  }, []);

  const toggleConnection = useCallback((ip, port) => {
    if (isConnected) {
      disconnect();
    } else {
      connect(ip, port);
    }
  }, [isConnected, connect, disconnect]);

  const sendJson = useCallback((payload) => {
    const ws = socketRef.current;
    if (ws && ws.readyState === WebSocket.OPEN) {
      const serialized = JSON.stringify(payload);
      ws.send(serialized);
      if (payload?.cmd !== 'KEY_DOWN' && payload?.cmd !== 'KEY_UP') {
        callbacksRef.current.addLog(`TX: ${serialized}`, 'tx');
      }
      return true;
    }
    return false;
  }, []);

  const getSensorValue = useCallback((key) => {
    const ws = socketRef.current;
    if (!ws || ws.readyState !== WebSocket.OPEN) {
      return Promise.resolve(sensorStoreRef.current[key] ?? 0);
    }

    return new Promise((resolve) => {
      const timer = setTimeout(() => {
        const list = keyWaitersRef.current.get(key) || [];
        keyWaitersRef.current.set(key, list.filter((fn) => fn !== done));
        resolve(sensorStoreRef.current[key] ?? 0);
      }, 400);

      const done = (val) => {
        clearTimeout(timer);
        resolve(val);
      };

      const existing = keyWaitersRef.current.get(key) || [];
      existing.push(done);
      keyWaitersRef.current.set(key, existing);

      const payload = JSON.stringify({ get: key });
      ws.send(payload);
      callbacksRef.current.addLog(`TX: ${payload}`, 'tx');
    });
  }, []);

  const putSensorValue = useCallback((key, value) => {
    const normalized = normalizeSensorValue(value);
    sensorStoreRef.current[key] = normalized;
    const payload = { [key]: String(value) };
    sendJson(payload);
    return Promise.resolve(normalized);
  }, [sendJson]);

  useEffect(() => disconnect, [disconnect]);

  return {
    isConnected,
    isConnecting,
    toggleConnection,
    sendJson,
    getSensorValue,
    putSensorValue,
  };
}
