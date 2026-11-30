import React from 'react';

export default function ScriptProgressBar({ visible, text, percent }) {
  if (!visible) return null;

  return (
    <div className="rounded-lg border border-[#233150] bg-[#0d1424] px-2.5 py-2">
      <div className="font-mono text-xs text-slate-400">
        <span>{text}</span>
      </div>
      <div className="mt-1.5 h-2.5 overflow-hidden rounded-md bg-slate-800">
        <div
          className="h-full rounded-md bg-gradient-to-r from-sky-400 to-indigo-400 transition-[width] duration-300"
          style={{ width: `${percent}%` }}
        />
      </div>
    </div>
  );
}
