import React from 'react';

export default function CalibrationFieldCard({
  id,
  label,
  value,
  unit,
  hint,
  min,
  step,
  readOnly = false,
  onChange,
}) {
  return (
    <div className="flex flex-col gap-1.5 rounded-xl border border-[#233150] bg-[#151d30] p-2.5">
      <label htmlFor={id} className="text-xs text-slate-400">
        {label}
      </label>
      <div className="flex items-center gap-1.5">
        <input
          id={id}
          type="number"
          value={value}
          min={min}
          step={step}
          readOnly={readOnly}
          onChange={onChange}
          className={`w-20 rounded-md border border-slate-700 bg-[#0d1424] px-2 py-1 text-right font-mono text-sm outline-none focus:border-sky-400 ${
            readOnly ? 'text-slate-400' : 'text-white'
          }`}
        />
        <span className="text-xs text-slate-400">{unit}</span>
      </div>
      <div className="text-[0.7rem] text-slate-500">{hint}</div>
    </div>
  );
}
