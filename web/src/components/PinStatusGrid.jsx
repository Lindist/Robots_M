import React from 'react';
import { PIN_LIST } from '../constants/robot';

export default function PinStatusGrid({ pins }) {
  return (
    <div className="grid grid-cols-4 gap-1.5">
      {PIN_LIST.map(({ key, label }) => {
        const isActive = pins[key] === 1;
        return (
          <div
            key={key}
            className={`rounded-md border px-1 py-1.5 text-center transition ${
              isActive
                ? 'border-emerald-500 bg-emerald-500/15'
                : 'border-[#233150] bg-[#0d1424]'
            }`}
          >
            <div className="font-mono text-[0.7rem] text-slate-400">{label}</div>
            <div className={`font-mono text-xs font-bold ${isActive ? 'text-emerald-400' : 'text-slate-500'}`}>
              {isActive ? '1 (ON)' : '0'}
            </div>
          </div>
        );
      })}
    </div>
  );
}
