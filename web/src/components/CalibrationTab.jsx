import React from 'react';
import { FlaskConical, OctagonAlert, RefreshCw, Save, SlidersHorizontal } from 'lucide-react';
import CalibrationFieldCard from './CalibrationFieldCard';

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
    <div className="flex flex-col gap-2.5">
      <div className="rounded-xl border border-[#233150] bg-[#0d1424] p-3">
        <h4 className="mb-2 flex items-center gap-1.5 text-sm font-semibold text-sky-400">
          <SlidersHorizontal className="h-4 w-4" />
          ตั้งค่าเทียบเวลาการเคลื่อนที่ (Calibration)
        </h4>
        <p className="mb-3 text-xs text-slate-400">
          ปรับค่าเวลาให้ตรงกับพื้นจริง โดยกดปุ่ม &quot;ทดสอบ&quot; เพื่อให้หุ่นยนต์วิ่งตามเวลาที่ตั้ง แล้วปรับจนได้ระยะที่ถูกต้อง
        </p>

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          <CalibrationFieldCard
            id="cal-meter"
            label="เดินหน้า 1 เมตร = กี่ ms?"
            value={calibration.meter}
            min={100}
            step={100}
            unit="ms"
            hint="ค่าเริ่มต้น: 1500ms (ปรับตามพื้นผิวจริง)"
            onChange={(e) => onChangeCalibration('meter', e.target.value)}
          />

          <CalibrationFieldCard
            id="cal-cm"
            label="เดินหน้า 1 เซนติเมตร = กี่ ms?"
            value={calibration.cm}
            min={1}
            step={1}
            unit="ms"
            hint="ค่าเริ่มต้น: 15ms (= 1500ms / 100cm)"
            onChange={(e) => onChangeCalibration('cm', e.target.value)}
          />

          <CalibrationFieldCard
            id="cal-turn"
            label="เลี้ยว 90 องศา = กี่ ms?"
            value={calibration.turn}
            min={100}
            step={50}
            unit="ms"
            hint="ค่าเริ่มต้น: 600ms"
            onChange={(e) => onChangeCalibration('turn', e.target.value)}
          />

          <CalibrationFieldCard
            id="cal-deg"
            label="เลี้ยว 1 องศา = กี่ ms?"
            value={degMs}
            readOnly
            unit="ms (คำนวณอัตโนมัติ)"
            hint="= cal_turn90 / 90"
          />
        </div>

        <div className="mt-2.5 flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => onTestCalibration('FORWARD', Number(calibration.meter) || 1500)}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-amber-700"
          >
            <FlaskConical className="h-3.5 w-3.5" />
            ทดสอบ เดินหน้า 1 เมตร
          </button>
          <button
            type="button"
            onClick={() => onTestCalibration('FORWARD', Number(calibration.cm) || 15)}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-amber-700"
          >
            <FlaskConical className="h-3.5 w-3.5" />
            ทดสอบ เดินหน้า 1 ซม.
          </button>
          <button
            type="button"
            onClick={() => onTestCalibration('RIGHT', Number(calibration.turn) || 600)}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-amber-700"
          >
            <FlaskConical className="h-3.5 w-3.5" />
            ทดสอบ เลี้ยวขวา 90°
          </button>
          <button
            type="button"
            onClick={onEmergencyStop}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-red-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-red-700"
          >
            <OctagonAlert className="h-3.5 w-3.5" />
            STOP
          </button>
        </div>

        <div className="mt-2.5 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={onSyncCmFromMeter}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-slate-700 px-3 py-1.5 text-xs font-semibold text-slate-100 transition hover:bg-slate-600"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            คำนวณ cm อัตโนมัติจากค่า 1 เมตร
          </button>
          <button
            type="button"
            onClick={onSaveConfigToBoard}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-blue-700"
          >
            <Save className="h-3.5 w-3.5" />
            บันทึกค่าลงบอร์ด (config.json)
          </button>
        </div>
      </div>
    </div>
  );
}
