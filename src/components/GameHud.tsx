import React from 'react';
import {
  Compass,
  Lightbulb,
  Moon,
  Pause,
  RotateCcw,
  Sun,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { MAX_HEARTS } from '../game/engine';
import type { LevelBoard, ThemeMode } from '../game/types';
import { HeartSocket } from './GameSvgIcons';

interface GameHudProps {
  board: LevelBoard;
  remainingArrows: number;
  totalArrows: number;
  heartsRemaining: number;
  justLostHeartIndex: number | null;
  theme: ThemeMode;
  muted: boolean;
  showSightlines: boolean;
  onHint: () => void;
  onRestart: () => void;
  onToggleTheme: () => void;
  onToggleMute: () => void;
  onToggleSightlines: () => void;
  onPause: () => void;
  onOpenLevels: () => void;
}

export const GameHud: React.FC<GameHudProps> = ({
  board,
  remainingArrows,
  totalArrows,
  heartsRemaining,
  justLostHeartIndex,
  theme,
  muted,
  showSightlines,
  onHint,
  onRestart,
  onToggleTheme,
  onToggleMute,
  onToggleSightlines,
  onPause,
  onOpenLevels,
}) => {
  const isDark = theme === 'dark';

  const iconBtnClass =
    'w-9 h-9 sm:w-10 sm:h-10 shrink-0 flex items-center justify-center rounded-xl border transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-500 ' +
    (isDark
      ? 'bg-[#1B1F26] border-[#2C323E] text-slate-200 hover:bg-[#252B36] active:scale-95'
      : 'bg-white border-[#E4E1D8] text-[#181A1F] hover:bg-[#F0EEE8] active:scale-95');

  const activeToggleClass = isDark
    ? 'bg-teal-500/20 border-teal-400/50 text-teal-300'
    : 'bg-teal-50 border-teal-300 text-teal-800';

  const cleared = totalArrows - remainingArrows;

  return (
    <div className="fixed inset-0 pointer-events-none z-10 flex flex-col justify-between p-3 sm:p-5">
      {/* Unified Perimeter Top HUD Dock (solid world-matched surfaces, zero backdrop-blur) */}
      <div className="w-full max-w-5xl mx-auto flex items-center justify-between gap-1.5 sm:gap-4 min-w-0">
        {/* Left: Level Identity & Remaining Counter */}
        <button
          type="button"
          tabIndex={-1}
          onClick={(e) => {
            e.currentTarget.blur();
            onOpenLevels();
          }}
          aria-label={`Level ${board.id} ${board.name}, open level selector`}
          className={`pointer-events-auto min-w-0 flex items-center gap-2.5 sm:gap-3 px-2.5 sm:px-3.5 py-2 rounded-2xl border text-left transition-colors duration-150 ${
            isDark
              ? 'bg-[#1B1F26] border-[#2C323E] hover:bg-[#242A34] text-slate-100'
              : 'bg-white border-[#E4E1D8] hover:bg-[#FAF9F6] text-[#181A1F]'
          }`}
        >
          <div className="flex flex-col leading-none min-w-0">
            <span
              className={`text-[10px] font-mono-tabular font-semibold tracking-wider uppercase ${
                isDark ? 'text-slate-400' : 'text-[#6E727B]'
              }`}
            >
              {board.id >= 1000 ? 'Custom' : `Level ${board.id}`}
            </span>
            <span className="text-xs sm:text-base font-bold tracking-tight whitespace-nowrap truncate max-w-[92px] sm:max-w-none mt-0.5">
              {board.name}
            </span>
          </div>
          <div
            className={`hidden sm:flex flex-col items-end pl-3 border-l leading-none ${
              isDark ? 'border-[#2C323E]' : 'border-[#EAE7DF]'
            }`}
          >
            <span
              className={`text-[10px] font-mono-tabular uppercase tracking-wider ${
                isDark ? 'text-slate-400' : 'text-[#6E727B]'
              }`}
            >
              Cleared
            </span>
            <span
              data-testid="hud-arrows-count"
              className="text-sm font-mono-tabular font-bold mt-0.5"
            >
              {cleared}/{totalArrows}
            </span>
          </div>
        </button>

        {/* Center: Heart Vitality Sockets */}
        <div
          data-testid="hud-hearts"
          data-hearts={heartsRemaining}
          aria-label={`${heartsRemaining} of ${MAX_HEARTS} hearts remaining`}
          className={`pointer-events-auto shrink-0 flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-3.5 py-2 rounded-2xl border ${
            isDark
              ? 'bg-[#1B1F26] border-[#2C323E]'
              : 'bg-white border-[#E4E1D8]'
          }`}
        >
          {Array.from({ length: MAX_HEARTS }).map((_, idx) => {
            const state =
              idx < heartsRemaining
                ? 'full'
                : idx === justLostHeartIndex
                  ? 'cracked'
                  : 'empty';
            return <HeartSocket key={idx} state={state} isDark={isDark} />;
          })}
          <span
            className={`hidden sm:inline ml-1 text-xs font-mono-tabular font-semibold ${
              isDark ? 'text-slate-300' : 'text-[#4B505B]'
            }`}
          >
            {heartsRemaining}/{MAX_HEARTS}
          </span>
        </div>

        {/* Right: Utility Controls */}
        <div className="pointer-events-auto shrink-0 flex items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onHint();
            }}
            aria-label="Hint"
            title="Show escapable arrow (H)"
            className={iconBtnClass}
          >
            <Lightbulb className="w-[18px] h-[18px]" />
          </button>

          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleSightlines();
            }}
            aria-label={showSightlines ? 'Hide guide lines' : 'Show guide lines'}
            aria-pressed={showSightlines}
            title="Toggle path guide (G)"
            className={`${iconBtnClass} ${showSightlines ? activeToggleClass : ''} hidden sm:flex`}
          >
            <Compass className="w-[18px] h-[18px]" />
          </button>

          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onRestart();
            }}
            aria-label="Restart level"
            title="Restart level (R)"
            className={iconBtnClass}
          >
            <RotateCcw className="w-[18px] h-[18px]" />
          </button>

          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleTheme();
            }}
            aria-label={isDark ? 'Switch to light paper theme' : 'Switch to dark slate theme'}
            title="Toggle theme"
            className={`${iconBtnClass} hidden md:flex`}
          >
            {isDark ? <Sun className="w-[18px] h-[18px]" /> : <Moon className="w-[18px] h-[18px]" />}
          </button>

          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleMute();
            }}
            aria-label={muted ? 'Unmute sound' : 'Mute sound'}
            title="Toggle sound (M)"
            className={`${iconBtnClass} hidden sm:flex`}
          >
            {muted ? <VolumeX className="w-[18px] h-[18px]" /> : <Volume2 className="w-[18px] h-[18px]" />}
          </button>

          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onPause();
            }}
            aria-label="Pause"
            title="Pause (P or Esc)"
            className={iconBtnClass}
          >
            <Pause className="w-[18px] h-[18px]" />
          </button>
        </div>
      </div>

      {/* Flat borderless bottom control hint line */}
      <div className="w-full text-center pb-0.5">
        <p
          className={`text-xs font-medium tracking-wide select-none ${
            isDark ? 'text-slate-500' : 'text-[#7C7F87]'
          }`}
        >
          Tap a clear arrow to release · H Hint · G Guide · R Restart · P Pause
        </p>
      </div>
    </div>
  );
};
