import React from 'react';

export default function CalibrationTab({
  calibration,
  onChangeCalibration,
  onSyncCmFromMeter,
  onSaveConfigToBoard,
  onTestCalibration,
  onEmergencyStop,
}) {
  const degMs = ((Number(calibration.turn) || 600) / 90).toFixed(2);

  return (
    <div className="tab-content active">
      <div className="cal-section">
        <h4>⚙️ ตั้งค่าเทียบเวลาการเคลื่อนที่ (Calibration)</h4>
        <p className="cal-description">
          ปรับค่าเวลาให้ตรงกับพื้นจริง โดยกดปุ่ม &quot;ทดสอบ&quot; เพื่อให้หุ่นยนต์วิ่งตามเวลาที่ตั้ง แล้วปรับจนได้ระยะที่ถูกต้อง
        </p>

        <div className="cal-grid">
          <div className="cal-card">
            <label htmlFor="cal-meter">เดินหน้า 1 เมตร = กี่ ms?</label>
            <div className="cal-input-row">
              <input
                id="cal-meter"
                type="number"
                value={calibration.meter}
                min={100}
                step={100}
                onChange={(e) => onChangeCalibration('meter', e.target.value)}
              />
              <span className="cal-unit">ms</span>
            </div>
            <div className="cal-hint">ค่าเริ่มต้น: 1500ms (ปรับตามพื้นผิวจริง)</div>
          </div>

          <div className="cal-card">
            <label htmlFor="cal-cm">เดินหน้า 1 เซนติเมตร = กี่ ms?</label>
            <div className="cal-input-row">
              <input
                id="cal-cm"
                type="number"
                value={calibration.cm}
                min={1}
                step={1}
                onChange={(e) => onChangeCalibration('cm', e.target.value)}
              />
              <span className="cal-unit">ms</span>
            </div>
            <div className="cal-hint">ค่าเริ่มต้น: 15ms (= 1500ms / 100cm)</div>
          </div>

          <div className="cal-card">
            <label htmlFor="cal-turn">เลี้ยว 90 องศา = กี่ ms?</label>
            <div className="cal-input-row">
              <input
                id="cal-turn"
                type="number"
                value={calibration.turn}
                min={100}
                step={50}
                onChange={(e) => onChangeCalibration('turn', e.target.value)}
              />
              <span className="cal-unit">ms</span>
            </div>
            <div className="cal-hint">ค่าเริ่มต้น: 600ms</div>
          </div>

          <div className="cal-card">
            <label htmlFor="cal-deg">เลี้ยว 1 องศา = กี่ ms?</label>
            <div className="cal-input-row">
              <input
                id="cal-deg"
                type="number"
                value={degMs}
                readOnly
                className="cal-readonly"
              />
              <span className="cal-unit">ms (คำนวณอัตโนมัติ)</span>
            </div>
            <div className="cal-hint">= cal_turn90 / 90</div>
          </div>
        </div>

        <div className="cal-test-row">
          <button
            type="button"
            className="btn btn-warning"
            onClick={() => onTestCalibration('FORWARD', Number(calibration.meter) || 1500)}
          >
            🔬 ทดสอบ เดินหน้า 1 เมตร
          </button>
          <button
            type="button"
            className="btn btn-warning"
            onClick={() => onTestCalibration('FORWARD', Number(calibration.cm) || 15)}
          >
            🔬 ทดสอบ เดินหน้า 1 ซม.
          </button>
          <button
            type="button"
            className="btn btn-warning"
            onClick={() => onTestCalibration('RIGHT', Number(calibration.turn) || 600)}
          >
            🔬 ทดสอบ เลี้ยวขวา 90°
          </button>
          <button type="button" className="btn btn-danger" onClick={onEmergencyStop}>
            🛑 STOP
          </button>
        </div>

        <div className="cal-sync-row" style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-secondary" onClick={onSyncCmFromMeter}>
            🔄 คำนวณ cm อัตโนมัติจากค่า 1 เมตร
          </button>
          <button type="button" className="btn btn-primary" onClick={onSaveConfigToBoard}>
            💾 บันทึกค่าลงบอร์ด (config.json)
          </button>
        </div>
      </div>
    </div>
  );
}
