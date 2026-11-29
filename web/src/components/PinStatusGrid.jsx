import React from 'react';
import { PIN_LIST } from '../constants/robot';

export default function PinStatusGrid({ pins }) {
  return (
    <div className="pin-grid">
      {PIN_LIST.map(({ key, label }) => {
        const isActive = pins[key] === 1;
        return (
          <div key={key} className={`pin-card ${isActive ? 'active' : ''}`}>
            <div className="pin-name">{label}</div>
            <div className="pin-state">{isActive ? '1 (ON)' : '0'}</div>
          </div>
        );
      })}
    </div>
  );
}
