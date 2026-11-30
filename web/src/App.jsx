import React, { useCallback, useMemo, useRef, useState } from 'react';
import { Code2, Gamepad2, SlidersHorizontal } from 'lucide-react';
import AppHeader from './components/AppHeader';
import CalibrationTab from './components/CalibrationTab';
import CodeIdeTab from './components/CodeIdeTab';
import LogPanel from './components/LogPanel';
import ManualControlTab from './components/ManualControlTab';
import SimulationPanel from './components/SimulationPanel';
import { ACTION_PIN_MAP, DEFAULT_SCRIPT, INITIAL_PINS } from './constants/robot';
import { useKeyboardInput } from './hooks/useKeyboardInput';
import { useRobotConnection } from './hooks/useRobotConnection';
import { useRobotLogs } from './hooks/useRobotLogs';
import { useRobotSimulation } from './hooks/useRobotSimulation';
import { confirmAction, showToast, showWarning } from './utils/alerts';
import { loadCalibration, saveCalibration } from './utils/calibrationStorage';
import { parseRobotCode } from './utils/scriptParser';

const TABS = [
  { id: 'ide', label: 'เขียนโปรแกรม', icon: Code2 },
  { id: 'manual', label: 'บังคับมือ', icon: Gamepad2 },
  { id: 'calibration', label: 'ตั้งค่าเวลา', icon: SlidersHorizontal },
];

export default function App() {
  const [ip, setIp] = useState('192.168.4.1');
  const [port, setPort] = useState('81');
  const [activeTab, setActiveTab] = useState('ide');
  const [holdMode, setHoldMode] = useState(true);

  const [code, setCode] = useState(DEFAULT_SCRIPT);
  const [calibration, setCalibration] = useState(() => loadCalibration());

  const [action, setAction] = useState('STOP');
  const [pins, setPins] = useState(INITIAL_PINS);
  const [badgeOverride, setBadgeOverride] = useState(null);
  const [progress, setProgress] = useState({ visible: false, text: '', percent: 0 });
  const [isUploading, setIsUploading] = useState(false);
  const [isBoardRunning, setIsBoardRunning] = useState(false);

  const { logs, addLog, clearLogs } = useRobotLogs();

  const applyActionLocally = useCallback((nextAction) => {
    setAction(nextAction);
    if (ACTION_PIN_MAP[nextAction]) {
      setPins(ACTION_PIN_MAP[nextAction]);
    }
  }, []);

  const {
    simRunning,
    simRunningRef,
    startSimulation,
    startAstProgram,
    stopSimulation,
  } = useRobotSimulation({
    onStepAction: applyActionLocally,
    onProgress: setProgress,
    onLog: addLog,
  });

  const handleRobotState = useCallback(({ action: nextAction, pins: nextPins }) => {
    if (simRunningRef.current) return;
    if (nextAction) setAction(nextAction);
    if (nextPins) setPins(nextPins);
  }, [simRunningRef]);

  const handleScriptStep = useCallback((data) => {
    const percent = Math.round(((data.step + 1) / data.total) * 100);
    setProgress({
      visible: true,
      text: `Step ${data.step + 1}/${data.total}: ${data.action} (${data.ms}ms)`,
      percent,
    });
    setBadgeOverride({ label: `STEP ${data.step + 1}/${data.total}`, variant: 'run' });
  }, []);

  const handleVmAction = useCallback((data) => {
    const total = Math.max(1, Number(data.total) || 1);
    const pc = Number(data.pc) || 0;
    const percent = Math.min(100, Math.round((pc / total) * 100));
    setProgress({
      visible: true,
      text: `VM [${pc}/${total}]: ${data.action} (${data.ms}ms)`,
      percent,
    });
    setBadgeOverride({ label: `VM ${pc}/${total}`, variant: 'run' });
  }, []);

  const handleScriptUploaded = useCallback((data) => {
    setIsUploading(false);
    showToast(`อัปโหลดสำเร็จ (${data.totalSteps} คำสั่ง Bytecode)`, 'success');
  }, []);

  const handleScriptDone = useCallback(() => {
    setIsBoardRunning(false);
    setBadgeOverride({ label: 'DONE', variant: 'on' });
    setProgress((prev) => ({ ...prev, text: 'เสร็จสิ้น', percent: 100 }));
    showToast('รันโปรแกรมบนบอร์ดเสร็จสมบูรณ์!', 'success');
  }, []);

  const handleBoardError = useCallback(() => {
    setIsUploading(false);
    setIsBoardRunning(false);
  }, []);

  const handleScriptDeleted = useCallback(() => {
    setBadgeOverride(null);
    setProgress({ visible: false, text: '', percent: 0 });
  }, []);

  const handleConfigLoaded = useCallback((boardConfig) => {
    const normalized = {
      meter: Number(boardConfig.meter) || 1500,
      cm: Number(boardConfig.cm) || 15,
      turn: Number(boardConfig.turn) || 600,
    };
    setCalibration(normalized);
    saveCalibration(normalized);
  }, []);

  const handleDisconnectReset = useCallback(() => {
    setIsUploading(false);
    setIsBoardRunning(false);
    setBadgeOverride(null);
    applyActionLocally('STOP');
  }, [applyActionLocally]);

  const {
    isConnected,
    isConnecting,
    toggleConnection,
    sendJson,
    getSensorValue,
    putSensorValue,
  } = useRobotConnection({
    addLog,
    onRobotState: handleRobotState,
    onScriptUploaded: handleScriptUploaded,
    onScriptStep: handleScriptStep,
    onVmAction: handleVmAction,
    onScriptDone: handleScriptDone,
    onScriptDeleted: handleScriptDeleted,
    onConfigLoaded: handleConfigLoaded,
    onBoardError: handleBoardError,
    onDisconnectReset: handleDisconnectReset,
  });

  const sendJsonRef = useRef(sendJson);
  sendJsonRef.current = sendJson;

  const keyboard = useKeyboardInput(simRunning, {
    forwardRemote: isConnected && !simRunning && activeTab !== 'manual',
    onRemoteKeyDown: useCallback((key) => {
      sendJsonRef.current({ cmd: 'KEY_DOWN', key });
    }, []),
    onRemoteKeyUp: useCallback((key) => {
      sendJsonRef.current({ cmd: 'KEY_UP', key });
    }, []),
  });

  const compileResult = useMemo(() => parseRobotCode(code, calibration), [code, calibration]);

  const handleCalibrationChange = useCallback((field, rawValue) => {
    setCalibration((prev) => {
      const updated = { ...prev, [field]: Number(rawValue) || prev[field] };
      saveCalibration(updated);
      return updated;
    });
  }, []);

  const handleSyncCmFromMeter = useCallback(() => {
    setCalibration((prev) => {
      const cmValue = Math.round((Number(prev.meter) || 1500) / 100);
      const updated = { ...prev, cm: cmValue };
      saveCalibration(updated);
      addLog(`คำนวณ cm ใหม่จากค่า 1 เมตร: ${cmValue} ms/cm`, 'rx');
      return updated;
    });
  }, [addLog]);

  const handleSaveConfigToBoard = useCallback(() => {
    if (!isConnected) {
      showWarning('ยังไม่ได้เชื่อมต่อบอร์ด', 'กรุณาเชื่อมต่อบอร์ดก่อนบันทึก config.json');
      return;
    }
    sendJson({
      cmd: 'SAVE_CONFIG',
      meter: Number(calibration.meter) || 1500,
      cm: Number(calibration.cm) || 15,
      turn: Number(calibration.turn) || 600,
    });
  }, [calibration, isConnected, sendJson]);

  const handleSimulate = useCallback(() => {
    if (simRunning || compileResult.error) return;
    setBadgeOverride(null);

    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }

    showToast('กำลังจำลองการทำงาน (Simulate)...', 'info');

    if (compileResult.isLive) {
      addLog(`[SIM] จำลองโปรแกรมในเบราว์เซอร์ (${compileResult.liveReason})`, 'tx');
      startAstProgram(compileResult.ast, {
        calibration,
        onAction: async (act) => {
          applyActionLocally(act);
        },
        sensor: {
          get: getSensorValue,
          put: putSensorValue,
        },
        keyboard,
      });
      return;
    }

    addLog(`[SIM] จำลองบน SVG (${compileResult.steps.length} ขั้นตอน)`, 'tx');
    startSimulation(compileResult.steps);
  }, [
    addLog,
    applyActionLocally,
    calibration,
    compileResult,
    getSensorValue,
    keyboard,
    putSensorValue,
    simRunning,
    startAstProgram,
    startSimulation,
  ]);

  const handleUpload = useCallback(() => {
    if (isUploading || isBoardRunning) return;
    stopSimulation();
    if (compileResult.error || !compileResult.bytecode) return;
    if (!isConnected) {
      showWarning('ยังไม่ได้เชื่อมต่อบอร์ด', 'กรุณาเชื่อมต่อบอร์ดก่อน Upload');
      return;
    }
    setIsUploading(true);
    const sent = sendJson(compileResult.bytecode);
    if (!sent) {
      setIsUploading(false);
      return;
    }
    showToast('กำลังอัปโหลดโปรแกรมลงบอร์ด...', 'info');
  }, [compileResult, isBoardRunning, isConnected, isUploading, sendJson, stopSimulation]);

  const handleRunRobot = useCallback(() => {
    if (isUploading || isBoardRunning) return;
    stopSimulation();
    if (!isConnected) {
      showWarning('ยังไม่ได้เชื่อมต่อบอร์ด', 'กรุณาเชื่อมต่อบอร์ดก่อน Run');
      return;
    }
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    setIsBoardRunning(true);
    const sent = sendJson({ cmd: 'RUN_SCRIPT' });
    if (!sent) {
      setIsBoardRunning(false);
      return;
    }
    showToast('กำลังสั่งหุ่นยนต์ทำงาน (Run Robot)...', 'info');
    addLog('[RUN] สั่ง Run Robot (รัน Bytecode จาก Flash บนบอร์ด)', 'tx');
  }, [addLog, isBoardRunning, isConnected, isUploading, sendJson, stopSimulation]);

  const handleDeleteBoardScript = useCallback(async () => {
    stopSimulation();
    if (!isConnected) {
      showWarning('ยังไม่ได้เชื่อมต่อบอร์ด', 'กรุณาเชื่อมต่อบอร์ดก่อนลบไฟล์ script.json');
      return;
    }
    const confirmed = await confirmAction({
      title: 'ลบไฟล์บนบอร์ด?',
      text: 'ต้องการลบไฟล์ script.json ออกจาก Flash ของบอร์ดใช่หรือไม่?',
      confirmText: 'ลบไฟล์',
      cancelText: 'ยกเลิก',
    });
    if (!confirmed) return;

    sendJson({ cmd: 'DELETE_SCRIPT' });
    addLog('[DEL] ส่งคำสั่งลบไฟล์ script.json บนบอร์ด', 'tx');
  }, [addLog, isConnected, sendJson, stopSimulation]);

  const handleEmergencyStop = useCallback(() => {
    stopSimulation();
    setIsUploading(false);
    setIsBoardRunning(false);
    setBadgeOverride(null);
    applyActionLocally('STOP');
    setProgress((prev) => ({ ...prev, visible: false }));
    if (isConnected) {
      sendJson({ cmd: 'STOP' });
    }
    addLog('[STOP] หยุดฉุกเฉิน!', 'err');
  }, [addLog, applyActionLocally, isConnected, sendJson, stopSimulation]);

  const handleManualCommand = useCallback((cmd) => {
    stopSimulation();
    setBadgeOverride(null);
    applyActionLocally(cmd);
    if (isConnected) {
      sendJson({ cmd });
    }
  }, [applyActionLocally, isConnected, sendJson, stopSimulation]);

  const handleTestCalibration = useCallback((testAction, durationMs) => {
    if (!isConnected) {
      showWarning('ยังไม่ได้เชื่อมต่อบอร์ด', 'กรุณาเชื่อมต่อบอร์ดก่อนทดสอบ');
      return;
    }
    const steps = [
      { a: testAction, ms: durationMs },
      { a: 'STOP', ms: 100 },
    ];
    sendJson({ cmd: 'UPLOAD_SCRIPT', steps });
    setTimeout(() => sendJson({ cmd: 'RUN_SCRIPT' }), 200);
    setBadgeOverride(null);
    startSimulation(steps);
    addLog(`ทดสอบ ${testAction} เป็นเวลา ${durationMs}ms`, 'tx');
  }, [addLog, isConnected, sendJson, startSimulation]);

  const statusBadge = !simRunning && badgeOverride
    ? badgeOverride
    : { label: action, variant: action === 'STOP' ? 'off' : 'on' };

  return (
    <div className="flex min-h-screen w-full flex-col items-center px-4 py-5">
      <AppHeader />

      <div className="grid w-full max-w-[1180px] grid-cols-1 gap-4 lg:grid-cols-[400px_1fr]">
        <SimulationPanel
          action={action}
          statusBadge={statusBadge}
          progress={progress}
          pins={pins}
          ip={ip}
          port={port}
          isConnected={isConnected}
          isConnecting={isConnecting}
          onIpChange={setIp}
          onPortChange={setPort}
          onToggleConnect={() => toggleConnection(ip, port)}
        />

        <div className="flex flex-col gap-3 rounded-2xl border border-[#233150] bg-[#151d30] p-4 shadow-xl">
          <div className="flex flex-wrap gap-1.5 border-b border-[#233150] pb-2">
            {TABS.map(({ id, label, icon: Icon }) => {
              const isActive = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setActiveTab(id)}
                  className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-3.5 py-1.5 text-sm font-semibold transition ${
                    isActive
                      ? 'border-sky-400 bg-sky-400/15 text-sky-400'
                      : 'border-transparent bg-[#0d1424] text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {label}
                </button>
              );
            })}
          </div>

          {activeTab === 'ide' && (
            <CodeIdeTab
              code={code}
              compileResult={compileResult}
              simRunning={simRunning}
              isUploading={isUploading}
              isBoardRunning={isBoardRunning}
              onCodeChange={setCode}
              onSimulate={handleSimulate}
              onUpload={handleUpload}
              onRunRobot={handleRunRobot}
              onDeleteBoardScript={handleDeleteBoardScript}
              onEmergencyStop={handleEmergencyStop}
              onLog={addLog}
            />
          )}

          {activeTab === 'manual' && (
            <ManualControlTab
              holdMode={holdMode}
              onHoldModeChange={setHoldMode}
              onSendCommand={handleManualCommand}
            />
          )}

          {activeTab === 'calibration' && (
            <CalibrationTab
              calibration={calibration}
              onChangeCalibration={handleCalibrationChange}
              onSyncCmFromMeter={handleSyncCmFromMeter}
              onSaveConfigToBoard={handleSaveConfigToBoard}
              onTestCalibration={handleTestCalibration}
              onEmergencyStop={handleEmergencyStop}
            />
          )}

          <LogPanel logs={logs} onClear={clearLogs} />
        </div>
      </div>
    </div>
  );
}
