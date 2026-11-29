import React, { useRef } from 'react';
import LiveMonitorPanel from './LiveMonitorPanel';

export default function CodeIdeTab({
  code,
  compileResult,
  sensors,
  lastKey,
  variables,
  isConnected,
  onCodeChange,
  onChangeSensor,
  onFetchBoardSensors,
  onSimulate,
  onUpload,
  onRunRobot,
  onDeleteBoardScript,
  onEmergencyStop,
  onLog,
}) {
  const fileInputRef = useRef(null);

  const handleSave = () => {
    const blob = new Blob([code], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'robot_program.rbt';
    link.click();
    URL.revokeObjectURL(url);
    onLog('💾 บันทึกไฟล์ robot_program.rbt แล้ว', 'rx');
  };

  const handleFileOpen = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (ev) => {
      onCodeChange(String(ev.target?.result ?? ''));
      onLog(`📂 เปิดไฟล์ "${file.name}" แล้ว`, 'rx');
    };
    reader.readAsText(file);
    event.target.value = '';
  };

  const isError = Boolean(compileResult.error);
  const isLive = Boolean(compileResult.isLive);
  const statusText = isError
    ? `❌ ${compileResult.error}`
    : isLive
      ? `⚡ โหมด Live (${compileResult.liveReason}) — กด Simulate หรือ Run Live`
      : `✓ คอมไพล์ผ่าน (${compileResult.steps.length} ขั้นตอน | ~${(compileResult.totalMs / 1000).toFixed(2)}s)`;

  return (
    <div className="tab-content active">
      <div className="ide-toolbar">
        <button type="button" className="btn btn-secondary" onClick={handleSave}>
          💾 Save
        </button>
        <button
          type="button"
          className="btn btn-secondary"
          onClick={() => fileInputRef.current?.click()}
        >
          📂 Open
        </button>
        <input
          ref={fileInputRef}
          type="file"
          accept=".rbt,.txt,.js"
          style={{ display: 'none' }}
          onChange={handleFileOpen}
        />
        <div className="toolbar-divider" />
        <button type="button" className="btn btn-purple" onClick={onSimulate}>
          ▶️ Simulate
        </button>
        <button
          type="button"
          className="btn btn-primary"
          onClick={onUpload}
          disabled={isLive || isError}
          title={isLive ? 'โปรแกรมที่ใช้ sensor/keyboard รันผ่านปุ่ม Run Live' : 'อัปโหลดลง Flash'}
        >
          ⬆️ Upload
        </button>
        <button type="button" className="btn btn-success" onClick={onRunRobot}>
          {isLive ? '🚀 Run Live' : '🚀 Run Robot'}
        </button>
        <button
          type="button"
          className="btn btn-warning"
          onClick={onDeleteBoardScript}
          title="ลบไฟล์ script.json ที่ฝังอยู่ใน Flash ของบอร์ด"
        >
          🗑️ Clear Board
        </button>
        <button
          type="button"
          className="btn btn-danger toolbar-stop"
          onClick={onEmergencyStop}
        >
          🛑 STOP
        </button>
      </div>

      <div className="editor-wrapper">
        <textarea
          id="code-editor"
          spellCheck={false}
          value={code}
          onChange={(e) => onCodeChange(e.target.value)}
        />
      </div>

      <div className={`compile-status ${isError ? 'err' : 'ok'}`}>
        {statusText}
      </div>

      <LiveMonitorPanel
        sensors={sensors}
        lastKey={lastKey}
        variables={variables}
        isConnected={isConnected}
        onChangeSensor={onChangeSensor}
        onFetchBoardSensors={onFetchBoardSensors}
      />

      <div className="cheatsheet">
        <b>การเคลื่อนที่ & เวลา:</b>{' '}
        <code>movement.forward(2m)</code> <code>movement.backward(1.5s)</code>{' '}
        <code>movement.left(90)</code> <code>movement.right(90)</code>{' '}
        <code>movement.stop()</code> <code>wait(1s)</code>
        <br />
        <b>โปรแกรมมิ่ง:</b>{' '}
        <code>let x = 50cm;</code> <code>if (d &lt; 20) &#123; ... &#125; else &#123; ... &#125;</code>{' '}
        <code>repeat(4) &#123; ... &#125;</code> <code>for(let i=0; i&lt;3; i++)</code>{' '}
        <code>while(...)</code>
        <br />
        <b>เซนเซอร์ & คีย์บอร์ด:</b>{' '}
        <code>sensor.distance()</code> <code>sensor.analog()</code>{' '}
        <code>sensor.digital("D0")</code> <code>keyboard.isPressed("W")</code>{' '}
        <code>keyboard.wait("Space")</code> <code>log(x)</code>
      </div>
    </div>
  );
}
