import React from 'react';

export function ArrowsTitleEmblem({ isDark }: { isDark: boolean }) {
  const ink = isDark ? '#F3F4F6' : '#181A1F';
  const accent = isDark ? '#FB7185' : '#E04F3E';
  const muted = isDark ? '#94A3B8' : '#646A75';

  return (
    <svg
      viewBox="0 0 360 104"
      className="w-[290px] sm:w-[340px] h-auto select-none"
      role="img"
      aria-label="Arrows Escape"
    >
      {/* Bespoke geometric bent-arrow insignia */}
      <g fill="none" strokeLinecap="round" strokeLinejoin="round">
        <path
          d="M 18 62 L 18 36 Q 18 22 32 22 L 60 22"
          stroke={ink}
          strokeWidth="6.5"
        />
        <path
          d="M 50 12 L 62 22 L 50 32"
          stroke={ink}
          strokeWidth="6.5"
        />
        <path
          d="M 34 74 L 58 74 Q 70 74 70 62 L 70 46"
          stroke={accent}
          strokeWidth="5.5"
        />
        <path
          d="M 61 54 L 70 44 L 79 54"
          stroke={accent}
          strokeWidth="5.5"
        />
        <circle cx="18" cy="74" r="3.2" fill={muted} />
        <circle cx="34" cy="48" r="3" fill={muted} />
      </g>

      {/* Crisp Swiss typographic wordmark */}
      <text
        x="94"
        y="53"
        fill={ink}
        fontFamily="'Plus Jakarta Sans', sans-serif"
        fontWeight="800"
        fontSize="44"
        letterSpacing="-1.5"
      >
        ARROWS
      </text>
      <text
        x="96"
        y="79"
        fill={muted}
        fontFamily="'JetBrains Mono', monospace"
        fontWeight="600"
        fontSize="13.5"
        letterSpacing="4.6"
      >
        PUZZLE ESCAPE
      </text>
    </svg>
  );
}

export function HeartSocket({
  state,
  isDark,
}: {
  state: 'full' | 'cracked' | 'empty';
  isDark: boolean;
}) {
  const outline = isDark ? '#334155' : '#C8C4B8';
  const fillFull = isDark ? '#FB7185' : '#E04F3E';
  const strokeFull = isDark ? '#881337' : '#991B1B';
  const highlight = isDark ? '#FECDD3' : '#FCA5A5';

  return (
    <svg
      viewBox="0 0 24 24"
      className={`w-6 h-6 transition-transform duration-200 ${
        state === 'cracked' ? 'scale-90' : 'scale-100'
      }`}
      aria-hidden="true"
    >
      {/* Base heart silhouette */}
      <path
        d="M12 20.6C11.7 20.6 11.4 20.5 11.2 20.3C6.1 15.8 3 12.9 3 8.9C3 6.1 5.2 4 7.9 4C9.5 4 11 4.8 12 6.1C13 4.8 14.5 4 16.1 4C18.8 4 21 6.1 21 8.9C21 12.9 17.9 15.8 12.8 20.3C12.6 20.5 12.3 20.6 12 20.6Z"
        fill={state === 'full' ? fillFull : 'none'}
        stroke={state === 'full' ? strokeFull : outline}
        strokeWidth={state === 'full' ? '1.6' : '1.8'}
        strokeLinejoin="round"
      />
      {/* Top highlight when full */}
      {state === 'full' && (
        <path
          d="M6.4 8.2C6.6 6.9 7.5 6.1 8.8 6.1"
          fill="none"
          stroke={highlight}
          strokeWidth="1.7"
          strokeLinecap="round"
        />
      )}
      {/* Fracture line when cracked/lost */}
      {state === 'cracked' && (
        <path
          d="M12.3 6.4 L10.6 10.2 L13.4 12.4 L11.4 17.2"
          fill="none"
          stroke={fillFull}
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
    </svg>
  );
}

export function MasteryStar({ filled, isDark }: { filled: boolean; isDark: boolean }) {
  const fillColor = filled ? '#F59E0B' : 'none';
  const strokeColor = filled ? '#B45309' : isDark ? '#3F4654' : '#CFCBC0';

  return (
    <svg viewBox="0 0 24 24" className="w-5 h-5" aria-hidden="true">
      <path
        d="M12 3.2L14.7 8.7L20.8 9.6L16.4 13.9L17.4 20L12 17.1L6.6 20L7.6 13.9L3.2 9.6L9.3 8.7L12 3.2Z"
        fill={fillColor}
        stroke={strokeColor}
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function ShapeMiniIcon({ shape, className = 'w-4 h-4' }: { shape: string; className?: string }) {
  return (
    <svg viewBox="0 0 20 20" className={className} fill="currentColor" aria-hidden="true">
      {shape === 'heart' && (
        <path d="M10 17.2C9.7 17.2 3 12.1 3 7.5C3 5.1 4.9 3.3 7.1 3.3C8.4 3.3 9.4 4 10 5C10.6 4 11.6 3.3 12.9 3.3C15.1 3.3 17 5.1 17 7.5C17 12.1 10.3 17.2 10 17.2Z" />
      )}
      {shape === 'diamond' && <polygon points="10,2 18,10 10,18 2,10" />}
      {shape === 'cross' && <path d="M7.2 2.5H12.8V7.2H17.5V12.8H12.8V17.5H7.2V12.8H2.5V7.2H7.2V2.5Z" />}
      {shape === 'frame' && (
        <path
          fillRule="evenodd"
          d="M3 3H17V17H3V3ZM6.5 6.5V13.5H13.5V6.5H6.5Z"
        />
      )}
      {shape === 'hourglass' && <polygon points="3,3 17,3 12,10 17,17 3,17 8,10" />}
      {shape === 'star' && (
        <polygon points="10,2 12.4,7.2 18,7.9 13.8,11.7 14.9,17.3 10,14.5 5.1,17.3 6.2,11.7 2,7.9 7.6,7.2" />
      )}
      {(shape === 'square' || shape === 'rect') && (
        <rect x="3.5" y="3.5" width="13" height="13" rx="2.5" />
      )}
    </svg>
  );
}
