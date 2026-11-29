import React from 'react';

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
    <>
      <div className="card-title card-title-compact">
        <span>📡 เชื่อมต่อหุ่นยนต์</span>
        <span className={`badge ${isConnected ? 'badge-on' : 'badge-off'}`}>
          <span className="badge-dot" />
          <span>{statusLabel}</span>
        </span>
      </div>
      <div className="connection-bar">
        <div className="input-group">
          <label htmlFor="ip-input">IP:</label>
          <input
            id="ip-input"
            type="text"
            value={ip}
            onChange={(e) => onIpChange(e.target.value)}
            disabled={isConnected}
          />
        </div>
        <div className="input-group input-group-port">
          <label htmlFor="port-input">PORT:</label>
          <input
            id="port-input"
            type="text"
            value={port}
            onChange={(e) => onPortChange(e.target.value)}
            disabled={isConnected}
          />
        </div>
        <button
          type="button"
          className={`btn ${isConnected ? 'btn-danger' : 'btn-primary'}`}
          onClick={onToggleConnect}
        >
          {isConnected ? 'ตัดการเชื่อมต่อ' : 'เชื่อมต่อ'}
        </button>
      </div>
    </>
  );
}
