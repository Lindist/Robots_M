import React, { useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Lightbulb, Square } from 'lucide-react';
import { KEY_ACTION_MAP } from '../constants/robot';
import DPadButton from './DPadButton';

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
    <div className="flex flex-col gap-2.5">
      <div className="flex items-center justify-between rounded-lg border border-[#233150] bg-[#0d1424] px-3 py-2 text-sm text-slate-400">
        <label htmlFor="hold-mode-toggle" className="cursor-pointer">
          โหมดกดค้าง (ปล่อย = หยุด):
        </label>
        <input
          id="hold-mode-toggle"
          type="checkbox"
          checked={holdMode}
          onChange={(e) => onHoldModeChange(e.target.checked)}
          className="h-4 w-4 cursor-pointer accent-sky-400"
        />
      </div>

      <div className="my-2.5 flex flex-col items-center gap-2.5">
        <div className="flex gap-2.5">
          <DPadButton
            action="FORWARD"
            icon={ArrowUp}
            label="เดินหน้า"
            isPressed={pressedAction === 'FORWARD'}
            holdMode={holdMode}
            onPress={handlePress}
            onRelease={handleRelease}
          />
        </div>
        <div className="flex gap-2.5">
          <DPadButton
            action="LEFT"
            icon={ArrowLeft}
            label="ซ้าย"
            isPressed={pressedAction === 'LEFT'}
            holdMode={holdMode}
            onPress={handlePress}
            onRelease={handleRelease}
          />
          <DPadButton
            action="STOP"
            icon={Square}
            label="หยุด"
            isStop
            isPressed={pressedAction === 'STOP'}
            holdMode={holdMode}
            onPress={handlePress}
            onRelease={handleRelease}
          />
          <DPadButton
            action="RIGHT"
            icon={ArrowRight}
            label="ขวา"
            isPressed={pressedAction === 'RIGHT'}
            holdMode={holdMode}
            onPress={handlePress}
            onRelease={handleRelease}
          />
        </div>
        <div className="flex gap-2.5">
          <DPadButton
            action="BACKWARD"
            icon={ArrowDown}
            label="ถอยหลัง"
            isPressed={pressedAction === 'BACKWARD'}
            holdMode={holdMode}
            onPress={handlePress}
            onRelease={handleRelease}
          />
        </div>
      </div>

      <div className="flex items-center gap-2 rounded-md border-l-3 border-sky-400 bg-sky-400/5 px-2.5 py-2 text-xs leading-relaxed text-slate-400">
        <Lightbulb className="h-4 w-4 shrink-0 text-amber-400" />
        <span>
          ใช้คีย์ <code className="rounded bg-slate-800 px-1 py-0.5 font-mono text-sky-400">W</code>{' '}
          <code className="rounded bg-slate-800 px-1 py-0.5 font-mono text-sky-400">A</code>{' '}
          <code className="rounded bg-slate-800 px-1 py-0.5 font-mono text-sky-400">S</code>{' '}
          <code className="rounded bg-slate-800 px-1 py-0.5 font-mono text-sky-400">D</code> หรือปุ่มลูกศร |{' '}
          <code className="rounded bg-slate-800 px-1 py-0.5 font-mono text-sky-400">Spacebar</code> = หยุด | โหมดกดค้าง
          (ปล่อย = หยุด)
        </span>
      </div>
    </div>
  );
}
