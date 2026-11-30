import React from 'react';
import { Cpu } from 'lucide-react';
import ConnectionPanel from './ConnectionPanel';
import PinStatusGrid from './PinStatusGrid';
import RobotSvgModel from './RobotSvgModel';
import ScriptProgressBar from './ScriptProgressBar';

const BADGE_VARIANTS = {
  off: 'border-red-500 bg-red-500/20 text-red-400',
  on: 'border-emerald-500 bg-emerald-500/20 text-emerald-400',
  run: 'border-amber-500 bg-amber-500/20 text-amber-400',
};

export default function SimulationPanel({
  action,
  statusBadge,
  progress,
  pins,
  ip,
  port,
  isConnected,
  isConnecting,
  onIpChange,
  onPortChange,
  onToggleConnect,
}) {
  const badgeClass = BADGE_VARIANTS[statusBadge.variant] || BADGE_VARIANTS.off;
  const shouldPulse = statusBadge.variant === 'on' || statusBadge.variant === 'run';

  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-[#233150] bg-[#151d30] p-4 shadow-xl">
      <div className="flex items-center justify-between border-b border-[#233150] pb-2 text-base font-semibold text-sky-400">
        <span className="inline-flex items-center gap-1.5">
          <Cpu className="h-4 w-4" />
          โมเดลจำลอง (SVG)
        </span>
        <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono text-xs ${badgeClass}`}>
          {shouldPulse && <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-current" />}
          {statusBadge.label}
        </span>
      </div>

      <RobotSvgModel action={action} />
      <ScriptProgressBar {...progress} />
      <PinStatusGrid pins={pins} />

      <ConnectionPanel
        ip={ip}
        port={port}
        isConnected={isConnected}
        isConnecting={isConnecting}
        onIpChange={onIpChange}
        onPortChange={onPortChange}
        onToggleConnect={onToggleConnect}
      />
    </div>
  );
}
