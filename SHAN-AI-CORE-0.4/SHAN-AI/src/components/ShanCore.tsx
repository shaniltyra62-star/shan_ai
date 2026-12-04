import React from 'react';

export type CoreState = 'idle' | 'listening' | 'processing' | 'speaking';

interface ShanCoreProps {
  state?: CoreState;
  size?: 'md' | 'lg' | 'xl';
  onClick?: () => void;
  label?: string;
  reducedMotion?: boolean;
}

export const ShanCore: React.FC<ShanCoreProps> = ({
  state = 'idle',
  size = 'lg',
  onClick,
  label,
  reducedMotion = false,
}) => {
  const dimensions =
    size === 'xl'
      ? 'w-56 h-56 sm:w-64 sm:h-64'
      : size === 'lg'
        ? 'w-44 h-44 sm:w-52 sm:h-52'
        : 'w-32 h-32';

  const ringColor =
    state === 'listening'
      ? '#22d3ee'
      : state === 'processing'
        ? '#38bdf8'
        : state === 'speaking'
          ? '#67e8f9'
          : '#0ea5e9';

  const coreGlow =
    state === 'listening'
      ? 'shadow-[0_0_55px_rgba(34,211,238,0.42)]'
      : state === 'processing'
        ? 'shadow-[0_0_55px_rgba(56,189,248,0.45)]'
        : state === 'speaking'
          ? 'shadow-[0_0_65px_rgba(103,232,249,0.5)]'
          : 'shadow-[0_0_40px_rgba(14,165,233,0.28)]';

  const stateCaption =
    label ||
    (state === 'listening'
      ? 'Listening'
      : state === 'processing'
        ? 'Processing'
        : state === 'speaking'
          ? 'Speaking'
          : 'Standby');

  return (
    <div className="relative flex flex-col items-center justify-center select-none">
      <button
        type="button"
        onClick={onClick}
        aria-label={`SHAN AI Core — ${stateCaption}`}
        className={`relative ${dimensions} rounded-full flex items-center justify-center focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-cyan-400 transition-transform duration-200 hover:scale-[1.02] active:scale-[0.98] cursor-pointer`}
      >
        {/* Outer subtle aura */}
        <div
          className={`absolute inset-2 rounded-full bg-radial from-cyan-400/20 via-sky-500/10 to-transparent transition-shadow duration-300 ${coreGlow}`}
        />

        {/* Concentric JARVIS SVG Geometry */}
        <svg viewBox="0 0 240 240" className="w-full h-full overflow-visible" aria-hidden="true">
          <defs>
            <radialGradient id="shanCoreGrad" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#e0f2fe" stopOpacity="0.95" />
              <stop offset="35%" stopColor="#22d3ee" stopOpacity="0.72" />
              <stop offset="72%" stopColor="#0284c7" stopOpacity="0.28" />
              <stop offset="100%" stopColor="#04070f" stopOpacity="0" />
            </radialGradient>
          </defs>

          {/* Outer segmented telemetry ring */}
          <g
            className={reducedMotion ? '' : state === 'processing' ? 'shan-ring-fast origin-center' : 'shan-ring-cw origin-center'}
            style={{ transformOrigin: '120px 120px' }}
          >
            <circle
              cx="120"
              cy="120"
              r="108"
              fill="none"
              stroke={ringColor}
              strokeOpacity="0.24"
              strokeWidth="1"
              strokeDasharray="18 10 6 10"
            />
            <circle
              cx="120"
              cy="120"
              r="101"
              fill="none"
              stroke={ringColor}
              strokeOpacity="0.45"
              strokeWidth="1.5"
              strokeDasharray="48 160"
              strokeLinecap="round"
            />
          </g>

          {/* Mid counter-rotating precision arc */}
          <g
            className={reducedMotion ? '' : 'shan-ring-ccw origin-center'}
            style={{ transformOrigin: '120px 120px' }}
          >
            <circle
              cx="120"
              cy="120"
              r="86"
              fill="none"
              stroke="#38bdf8"
              strokeOpacity="0.35"
              strokeWidth="1.25"
              strokeDasharray="4 8"
            />
            <circle
              cx="120"
              cy="120"
              r="76"
              fill="none"
              stroke={ringColor}
              strokeOpacity="0.72"
              strokeWidth="2"
              strokeDasharray="70 110 30 110"
              strokeLinecap="round"
            />
          </g>

          {/* Inner structural aperture */}
          <g
            className={reducedMotion ? '' : 'shan-ring-cw origin-center'}
            style={{ transformOrigin: '120px 120px' }}
          >
            <circle
              cx="120"
              cy="120"
              r="58"
              fill="none"
              stroke="#7dd3fc"
              strokeOpacity="0.5"
              strokeWidth="1"
              strokeDasharray="24 14"
            />
          </g>

          {/* Glowing Core Nucleus */}
          <g
            className={reducedMotion ? '' : 'shan-core-breathe origin-center'}
            style={{ transformOrigin: '120px 120px' }}
          >
            <circle cx="120" cy="120" r="46" fill="url(#shanCoreGrad)" />
            <circle
              cx="120"
              cy="120"
              r="30"
              fill="none"
              stroke="#bae6fd"
              strokeOpacity="0.85"
              strokeWidth="1.5"
            />
            <circle cx="120" cy="120" r="10" fill="#e0f2fe" fillOpacity="0.95" />
          </g>
        </svg>
      </button>

      <div className="mt-2 flex items-center gap-2 text-xs font-mono tracking-wider text-cyan-300/90 tabular-nums">
        <span>SHAN CORE</span>
        <span aria-hidden="true" className="text-slate-600">/</span>
        <span>{stateCaption}</span>
      </div>
    </div>
  );
};
