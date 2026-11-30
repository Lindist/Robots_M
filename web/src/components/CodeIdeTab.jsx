import React from 'react';
import { CheckCircle2, XCircle } from 'lucide-react';
import IdeToolbar from './IdeToolbar';
import ScriptCheatsheet from './ScriptCheatsheet';

export default function CodeIdeTab({
  code,
  compileResult,
  simRunning,
  isUploading,
  isBoardRunning,
  onCodeChange,
  onSimulate,
  onUpload,
  onRunRobot,
  onDeleteBoardScript,
  onEmergencyStop,
  onLog,
}) {
  const handleSave = () => {
    const blob = new Blob([code], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'robot_program.rbt';
    link.click();
    URL.revokeObjectURL(url);
    onLog('[SAVE] บันทึกไฟล์ robot_program.rbt แล้ว', 'rx');
  };

  const handleFileOpen = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (ev) => {
      onCodeChange(String(ev.target?.result ?? ''));
      onLog(`[OPEN] เปิดไฟล์ "${file.name}" แล้ว`, 'rx');
    };
    reader.readAsText(file);
    event.target.value = '';
  };

  const isError = Boolean(compileResult.error);
  const opsCount = compileResult.bytecode?.ops?.length ?? 0;
  const varsCount = compileResult.bytecode?.vars ?? 0;

  let statusText = '';
  if (isError) {
    statusText = compileResult.error;
  } else if (compileResult.steps?.length > 0) {
    statusText = `คอมไพล์ผ่าน (${opsCount} คำสั่ง Bytecode | ~${(compileResult.totalMs / 1000).toFixed(2)}s) — พร้อม Upload ลงบอร์ด`;
  } else {
    const kbHint = compileResult.usesKeyboard
      ? ' (ส่งปุ่มคีย์บอร์ดผ่านหน้าเว็บขณะเชื่อมต่อ)'
      : '';
    statusText = `คอมไพล์ Bytecode ผ่าน (${opsCount} คำสั่ง VM | ${varsCount} ตัวแปร) — พร้อม Upload ลงบอร์ด${kbHint}`;
  }

  return (
    <div className="flex flex-col gap-2.5">
      <IdeToolbar
        isError={isError}
        simRunning={simRunning}
        isUploading={isUploading}
        isBoardRunning={isBoardRunning}
        onSave={handleSave}
        onFileOpen={handleFileOpen}
        onSimulate={onSimulate}
        onUpload={onUpload}
        onRunRobot={onRunRobot}
        onDeleteBoardScript={onDeleteBoardScript}
        onEmergencyStop={onEmergencyStop}
      />

      <div className="relative overflow-hidden rounded-xl border border-[#233150] bg-[#070b13]">
        <textarea
          id="code-editor"
          spellCheck={false}
          value={code}
          onChange={(e) => onCodeChange(e.target.value)}
          className="h-52 w-full resize-y border-none bg-transparent p-3 font-mono text-sm leading-relaxed text-slate-200 outline-none"
        />
      </div>

      <div
        className={`flex items-center gap-2 rounded-lg border px-2.5 py-1.5 font-mono text-xs ${
          isError
            ? 'border-red-500 bg-red-500/10 text-red-400'
            : 'border-emerald-500 bg-emerald-500/10 text-emerald-400'
        }`}
      >
        {isError ? <XCircle className="h-4 w-4 shrink-0" /> : <CheckCircle2 className="h-4 w-4 shrink-0" />}
        <span>{statusText}</span>
      </div>

      <ScriptCheatsheet />
    </div>
  );
}
