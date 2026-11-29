import React, { useRef } from 'react';

export default function CodeIdeTab({
  code,
  compileResult,
  onCodeChange,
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
  const statusText = isError
    ? `❌ ${compileResult.error}`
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
        <button type="button" className="btn btn-primary" onClick={onUpload}>
          ⬆️ Upload
        </button>
        <button type="button" className="btn btn-success" onClick={onRunRobot}>
          🚀 Run Robot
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

      <div className="cheatsheet">
        <b>คำสั่ง:</b>{' '}
        <code>movement.forward(5m)</code> <code>movement.forward(150cm)</code>{' '}
        <code>movement.forward(2.5s)</code> <code>movement.forward(500ms)</code>
        <br />
        <code>movement.backward()</code> <code>movement.left(90)</code>{' '}
        <code>movement.right(90)</code> <code>movement.wait(1s)</code>{' '}
        <code>movement.stop()</code>
      </div>
    </div>
  );
}
