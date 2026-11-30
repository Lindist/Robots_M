import React, { useCallback, useMemo, useRef, useState } from 'react';
import CalibrationTab from './components/CalibrationTab';
import CodeIdeTab from './components/CodeIdeTab';
import ConnectionPanel from './components/ConnectionPanel';
import LogPanel from './components/LogPanel';
import ManualControlTab from './components/ManualControlTab';
import PinStatusGrid from './components/PinStatusGrid';
import RobotSvgModel from './components/RobotSvgModel';
import ScriptProgressBar from './components/ScriptProgressBar';
import { ACTION_PIN_MAP, DEFAULT_SCRIPT, INITIAL_PINS } from './constants/robot';
import { useKeyboardInput } from './hooks/useKeyboardInput';
import { useRobotConnection } from './hooks/useRobotConnection';
import { useRobotLogs } from './hooks/useRobotLogs';
import { useRobotSimulation } from './hooks/useRobotSimulation';
import { loadCalibration, saveCalibration } from './utils/calibrationStorage';
import { parseRobotCode } from './utils/scriptParser';

const TABS = [
  { id: 'ide', label: '💻 เขียนโปรแกรม' },
  { id: 'manual', label: '🎮 บังคับมือ' },
  { id: 'calibration', label: '⚙️ ตั้งค่าเวลา' },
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

  const handleScriptDone = useCallback(() => {
    setBadgeOverride({ label: 'DONE', variant: 'on' });
    setProgress((prev) => ({ ...prev, text: 'เสร็จสิ้น', percent: 100 }));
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
    onScriptStep: handleScriptStep,
    onVmAction: handleVmAction,
    onScriptDone: handleScriptDone,
    onScriptDeleted: handleScriptDeleted,
    onConfigLoaded: handleConfigLoaded,
    onDisconnectReset: handleDisconnectReset,
  });

  const sendJsonRef = useRef(sendJson);
  sendJsonRef.current = sendJson;

  const keyboard = useKeyboardInput(activeTab === 'ide' && simRunning, {
    forwardRemote: activeTab === 'ide' && isConnected && !simRunning,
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
      window.alert('กรุณาเชื่อมต่อบอร์ดก่อนบันทึก config.json');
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
    if (compileResult.error) return;
    setBadgeOverride(null);

    if (document.activeElement?.tagName === 'TEXTAREA') {
      document.activeElement.blur();
    }

    if (compileResult.isLive) {
      addLog(`▶️ จำลองโปรแกรมในเบราว์เซอร์ (${compileResult.liveReason})`, 'tx');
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

    addLog(`▶️ จำลองบน SVG (${compileResult.steps.length} ขั้นตอน)`, 'tx');
    startSimulation(compileResult.steps);
  }, [
    addLog,
    applyActionLocally,
    calibration,
    compileResult,
    getSensorValue,
    keyboard,
    putSensorValue,
    startAstProgram,
    startSimulation,
  ]);

  const handleUpload = useCallback(() => {
    stopSimulation();
    if (compileResult.error || !compileResult.bytecode) return;
    if (!isConnected) {
      window.alert('กรุณาเชื่อมต่อบอร์ดก่อน Upload');
      return;
    }
    sendJson(compileResult.bytecode);
  }, [compileResult, isConnected, sendJson, stopSimulation]);

  const handleRunRobot = useCallback(() => {
    stopSimulation();
    if (!isConnected) {
      window.alert('กรุณาเชื่อมต่อบอร์ดก่อน Run');
      return;
    }
    if (document.activeElement?.tagName === 'TEXTAREA') {
      document.activeElement.blur();
    }
    sendJson({ cmd: 'RUN_SCRIPT' });
    addLog('🚀 สั่ง Run Robot (รัน Bytecode จาก Flash บนบอร์ด)', 'tx');
  }, [addLog, isConnected, sendJson, stopSimulation]);

  const handleDeleteBoardScript = useCallback(() => {
    stopSimulation();
    if (!isConnected) {
      window.alert('กรุณาเชื่อมต่อบอร์ดก่อนลบไฟล์ script.json');
      return;
    }
    if (!window.confirm('ต้องการลบไฟล์ script.json ออกจาก Flash ของบอร์ดใช่หรือไม่?')) {
      return;
    }
    sendJson({ cmd: 'DELETE_SCRIPT' });
    addLog('🗑️ ส่งคำสั่งลบไฟล์ script.json บนบอร์ด', 'tx');
  }, [addLog, isConnected, sendJson, stopSimulation]);

  const handleEmergencyStop = useCallback(() => {
    stopSimulation();
    setBadgeOverride(null);
    applyActionLocally('STOP');
    setProgress((prev) => ({ ...prev, visible: false }));
    if (isConnected) {
      sendJson({ cmd: 'STOP' });
    }
    addLog('🛑 หยุดฉุกเฉิน!', 'err');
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
      window.alert('กรุณาเชื่อมต่อบอร์ดก่อนทดสอบ');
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
    <>
      <header>
        <h1>🤖 ESP8266 Robot Web IDE</h1>
        <p>เขียนโปรแกรม + จำลอง + คอมไพล์ Bytecode ลงบอร์ดจริง | รองรับตัวแปร ลูป เงื่อนไข เซนเซอร์ คีย์บอร์ด</p>
      </header>

      <div className="container">
        <div className="card">
          <div className="card-title">
            <span>โมเดลจำลอง (SVG)</span>
            <span className={`badge badge-${statusBadge.variant}`}>{statusBadge.label}</span>
          </div>

          <RobotSvgModel action={action} />
          <ScriptProgressBar {...progress} />
          <PinStatusGrid pins={pins} />

          <ConnectionPanel
            ip={ip}
            port={port}
            isConnected={isConnected}
            isConnecting={isConnecting}
            onIpChange={setIp}
            onPortChange={setPort}
            onToggleConnect={() => toggleConnection(ip, port)}
          />
        </div>

        <div className="card">
          <div className="tabs">
            {TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                className={`tab-btn ${activeTab === tab.id ? 'active' : ''}`}
                onClick={() => setActiveTab(tab.id)}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {activeTab === 'ide' && (
            <CodeIdeTab
              code={code}
              compileResult={compileResult}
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
    </>
  );
}
