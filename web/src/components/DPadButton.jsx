import React from 'react';

export default function DPadButton({
  action,
  icon: Icon,
  label,
  isStop = false,
  isPressed,
  holdMode,
  onPress,
  onRelease,
}) {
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

  const baseClass = isStop
    ? isPressed
      ? 'border-red-500 bg-red-600 text-white shadow-[0_0_15px_rgba(239,68,68,0.45)]'
      : 'border-red-900 bg-red-950 text-red-400 hover:bg-red-900/60'
    : isPressed
      ? 'border-sky-400 bg-sky-600 text-white shadow-[0_0_15px_rgba(56,189,248,0.35)]'
      : 'border-slate-700 bg-slate-800 text-slate-100 hover:border-slate-500';

  return (
    <button
      type="button"
      onMouseDown={handleStart}
      onMouseUp={handleEnd}
      onMouseLeave={handleEnd}
      onTouchStart={handleStart}
      onTouchEnd={handleEnd}
      className={`flex h-[68px] w-[68px] cursor-pointer touch-manipulation flex-col items-center justify-center rounded-2xl border-2 transition active:scale-95 ${baseClass}`}
    >
      <Icon className="h-5 w-5" />
      <span className="mt-1 text-[0.65rem] font-semibold text-slate-300">{label}</span>
    </button>
  );
}
