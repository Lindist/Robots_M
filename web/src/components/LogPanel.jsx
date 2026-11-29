import React, { useEffect, useRef } from 'react';

const LOG_CLASS_MAP = {
  tx: 'log-tx',
  rx: 'log-rx',
  err: 'log-err',
  muted: 'log-muted',
  info: '',
};

export default function LogPanel({ logs, onClear }) {
  const boxRef = useRef(null);

  useEffect(() => {
    if (boxRef.current) {
      boxRef.current.scrollTop = boxRef.current.scrollHeight;
    }
  }, [logs]);

  return (
    <>
      <div className="card-title card-title-log">
        <span>📝 Log</span>
        <button type="button" className="btn btn-secondary btn-xs" onClick={onClear}>
          ล้าง
        </button>
      </div>
      <div ref={boxRef} className="log-box">
        {logs.map((entry) => (
          <div key={entry.id} className={LOG_CLASS_MAP[entry.type] || ''}>
            {entry.time ? `[${entry.time}] ${entry.msg}` : entry.msg}
          </div>
        ))}
      </div>
    </>
  );
}
