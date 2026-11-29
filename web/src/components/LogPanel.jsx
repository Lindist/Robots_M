import React, { useEffect, useRef, useState } from 'react';

const LOG_CLASS_MAP = {
  tx: 'log-tx',
  rx: 'log-rx',
  err: 'log-err',
  muted: 'log-muted',
  info: '',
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
    <div className={`log-panel${isDragging ? ' is-resizing' : ''}`}>
      <div
        role="separator"
        aria-orientation="horizontal"
        aria-label="ปรับขนาด Log Panel ในแนวตั้ง"
        aria-valuemin={MIN_HEIGHT}
        aria-valuemax={MAX_HEIGHT}
        aria-valuenow={isCollapsed ? 0 : height}
        tabIndex={0}
        className="log-resize-handle"
        title="ลากขึ้น/ลงเพื่อปรับขนาด (ดับเบิลคลิกเพื่อรีเซ็ต)"
        onPointerDown={handleResizeStart}
        onDoubleClick={handleResetHeight}
        onKeyDown={handleResizeKeyDown}
      >
        <span className="log-resize-grip" aria-hidden="true" />
      </div>

      <div className="card-title card-title-log">
        <span>📝 Log</span>
        <div className="log-actions">
          <button
            type="button"
            className="btn btn-secondary btn-xs"
            onClick={() => setIsCollapsed((prev) => !prev)}
            title={isCollapsed ? 'ขยาย Log' : 'ย่อ Log'}
          >
            {isCollapsed ? '▲ ขยาย' : '▼ ย่อ'}
          </button>
          <button type="button" className="btn btn-secondary btn-xs" onClick={onClear}>
            ล้าง
          </button>
        </div>
      </div>

      {!isCollapsed && (
        <div ref={boxRef} className="log-box" style={{ height: `${height}px` }}>
          {logs.map((entry) => (
            <div key={entry.id} className={LOG_CLASS_MAP[entry.type] || ''}>
              {entry.time ? `[${entry.time}] ${entry.msg}` : entry.msg}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
