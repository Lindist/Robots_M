import React from 'react';

export default function ScriptProgressBar({ visible, text, percent }) {
  if (!visible) return null;

  return (
    <div className="script-progress">
      <div className="progress-label">
        <span>{text}</span>
      </div>
      <div className="progress-bar-track">
        <div className="progress-bar-fill" style={{ width: `${percent}%` }} />
      </div>
    </div>
  );
}
