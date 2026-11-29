import React from 'react';

export default function LiveMonitorPanel({
  sensors,
  lastKey,
  variables,
  isConnected,
  onChangeSensor,
  onFetchBoardSensors,
}) {
  const varEntries = Object.entries(variables || {});

  return (
    <div className="live-monitor">
      <div className="live-monitor-header">
        <span>🛰️ เซนเซอร์ & คีย์บอร์ด (จำลอง / อุปกรณ์จริง)</span>
        {isConnected && (
          <button
            type="button"
            className="btn btn-secondary btn-xs"
            onClick={onFetchBoardSensors}
          >
            📡 อ่านค่าจากบอร์ด
          </button>
        )}
      </div>

      <div className="sensor-grid">
        <div className="sensor-item">
          <label htmlFor="sensor-dist">
            Distance (D7/D8): <b>{sensors.distance} cm</b>
          </label>
          <input
            id="sensor-dist"
            type="range"
            min={2}
            max={200}
            value={Math.min(200, sensors.distance)}
            onChange={(e) => onChangeSensor('distance', Number(e.target.value))}
          />
        </div>

        <div className="sensor-item">
          <label htmlFor="sensor-a0">
            Analog (A0): <b>{sensors.a0}</b>
          </label>
          <input
            id="sensor-a0"
            type="range"
            min={0}
            max={1023}
            value={sensors.a0}
            onChange={(e) => onChangeSensor('a0', Number(e.target.value))}
          />
        </div>

        <div className="sensor-item sensor-toggle-row">
          <span>Digital (D0):</span>
          <button
            type="button"
            className={`btn btn-xs ${sensors.d0 === 1 ? 'btn-success' : 'btn-secondary'}`}
            onClick={() => onChangeSensor('d0', sensors.d0 === 1 ? 0 : 1)}
          >
            {sensors.d0 === 1 ? 'HIGH (1)' : 'LOW (0)'}
          </button>
          <span className="key-pill">Key: {lastKey || '-'}</span>
        </div>
      </div>

      {varEntries.length > 0 && (
        <div className="var-watch">
          <span>ตัวแปร:</span>
          {varEntries.map(([name, val]) => (
            <code key={name}>
              {name}={val}
            </code>
          ))}
        </div>
      )}
    </div>
  );
}
