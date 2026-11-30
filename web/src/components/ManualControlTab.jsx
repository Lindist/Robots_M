import React, { useEffect, useRef, useState } from 'react';
import { KEY_ACTION_MAP } from '../constants/robot';

function DPadButton({ action, icon, label, isStop = false, isPressed, holdMode, onPress, onRelease }) {
  const handleStart = (e) => {
    if (e.type === 'touchstart') e.preventDefault();
    onPress(action);
  };

  const handleEnd = (e) => {
    if (e.type === 'touchend') e.preventDefault();
    if (!isStop && holdMode && isPressed) {
      onRelease();
    }
  };

  return (
    <button
      type="button"
      className={`ctrl-btn ${isStop ? 'ctrl-btn-stop' : ''} ${isPressed ? 'pressed' : ''}`}
      onMouseDown={handleStart}
      onMouseUp={handleEnd}
      onMouseLeave={handleEnd}
      onTouchStart={handleStart}
      onTouchEnd={handleEnd}
    >
      {icon}
      <span>{label}</span>
    </button>
  );
}

export default function ManualControlTab({ holdMode, onHoldModeChange, onSendCommand }) {
  const [pressedAction, setPressedAction] = useState(null);
  const activeKeyRef = useRef(null);

  const handlePress = (action) => {
    setPressedAction(action);
    onSendCommand(action);
  };

  const handleRelease = () => {
    setPressedAction(null);
    onSendCommand('STOP');
  };

  useEffect(() => {
    const onKeyDown = (e) => {
      if (['INPUT', 'TEXTAREA'].includes(e.target.tagName)) return;
      const action = KEY_ACTION_MAP[e.code];
      if (!action || activeKeyRef.current === e.code) return;

      e.preventDefault();
      activeKeyRef.current = e.code;
      setPressedAction(action);
      onSendCommand(action);
    };

    const onKeyUp = (e) => {
      if (['INPUT', 'TEXTAREA'].includes(e.target.tagName)) return;
      if (activeKeyRef.current !== e.code) return;

      const action = KEY_ACTION_MAP[e.code];
      activeKeyRef.current = null;
      setPressedAction(null);
      if (holdMode && action !== 'STOP') {
        onSendCommand('STOP');
      }
    };

    const onBlur = () => {
      if (activeKeyRef.current) {
        const action = KEY_ACTION_MAP[activeKeyRef.current];
        activeKeyRef.current = null;
        setPressedAction(null);
        if (holdMode && action !== 'STOP') {
          onSendCommand('STOP');
        }
      }
    };

    window.addEventListener('keydown', onKeyDown, { capture: true });
    window.addEventListener('keyup', onKeyUp, { capture: true });
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown, { capture: true });
      window.removeEventListener('keyup', onKeyUp, { capture: true });
      window.removeEventListener('blur', onBlur);
    };
  }, [holdMode, onSendCommand]);

  return (
    <div className="tab-content active">
      <div className="hold-mode-row">
        <label htmlFor="hold-mode-toggle">โหมดกดค้าง (ปล่อย = หยุด):</label>
        <input
          id="hold-mode-toggle"
          type="checkbox"
          checked={holdMode}
          onChange={(e) => onHoldModeChange(e.target.checked)}
        />
      </div>

      <div className="d-pad-container">
        <div className="d-pad-row">
          <DPadButton
            action="FORWARD"
            icon="▲"
            label="เดินหน้า"
            isPressed={pressedAction === 'FORWARD'}
            holdMode={holdMode}
            onPress={handlePress}
            onRelease={handleRelease}
          />
        </div>
        <div className="d-pad-row">
          <DPadButton
            action="LEFT"
            icon="◄"
            label="ซ้าย"
            isPressed={pressedAction === 'LEFT'}
            holdMode={holdMode}
            onPress={handlePress}
            onRelease={handleRelease}
          />
          <DPadButton
            action="STOP"
            icon="■"
            label="หยุด"
            isStop
            isPressed={pressedAction === 'STOP'}
            holdMode={holdMode}
            onPress={handlePress}
            onRelease={handleRelease}
          />
          <DPadButton
            action="RIGHT"
            icon="►"
            label="ขวา"
            isPressed={pressedAction === 'RIGHT'}
            holdMode={holdMode}
            onPress={handlePress}
            onRelease={handleRelease}
          />
        </div>
        <div className="d-pad-row">
          <DPadButton
            action="BACKWARD"
            icon="▼"
            label="ถอยหลัง"
            isPressed={pressedAction === 'BACKWARD'}
            holdMode={holdMode}
            onPress={handlePress}
            onRelease={handleRelease}
          />
        </div>
      </div>

      <div className="cheatsheet">
        💡 ใช้คีย์ <code>W</code> <code>A</code> <code>S</code> <code>D</code> หรือปุ่มลูกศร |{' '}
        <code>Spacebar</code> = หยุด | โหมดกดค้าง (ปล่อย = หยุด)
      </div>
    </div>
  );
}
