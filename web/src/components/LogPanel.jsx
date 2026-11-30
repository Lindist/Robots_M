import React, { useEffect, useRef, useState } from 'react';
import { ChevronDown, ChevronUp, ScrollText, Trash2 } from 'lucide-react';

const LOG_CLASS_MAP = {
  tx: 'text-sky-400',
  rx: 'text-emerald-400',
  err: 'text-red-400',
  muted: 'text-slate-500',
  info: 'text-indigo-300',
};

const DEFAULT_HEIGHT = 100;
const MIN_HEIGHT = 48;
const MAX_HEIGHT = 420;

const clampHeight = (value) => Math.min(MAX_HEIGHT, Math.max(MIN_HEIGHT, value));

export default function LogPanel({ logs, onClear }) {
  const boxRef = useRef(null);
  const dragStateRef = useRef(null);
  const [height, setHeight] = useState(DEFAULT_HEIGHT);
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  useEffect(() => {
    if (!isCollapsed && boxRef.current) {
      boxRef.current.scrollTop = boxRef.current.scrollHeight;
    }
  }, [logs, isCollapsed]);

  useEffect(() => {
    if (!isDragging) return undefined;

    const handlePointerMove = (event) => {
      if (!dragStateRef.current) return;
      const deltaY = dragStateRef.current.startY - event.clientY;
      setHeight(clampHeight(dragStateRef.current.startHeight + deltaY));
    };

    const handlePointerUp = () => {
      dragStateRef.current = null;
      setIsDragging(false);
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointercancel', handlePointerUp);

    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerUp);
    };
  }, [isDragging]);

  const handleResizeStart = (event) => {
    if (event.button !== 0 && event.pointerType === 'mouse') return;
    event.preventDefault();
    const startHeight = isCollapsed ? MIN_HEIGHT : height;
    if (isCollapsed) {
      setIsCollapsed(false);
      setHeight(MIN_HEIGHT);
    }
    dragStateRef.current = {
      startY: event.clientY,
      startHeight,
    };
    setIsDragging(true);
  };

  const handleResizeKeyDown = (event) => {
    if (event.key === 'ArrowUp') {
      event.preventDefault();
      setIsCollapsed(false);
      setHeight((prev) => clampHeight(prev + 16));
    } else if (event.key === 'ArrowDown') {
      event.preventDefault();
      setHeight((prev) => clampHeight(prev - 16));
    }
  };

  const handleResetHeight = () => {
    setIsCollapsed(false);
    setHeight(DEFAULT_HEIGHT);
  };

  return (
    <div className={`mt-auto flex flex-col gap-2 ${isDragging ? 'select-none' : ''}`}>
      <div
        role="separator"
        aria-orientation="horizontal"
        aria-label="ปรับขนาด Log Panel ในแนวตั้ง"
        aria-valuemin={MIN_HEIGHT}
        aria-valuemax={MAX_HEIGHT}
        aria-valuenow={isCollapsed ? 0 : height}
        tabIndex={0}
        title="ลากขึ้น/ลงเพื่อปรับขนาด (ดับเบิลคลิกเพื่อรีเซ็ต)"
        onPointerDown={handleResizeStart}
        onDoubleClick={handleResetHeight}
        onKeyDown={handleResizeKeyDown}
        className={`group -mb-1 flex h-3 cursor-ns-resize touch-none items-center justify-center rounded-md transition-colors hover:bg-sky-400/15 focus-visible:bg-sky-400/15 focus-visible:outline-none ${
          isDragging ? 'bg-sky-400/15' : ''
        }`}
      >
        <span
          aria-hidden="true"
          className={`h-1 w-11 rounded-full transition-colors group-hover:bg-sky-400 group-focus-visible:bg-sky-400 ${
            isDragging ? 'bg-sky-400' : 'bg-slate-700'
          }`}
        />
      </div>

      <div className="flex items-center justify-between border-b border-[#233150] pb-2 text-sm font-semibold text-sky-400">
        <span className="inline-flex items-center gap-1.5">
          <ScrollText className="h-4 w-4" />
          Log
        </span>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setIsCollapsed((prev) => !prev)}
            title={isCollapsed ? 'ขยาย Log' : 'ย่อ Log'}
            className="inline-flex cursor-pointer items-center gap-1 rounded-md bg-slate-700 px-2 py-0.5 text-xs font-semibold text-slate-100 transition hover:bg-slate-600"
          >
            {isCollapsed ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
            {isCollapsed ? 'ขยาย' : 'ย่อ'}
          </button>
          <button
            type="button"
            onClick={onClear}
            className="inline-flex cursor-pointer items-center gap-1 rounded-md bg-slate-700 px-2 py-0.5 text-xs font-semibold text-slate-100 transition hover:bg-slate-600"
          >
            <Trash2 className="h-3.5 w-3.5" />
            ล้าง
          </button>
        </div>
      </div>

      {!isCollapsed && (
        <div
          ref={boxRef}
          style={{ height: `${height}px` }}
          className="overflow-y-auto rounded-xl border border-slate-800 bg-[#070b13] p-2 font-mono text-xs leading-relaxed text-indigo-300"
        >
          {logs.map((entry) => (
            <div key={entry.id} className={LOG_CLASS_MAP[entry.type] || 'text-indigo-300'}>
              {entry.time ? `[${entry.time}] ${entry.msg}` : entry.msg}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
