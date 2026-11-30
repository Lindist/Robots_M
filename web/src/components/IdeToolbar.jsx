import React, { useRef } from 'react';
import { FolderOpen, OctagonAlert, Play, Rocket, Save, Trash2, Upload } from 'lucide-react';

export default function IdeToolbar({
  isError,
  simRunning,
  isUploading,
  isBoardRunning,
  onSave,
  onFileOpen,
  onSimulate,
  onUpload,
  onRunRobot,
  onDeleteBoardScript,
  onEmergencyStop,
}) {
  const fileInputRef = useRef(null);

  return (
    <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-[#233150] bg-[#0d1424] p-2">
      <button
        type="button"
        onClick={onSave}
        className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-slate-700 px-3 py-1.5 text-xs font-semibold text-slate-100 transition hover:bg-slate-600"
      >
        <Save className="h-3.5 w-3.5" />
        Save
      </button>

      <button
        type="button"
        onClick={() => fileInputRef.current?.click()}
        className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-slate-700 px-3 py-1.5 text-xs font-semibold text-slate-100 transition hover:bg-slate-600"
      >
        <FolderOpen className="h-3.5 w-3.5" />
        Open
      </button>

      <input
        ref={fileInputRef}
        type="file"
        accept=".rbt,.txt,.js"
        className="hidden"
        onChange={onFileOpen}
      />

      <div className="mx-0.5 h-5 w-px bg-[#233150]" />

      <button
        type="button"
        onClick={onSimulate}
        disabled={isError || simRunning}
        className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-violet-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-40"
      >
        <Play className="h-3.5 w-3.5" />
        {simRunning ? 'Simulating...' : 'Simulate'}
      </button>

      <button
        type="button"
        onClick={onUpload}
        disabled={isError || isUploading || isBoardRunning}
        title="คอมไพล์ Bytecode และอัปโหลดลง Flash ของบอร์ด (รองรับทุกคำสั่ง)"
        className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-40"
      >
        <Upload className="h-3.5 w-3.5" />
        {isUploading ? 'Uploading...' : 'Upload'}
      </button>

      <button
        type="button"
        onClick={onRunRobot}
        disabled={isUploading || isBoardRunning}
        className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-40"
      >
        <Rocket className="h-3.5 w-3.5" />
        {isBoardRunning ? 'Running...' : 'Run Robot'}
      </button>

      <button
        type="button"
        onClick={onDeleteBoardScript}
        title="ลบไฟล์ script.json ที่ฝังอยู่ใน Flash ของบอร์ด"
        className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-amber-700"
      >
        <Trash2 className="h-3.5 w-3.5" />
        Clear Board
      </button>

      <button
        type="button"
        onClick={onEmergencyStop}
        className="ml-auto inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-red-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-red-700"
      >
        <OctagonAlert className="h-3.5 w-3.5" />
        STOP
      </button>
    </div>
  );
}
