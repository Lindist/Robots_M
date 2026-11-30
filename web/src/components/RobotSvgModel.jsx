import React from 'react';

const VISUAL_STATE_MAP = {
  FORWARD: {
    leftWheel: 'active-fwd',
    leftTread: 'tread-active-fwd',
    rightWheel: 'active-fwd',
    rightTread: 'tread-active-fwd',
    caster: '',
    arrow: 'fwd',
  },
  BACKWARD: {
    leftWheel: 'active-rev',
    leftTread: 'tread-active-rev',
    rightWheel: 'active-rev',
    rightTread: 'tread-active-rev',
    caster: '',
    arrow: 'rev',
  },
  LEFT: {
    leftWheel: 'active-rev',
    leftTread: 'tread-active-rev',
    rightWheel: 'active-fwd',
    rightTread: 'tread-active-fwd',
    caster: 'turning-left',
    arrow: 'left',
  },
  RIGHT: {
    leftWheel: 'active-fwd',
    leftTread: 'tread-active-fwd',
    rightWheel: 'active-rev',
    rightTread: 'tread-active-rev',
    caster: 'turning-right',
    arrow: 'right',
  },
  STOP: {
    leftWheel: '',
    leftTread: '',
    rightWheel: '',
    rightTread: '',
    caster: '',
    arrow: '',
  },
};

export default function RobotSvgModel({ action }) {
  const visuals = VISUAL_STATE_MAP[action] || VISUAL_STATE_MAP.STOP;

  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[#233150] bg-[#0c1220] p-2.5">
      <svg
        id="robot-svg"
        viewBox="0 0 300 320"
        xmlns="http://www.w3.org/2000/svg"
        className="h-auto w-full max-w-[260px] drop-shadow-[0_6px_20px_rgba(0,0,0,0.6)]"
      >
        <defs>
          <pattern id="grid" width="20" height="20" patternUnits="userSpaceOnUse">
            <path d="M 20 0 L 0 0 0 20" fill="none" stroke="#1f293d" strokeWidth="0.5" />
          </pattern>
          <linearGradient id="wG" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#1e293b" />
            <stop offset="50%" stopColor="#334155" />
            <stop offset="100%" stopColor="#0f172a" />
          </linearGradient>
          <radialGradient id="bG" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#1e293b" />
            <stop offset="85%" stopColor="#0f172a" />
            <stop offset="100%" stopColor="#38bdf8" />
          </radialGradient>
        </defs>

        <rect width="300" height="320" fill="url(#grid)" rx="12" opacity="0.4" />
        <text x="150" y="20" fill="#38bdf8" fontSize="11" fontWeight="600" textAnchor="middle">
          ด้านหน้า
        </text>
        <text x="150" y="310" fill="#64748b" fontSize="10" textAnchor="middle">
          ด้านหลัง
        </text>

        <g className={`arrow-indicator ${visuals.arrow === 'fwd' ? 'visible' : ''}`}>
          <path d="M 150 40 L 140 55 L 160 55 Z" fill="#38bdf8" />
          <path d="M 150 30 L 135 50 L 165 50 Z" fill="#38bdf8" opacity="0.5" />
        </g>
        <g className={`arrow-indicator ${visuals.arrow === 'rev' ? 'visible' : ''}`}>
          <path d="M 150 280 L 140 265 L 160 265 Z" fill="#f43f5e" />
          <path d="M 150 290 L 135 270 L 165 270 Z" fill="#f43f5e" opacity="0.5" />
        </g>
        <g className={`arrow-indicator ${visuals.arrow === 'left' ? 'visible' : ''}`}>
          <path d="M 25 120 L 40 110 L 40 130 Z" fill="#38bdf8" />
        </g>
        <g className={`arrow-indicator ${visuals.arrow === 'right' ? 'visible' : ''}`}>
          <path d="M 275 120 L 260 110 L 260 130 Z" fill="#38bdf8" />
        </g>

        <circle cx="150" cy="160" r="85" fill="url(#bG)" stroke="#64748b" strokeWidth="2" />
        <text x="150" y="165" fill="#f8fafc" fontSize="16" fontWeight="600" textAnchor="middle">
          หุ่นยนต์
        </text>

        <g className={`caster ${visuals.caster}`}>
          <polygon points="150,265 110,205 190,205" fill="#1e293b" stroke="#94a3b8" strokeWidth="2" />
          <circle cx="150" cy="235" r="14" fill="#475569" stroke="#cbd5e1" strokeWidth="1.5" />
          <text x="150" y="232" fill="#fff" fontSize="11" fontWeight="600" textAnchor="middle">
            ล้อ
          </text>
          <text x="150" y="246" fill="#fff" fontSize="11" fontWeight="600" textAnchor="middle">
            อิสระ
          </text>
        </g>

        <g className="wheel">
          <ellipse
            cx="55"
            cy="120"
            rx="35"
            ry="50"
            fill="url(#wG)"
            stroke="#94a3b8"
            strokeWidth="2.5"
            className={`wheel ${visuals.leftWheel}`}
          />
          <ellipse
            className={`tread-lines ${visuals.leftTread}`}
            cx="55"
            cy="120"
            rx="28"
            ry="42"
            fill="none"
            stroke="#64748b"
            strokeWidth="2"
          />
          <circle cx="55" cy="120" r="10" fill="#0f172a" stroke="#cbd5e1" strokeWidth="1.5" />
          <text x="55" y="125" fill="#f8fafc" fontSize="14" fontWeight="600" textAnchor="middle">
            ล้อ 1
          </text>
        </g>

        <g className="wheel">
          <ellipse
            cx="245"
            cy="120"
            rx="35"
            ry="50"
            fill="url(#wG)"
            stroke="#94a3b8"
            strokeWidth="2.5"
            className={`wheel ${visuals.rightWheel}`}
          />
          <ellipse
            className={`tread-lines ${visuals.rightTread}`}
            cx="245"
            cy="120"
            rx="28"
            ry="42"
            fill="none"
            stroke="#64748b"
            strokeWidth="2"
          />
          <circle cx="245" cy="120" r="10" fill="#0f172a" stroke="#cbd5e1" strokeWidth="1.5" />
          <text x="245" y="125" fill="#f8fafc" fontSize="14" fontWeight="600" textAnchor="middle">
            ล้อ 2
          </text>
        </g>
      </svg>
    </div>
  );
}
