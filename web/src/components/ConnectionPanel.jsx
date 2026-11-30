import React from 'react';
import { Plug, Unplug, Wifi, WifiOff } from 'lucide-react';

export default function ConnectionPanel({
  ip,
  port,
  isConnected,
  isConnecting,
  onIpChange,
  onPortChange,
  onToggleConnect,
}) {
  const statusLabel = isConnected
    ? 'เชื่อมต่อแล้ว'
    : isConnecting
      ? 'กำลังเชื่อมต่อ...'
      : 'ไม่ได้เชื่อมต่อ';

  return (
    <div className="flex flex-col gap-2.5">
      <div className="flex items-center justify-between border-b border-[#233150] pb-2 text-sm font-semibold text-sky-400">
        <span className="inline-flex items-center gap-1.5">
          {isConnected ? <Wifi className="h-4 w-4 text-emerald-400" /> : <WifiOff className="h-4 w-4 text-slate-400" />}
          เชื่อมต่อหุ่นยนต์
        </span>
        <span
          className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono text-xs ${
            isConnected
              ? 'border-emerald-500 bg-emerald-500/20 text-emerald-400'
              : 'border-red-500 bg-red-500/20 text-red-400'
          }`}
        >
          <span className={`h-1.5 w-1.5 rounded-full bg-current ${isConnected ? 'animate-pulse' : ''}`} />
          <span>{statusLabel}</span>
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <div className="flex flex-1 items-center rounded-lg border border-[#233150] bg-[#0d1424] px-2.5 py-1.5">
          <label htmlFor="ip-input" className="mr-1.5 font-mono text-xs text-slate-400">
            IP:
          </label>
          <input
            id="ip-input"
            type="text"
            value={ip}
            onChange={(e) => onIpChange(e.target.value)}
            disabled={isConnected}
            className="w-full bg-transparent font-mono text-sm text-white outline-none disabled:opacity-60"
          />
        </div>

        <div className="flex max-w-[88px] items-center rounded-lg border border-[#233150] bg-[#0d1424] px-2.5 py-1.5">
          <label htmlFor="port-input" className="mr-1.5 font-mono text-xs text-slate-400">
            PORT:
          </label>
          <input
            id="port-input"
            type="text"
            value={port}
            onChange={(e) => onPortChange(e.target.value)}
            disabled={isConnected}
            className="w-full bg-transparent font-mono text-sm text-white outline-none disabled:opacity-60"
          />
        </div>

        <button
          type="button"
          onClick={onToggleConnect}
          className={`inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-lg px-3.5 py-1.5 text-sm font-semibold text-white transition ${
            isConnected ? 'bg-red-600 hover:bg-red-700' : 'bg-blue-600 hover:bg-blue-700'
          }`}
        >
          {isConnected ? <Unplug className="h-4 w-4" /> : <Plug className="h-4 w-4" />}
          {isConnected ? 'ตัดการเชื่อมต่อ' : 'เชื่อมต่อ'}
        </button>
      </div>
    </div>
  );
}
