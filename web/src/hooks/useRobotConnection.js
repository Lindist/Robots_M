import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Manage WebSocket connection lifecycle and ESP8266 protocol messages.
 */
export function useRobotConnection({
  addLog,
  onRobotState,
  onScriptStep,
  onScriptDone,
  onScriptDeleted,
  onConfigLoaded,
  onDisconnectReset,
}) {
  const [isConnected, setIsConnected] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const socketRef = useRef(null);

  const callbacksRef = useRef({
    addLog,
    onRobotState,
    onScriptStep,
    onScriptDone,
    onScriptDeleted,
    onConfigLoaded,
    onDisconnectReset,
  });
  callbacksRef.current = {
    addLog,
    onRobotState,
    onScriptStep,
    onScriptDone,
    onScriptDeleted,
    onConfigLoaded,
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
        callbacksRef.current.addLog(`RX: ${event.data}`, 'rx');
        try {
          const data = JSON.parse(event.data);
          if (data.status === 'SCRIPT_UPLOADED') {
            callbacksRef.current.addLog(
              `✅ Upload สำเร็จ (${data.totalSteps} ขั้นตอน) ถูกบันทึกลง Flash ถาวรแล้ว!`,
              'rx'
            );
          } else if (data.status === 'SCRIPT_STEP') {
            callbacksRef.current.onScriptStep(data);
          } else if (data.status === 'SCRIPT_DONE') {
            callbacksRef.current.onScriptDone();
            callbacksRef.current.addLog('🎉 รันครบทุกขั้นตอนแล้ว!', 'rx');
          } else if (data.status === 'SCRIPT_DELETED') {
            callbacksRef.current.onScriptDeleted?.();
            callbacksRef.current.addLog('🗑️ ลบไฟล์ script.json ออกจาก Flash ของบอร์ดแล้ว', 'rx');
          } else if (data.status === 'CONFIG_SAVED') {
            if (data.config) {
              callbacksRef.current.onConfigLoaded?.(data.config);
            }
            callbacksRef.current.addLog('💾 บันทึก config.json ลง Flash ของบอร์ดแล้ว!', 'rx');
          } else if (data.status === 'ERROR') {
            const msg = data.msg || 'เกิดข้อผิดพลาด';
            callbacksRef.current.addLog(`❌ ${msg}`, 'err');
            window.alert(msg);
          } else {
            if (data.scriptLoaded !== undefined && data.scriptLoaded > 0) {
              callbacksRef.current.addLog(
                `📦 บอร์ดมีโปรแกรมเดิมอยู่ ${data.scriptLoaded} ขั้นตอน (โหลดจาก Flash) พร้อมกด Run ได้ทันที`,
                'rx'
              );
            }
            if (data.config) {
              callbacksRef.current.onConfigLoaded?.(data.config);
              callbacksRef.current.addLog(
                `⚙️ โหลด config.json จากบอร์ด (1m: ${data.config.meter}ms, 1cm: ${data.config.cm}ms, 90°: ${data.config.turn}ms)`,
                'rx'
              );
            }
          }

          if (data.action || data.pins) {
            callbacksRef.current.onRobotState({ action: data.action, pins: data.pins });
          }
        } catch {
          // Ignore non-JSON messages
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
      callbacksRef.current.addLog(`TX: ${serialized}`, 'tx');
      return true;
    }
    return false;
  }, []);

  useEffect(() => disconnect, [disconnect]);

  return {
    isConnected,
    isConnecting,
    toggleConnection,
    sendJson,
  };
}
