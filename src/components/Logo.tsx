import React from 'react';

interface LogoProps {
  compact?: boolean;
}

export const Logo: React.FC<LogoProps> = ({ compact = false }) => {
  return (
    <span className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 select-none">
      <svg
        width="30"
        height="30"
        viewBox="0 0 36 36"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect
          x="1.5"
          y="1.5"
          width="33"
          height="33"
          rx="9"
          fill="#10233F"
          stroke="#19B9E8"
          strokeWidth="1.5"
          strokeOpacity="0.65"
        />
        {/* Subtle AI circuit traces */}
        <path
          d="M7 12H11.5L13.5 10M29 24H24.5L22.5 26M7 24H10.5M29 12H25.5"
          stroke="#19B9E8"
          strokeWidth="1.35"
          strokeLinecap="round"
          strokeOpacity="0.55"
        />
        <circle cx="6.5" cy="12" r="1.4" fill="#19B9E8" />
        <circle cx="29.5" cy="24" r="1.4" fill="#19B9E8" />
        {/* Primary lightning bolt */}
        <path
          d="M19.8 7.5L11.8 19.2H17.8L16.2 28.5L24.2 16.8H18.2L19.8 7.5Z"
          fill="#19B9E8"
          stroke="#E0F7FE"
          strokeWidth="0.9"
          strokeLinejoin="round"
        />
      </svg>
      {!compact && (
        <span className="font-display text-[17px] font-bold tracking-tight text-[var(--text-primary)] whitespace-nowrap shrink-0">
          PowerLoss <span className="text-[var(--accent-cyan)]">AI</span>
        </span>
      )}
    </span>
  );
};
