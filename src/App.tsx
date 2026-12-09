/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Code2, Grid2x2, Moon, Play, Sun } from 'lucide-react';
import { ArrowsCanvas, ArrowsCanvasHandle } from './components/ArrowsCanvas';
import { GameHud } from './components/GameHud';
import { ArrowsTitleEmblem } from './components/GameSvgIcons';
import {
  KmpSourceModal,
  LevelSelectModal,
  OutcomeModal,
  PauseModal,
} from './components/Modals';
import { soundEngine } from './game/audio';
import {
  MAX_HEARTS,
  checkArrowEscape,
  computeStars,
  pickHintArrow,
} from './game/engine';
import {
  CAMPAIGN_LEVELS,
  buildCustomLevel,
  getCampaignLevel,
  getTitleShowcaseBoard,
} from './game/levels';
import {
  loadPrefs,
  loadProgress,
  recordLevelVictory,
  savePrefs,
  saveProgress,
} from './game/storage';
import type {
  ArrowEntity,
  BoardShape,
  GameShellState,
  LevelBoard,
  ProgressRecord,
  RunSnapshot,
  ThemeMode,
} from './game/types';

function shouldAutostart(): boolean {
  if (typeof window === 'undefined') return false;
  const params = new URLSearchParams(window.location.search);
  return params.get('autostart') === '1';
}

export default function App() {
  const initialPrefs = useMemo(() => loadPrefs(), []);
  const initialProgress = useMemo(() => loadProgress(), []);
  const titleShowcaseBoard = useMemo(() => getTitleShowcaseBoard(), []);

  const [shellState, setShellState] = useState<GameShellState>(() =>
    shouldAutostart() ? 'playing' : 'title'
  );
  const [theme, setTheme] = useState<ThemeMode>(initialPrefs.theme);
  const [muted, setMuted] = useState<boolean>(initialPrefs.muted);
  const [showSightlines, setShowSightlines] = useState<boolean>(
    initialPrefs.showSightlines
  );
  const [progress, setProgress] = useState<ProgressRecord>(initialProgress);

  // Active level state
  const [currentLevelId, setCurrentLevelId] = useState<number>(() =>
    shouldAutostart() ? 1 : initialProgress.highestUnlockedLevel
  );
  const [isCustomBoard, setIsCustomBoard] = useState(false);
  const [lastCustomOpts, setLastCustomOpts] = useState<{
    shape: BoardShape;
    size: 'small' | 'medium' | 'large';
    monochrome: boolean;
  }>({ shape: 'heart', size: 'medium', monochrome: false });

  const [board, setBoard] = useState<LevelBoard>(() =>
    getCampaignLevel(shouldAutostart() ? 1 : initialProgress.highestUnlockedLevel)
  );
  const [activeArrows, setActiveArrows] = useState<ArrowEntity[]>(() => board.arrows);
  const [hearts, setHearts] = useState<number>(MAX_HEARTS);
  const [justLostHeartIdx, setJustLostHeartIdx] = useState<number | null>(null);
  const [mistakes, setMistakes] = useState<number>(0);
  const [streak, setStreak] = useState<number>(0);
  const [hintArrowId, setHintArrowId] = useState<string | null>(null);
  const [focusedArrowId, setFocusedArrowId] = useState<string | null>(null);
  const [runSnapshot, setRunSnapshot] = useState<RunSnapshot | null>(null);

  // Sub-modals
  const [showLevelsModal, setShowLevelsModal] = useState(false);
  const [showKmpModal, setShowKmpModal] = useState(false);

  const canvasHandleRef = useRef<ArrowsCanvasHandle | null>(null);
  const runStartTimeRef = useRef<number>(Date.now());
  const pendingEndTimerRef = useRef<number | null>(null);
  const crackedHeartTimerRef = useRef<number | null>(null);
  const resolvingEndRef = useRef<boolean>(false);

  // Keep body data-state and HTML dark class synchronized
  useEffect(() => {
    document.body.dataset.state = shellState;
  }, [shellState]);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    savePrefs({ theme, muted, showSightlines });
  }, [theme, muted, showSightlines]);

  useEffect(() => {
    soundEngine.setMuted(muted);
  }, [muted]);

  const clearPendingTimers = useCallback(() => {
    if (pendingEndTimerRef.current !== null) {
      window.clearTimeout(pendingEndTimerRef.current);
      pendingEndTimerRef.current = null;
    }
    if (crackedHeartTimerRef.current !== null) {
      window.clearTimeout(crackedHeartTimerRef.current);
      crackedHeartTimerRef.current = null;
    }
    resolvingEndRef.current = false;
  }, []);

  useEffect(() => clearPendingTimers, [clearPendingTimers]);

  const loadBoardIntoPlay = useCallback(
    (nextBoard: LevelBoard, custom: boolean) => {
      clearPendingTimers();
      canvasHandleRef.current?.resetAnimations();
      setBoard(nextBoard);
      setActiveArrows(nextBoard.arrows);
      setIsCustomBoard(custom);
      if (!custom) {
        setCurrentLevelId(nextBoard.id);
      }
      setHearts(MAX_HEARTS);
      setJustLostHeartIdx(null);
      setMistakes(0);
      setStreak(0);
      setHintArrowId(null);
      setFocusedArrowId(null);
      setRunSnapshot(null);
      setShowLevelsModal(false);
      setShowKmpModal(false);
      runStartTimeRef.current = Date.now();
      document.body.dataset.state = 'playing';
      setShellState('playing');
      if (document.activeElement instanceof HTMLElement) {
        document.activeElement.blur();
      }
    },
    [clearPendingTimers]
  );

  const startCampaignLevel = useCallback(
    (levelId: number) => {
      const clamped = Math.max(1, Math.min(CAMPAIGN_LEVELS.length, levelId));
      const nextBoard = getCampaignLevel(clamped);
      loadBoardIntoPlay(nextBoard, false);
    },
    [loadBoardIntoPlay]
  );

  const startCustomBoard = useCallback(
    (opts: { shape: BoardShape; size: 'small' | 'medium' | 'large'; monochrome: boolean }) => {
      setLastCustomOpts(opts);
      const nextBoard = buildCustomLevel(opts);
      loadBoardIntoPlay(nextBoard, true);
    },
    [loadBoardIntoPlay]
  );

  const handleRestartCurrent = useCallback(() => {
    loadBoardIntoPlay(board, isCustomBoard);
  }, [board, isCustomBoard, loadBoardIntoPlay]);

  const handleRequestHint = useCallback(() => {
    if (shellState !== 'playing' || resolvingEndRef.current) return;
    const hint = pickHintArrow(activeArrows, board.rows, board.cols);
    if (hint) {
      setHintArrowId(hint.id);
      setFocusedArrowId(hint.id);
      soundEngine.playHint();
    }
  }, [activeArrows, board.cols, board.rows, shellState]);

  const handleTapArrow = useCallback(
    (arrowId: string) => {
      if (shellState !== 'playing' || resolvingEndRef.current) return;
      const target = activeArrows.find((a) => a.id === arrowId);
      if (!target) return;

      const result = checkArrowEscape(target, activeArrows, board.rows, board.cols);

      if (result.canEscape) {
        const nextRemaining = activeArrows.filter((a) => a.id !== arrowId);
        setActiveArrows(nextRemaining);
        setStreak((s) => s + 1);
        setHintArrowId((prev) => (prev === arrowId ? null : prev));
        setFocusedArrowId((prev) => (prev === arrowId ? null : prev));
        canvasHandleRef.current?.triggerEscape(target);
        soundEngine.playEscape(streak);

        if (nextRemaining.length === 0) {
          resolvingEndRef.current = true;
          const elapsedSeconds = Math.max(
            1,
            Math.round((Date.now() - runStartTimeRef.current) / 1000)
          );
          const stars = computeStars(hearts);
          const snapshot: RunSnapshot = {
            outcome: 'victory',
            levelId: board.id,
            levelName: board.name,
            clearedCount: board.arrows.length,
            totalArrows: board.arrows.length,
            heartsRemaining: hearts,
            maxHearts: MAX_HEARTS,
            mistakes,
            elapsedSeconds,
            stars,
            isCustom: isCustomBoard,
          };

          setProgress((prev) => {
            const updated = recordLevelVictory(
              prev,
              board.id,
              stars,
              elapsedSeconds,
              CAMPAIGN_LEVELS.length,
              isCustomBoard
            );
            saveProgress(updated);
            return updated;
          });

          pendingEndTimerRef.current = window.setTimeout(() => {
            soundEngine.playVictory();
            setRunSnapshot(snapshot);
            setShellState('gameover');
            resolvingEndRef.current = false;
          }, 420);
        }
      } else {
        // Blocked collision -> recoil + lose 1 heart
        const nextHearts = Math.max(0, hearts - 1);
        const nextMistakes = mistakes + 1;
        setHearts(nextHearts);
        setMistakes(nextMistakes);
        setStreak(0);
        setJustLostHeartIdx(nextHearts);
        if (crackedHeartTimerRef.current !== null) {
          window.clearTimeout(crackedHeartTimerRef.current);
        }
        crackedHeartTimerRef.current = window.setTimeout(() => {
          setJustLostHeartIdx(null);
        }, 650);

        if (result.blockerCell) {
          canvasHandleRef.current?.triggerRecoil(arrowId, result.blockerCell);
        }
        soundEngine.playCollision();

        if (nextHearts === 0) {
          resolvingEndRef.current = true;
          const elapsedSeconds = Math.max(
            1,
            Math.round((Date.now() - runStartTimeRef.current) / 1000)
          );
          const snapshot: RunSnapshot = {
            outcome: 'defeat',
            levelId: board.id,
            levelName: board.name,
            clearedCount: board.arrows.length - activeArrows.length,
            totalArrows: board.arrows.length,
            heartsRemaining: 0,
            maxHearts: MAX_HEARTS,
            mistakes: nextMistakes,
            elapsedSeconds,
            stars: 0,
            isCustom: isCustomBoard,
          };

          pendingEndTimerRef.current = window.setTimeout(() => {
            soundEngine.playDefeat();
            setRunSnapshot(snapshot);
            setShellState('gameover');
            resolvingEndRef.current = false;
          }, 480);
        }
      }
    },
    [
      activeArrows,
      board.arrows.length,
      board.cols,
      board.id,
      board.name,
      board.rows,
      hearts,
      isCustomBoard,
      mistakes,
      shellState,
      streak,
    ]
  );

  // Unified window keyboard controls
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;

      if (showKmpModal) {
        if (e.key === 'Escape') {
          e.preventDefault();
          setShowKmpModal(false);
        }
        return;
      }

      if (showLevelsModal) {
        if (e.key === 'Escape') {
          e.preventDefault();
          setShowLevelsModal(false);
        }
        return;
      }

      if (shellState === 'title') {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          startCampaignLevel(currentLevelId);
        }
        return;
      }

      if (shellState === 'paused') {
        if (e.key === 'Escape' || e.key === 'p' || e.key === 'P') {
          e.preventDefault();
          setShellState('playing');
        }
        return;
      }

      if (shellState === 'gameover') {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          if (runSnapshot?.outcome === 'victory') {
            if (isCustomBoard) {
              startCustomBoard(lastCustomOpts);
            } else if (currentLevelId < CAMPAIGN_LEVELS.length) {
              startCampaignLevel(currentLevelId + 1);
            } else {
              startCampaignLevel(1);
            }
          } else {
            handleRestartCurrent();
          }
        }
        return;
      }

      // Playing state shortcuts
      if (e.key === 'Escape' || e.key === 'p' || e.key === 'P') {
        e.preventDefault();
        setShellState('paused');
      } else if (e.key === 'h' || e.key === 'H') {
        e.preventDefault();
        handleRequestHint();
      } else if (e.key === 'r' || e.key === 'R') {
        e.preventDefault();
        handleRestartCurrent();
      } else if (e.key === 'g' || e.key === 'G') {
        e.preventDefault();
        setShowSightlines((v) => !v);
      } else if (e.key === 'm' || e.key === 'M') {
        e.preventDefault();
        setMuted((v) => !v);
      } else if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
        e.preventDefault();
        if (activeArrows.length === 0) return;
        const idx = activeArrows.findIndex((a) => a.id === focusedArrowId);
        const next = activeArrows[(idx + 1) % activeArrows.length];
        setFocusedArrowId(next.id);
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
        e.preventDefault();
        if (activeArrows.length === 0) return;
        const idx = activeArrows.findIndex((a) => a.id === focusedArrowId);
        const nextIdx = idx <= 0 ? activeArrows.length - 1 : idx - 1;
        setFocusedArrowId(activeArrows[nextIdx].id);
      } else if (e.key === 'Enter' || e.key === ' ') {
        const targetId = focusedArrowId ?? hintArrowId;
        if (targetId) {
          e.preventDefault();
          handleTapArrow(targetId);
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    activeArrows,
    currentLevelId,
    focusedArrowId,
    handleRequestHint,
    handleRestartCurrent,
    handleTapArrow,
    hintArrowId,
    isCustomBoard,
    lastCustomOpts,
    runSnapshot?.outcome,
    shellState,
    showKmpModal,
    showLevelsModal,
    startCampaignLevel,
    startCustomBoard,
  ]);

  const isDark = theme === 'dark';
  const displayedBoard = shellState === 'title' ? titleShowcaseBoard : board;
  const displayedArrows = shellState === 'title' ? titleShowcaseBoard.arrows : activeArrows;

  return (
    <main
      className={`relative w-full h-full overflow-hidden select-none ${
        isDark ? 'bg-[#121418] text-slate-100' : 'bg-[#F5F4EF] text-[#181A1F]'
      }`}
    >
      {/* Isolated Full-Viewport 60fps Canvas */}
      <ArrowsCanvas
        board={displayedBoard}
        activeArrows={displayedArrows}
        shellState={shellState}
        theme={theme}
        hintArrowId={hintArrowId}
        focusedArrowId={focusedArrowId}
        showSightlines={showSightlines}
        onTapArrow={handleTapArrow}
        handleRef={canvasHandleRef}
      />

      {/* TITLE SCREEN OVERLAY (Negative-Space Composition alongside Live Heart Centerpiece) */}
      {shellState === 'title' && (
        <div className="fixed inset-0 z-10 pointer-events-none flex flex-col justify-between p-5 sm:p-10">
          {/* Top-right single utility theme toggle */}
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
              aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
              className={`pointer-events-auto w-10 h-10 rounded-xl border flex items-center justify-center transition-colors ${
                isDark
                  ? 'bg-[#1B1F26] border-[#2C323E] text-slate-200 hover:bg-[#252B36]'
                  : 'bg-white border-[#E4E1D8] text-[#181A1F] hover:bg-[#EFECE4]'
              }`}
            >
              {isDark ? <Sun className="w-[18px] h-[18px]" /> : <Moon className="w-[18px] h-[18px]" />}
            </button>
          </div>

          {/* Asymmetric Negative-Space Title Lockup (Left third on desktop, lower half on mobile) */}
          <div className="w-full max-w-6xl mx-auto flex flex-col justify-end lg:justify-center flex-1 pb-4 lg:pb-0">
            <div className="pointer-events-auto max-w-md flex flex-col items-center text-center lg:items-start lg:text-left mx-auto lg:mx-0">
              <ArrowsTitleEmblem isDark={isDark} />

              <p
                className={`mt-3 text-sm sm:text-base leading-relaxed max-w-sm ${
                  isDark ? 'text-slate-400' : 'text-[#555A64]'
                }`}
              >
                Release curved arrows from the outer edge inward. Every unobstructed line glides free.
              </p>

              {/* Primary CTA + 2 Secondary Actions (3 menu actions max) */}
              <div className="mt-7 flex flex-col gap-3 w-full max-w-xs">
                <button
                  type="button"
                  data-start="true"
                  onClick={() => startCampaignLevel(currentLevelId)}
                  className={`w-full py-3.5 px-6 rounded-2xl font-bold text-base flex items-center justify-center gap-2.5 transition-all active:scale-[0.98] whitespace-nowrap shadow-sm ${
                    isDark
                      ? 'bg-slate-100 text-[#121418] hover:bg-white'
                      : 'bg-[#181A1F] text-white hover:bg-[#2A2E38]'
                  }`}
                >
                  <Play className="w-4 h-4 fill-current" />
                  {progress.highestUnlockedLevel > 1
                    ? `Play Level ${currentLevelId}`
                    : 'Play'}
                </button>

                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setShowLevelsModal(true)}
                    className={`py-2.5 px-4 rounded-xl text-sm font-semibold border flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${
                      isDark
                        ? 'bg-[#1B1F26] border-[#2C323E] text-slate-200 hover:bg-[#252B36]'
                        : 'bg-white border-[#E4E1D8] text-[#181A1F] hover:bg-[#F0EEE8]'
                    }`}
                  >
                    <Grid2x2 className="w-4 h-4" />
                    Levels
                  </button>

                  <button
                    type="button"
                    onClick={() => setShowKmpModal(true)}
                    className={`py-2.5 px-4 rounded-xl text-sm font-semibold border flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${
                      isDark
                        ? 'bg-[#1B1F26] border-[#2C323E] text-slate-200 hover:bg-[#252B36]'
                        : 'bg-white border-[#E4E1D8] text-[#181A1F] hover:bg-[#F0EEE8]'
                    }`}
                  >
                    <Code2 className="w-4 h-4" />
                    KMP Code
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Flat borderless control hint line */}
          <div className="w-full text-center lg:text-left max-w-6xl mx-auto">
            <p
              className={`text-xs font-medium tracking-wide ${
                isDark ? 'text-slate-400' : 'text-[#5F646E]'
              }`}
            >
              Enter / Space to Start · Click Arrow to Release · H Hint · P Pause
            </p>
          </div>
        </div>
      )}

      {/* PLAYING HUD */}
      {shellState === 'playing' && (
        <GameHud
          board={board}
          remainingArrows={activeArrows.length}
          totalArrows={board.arrows.length}
          heartsRemaining={hearts}
          justLostHeartIndex={justLostHeartIdx}
          theme={theme}
          muted={muted}
          showSightlines={showSightlines}
          onHint={handleRequestHint}
          onRestart={handleRestartCurrent}
          onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
          onToggleMute={() => setMuted((m) => !m)}
          onToggleSightlines={() => setShowSightlines((s) => !s)}
          onPause={() => setShellState('paused')}
          onOpenLevels={() => setShowLevelsModal(true)}
        />
      )}

      {/* PAUSE MODAL */}
      {shellState === 'paused' && !showLevelsModal && !showKmpModal && (
        <PauseModal
          levelName={board.name}
          theme={theme}
          onResume={() => setShellState('playing')}
          onRestart={handleRestartCurrent}
          onOpenLevels={() => setShowLevelsModal(true)}
          onOpenKmp={() => setShowKmpModal(true)}
          onBackToTitle={() => {
            clearPendingTimers();
            canvasHandleRef.current?.resetAnimations();
            setShellState('title');
          }}
        />
      )}

      {/* VICTORY / GAME OVER MODAL */}
      {shellState === 'gameover' && runSnapshot && !showLevelsModal && !showKmpModal && (
        <OutcomeModal
          snapshot={runSnapshot}
          hasNextCampaignLevel={!isCustomBoard && currentLevelId < CAMPAIGN_LEVELS.length}
          theme={theme}
          onPrimaryAction={() => {
            if (runSnapshot.outcome === 'victory') {
              if (isCustomBoard) {
                startCustomBoard(lastCustomOpts);
              } else if (currentLevelId < CAMPAIGN_LEVELS.length) {
                startCampaignLevel(currentLevelId + 1);
              } else {
                startCampaignLevel(1);
              }
            } else {
              handleRestartCurrent();
            }
          }}
          onReplay={handleRestartCurrent}
          onOpenLevels={() => setShowLevelsModal(true)}
        />
      )}

      {/* LEVEL SELECT & CUSTOM GENERATOR MODAL */}
      {showLevelsModal && (
        <LevelSelectModal
          currentLevelId={currentLevelId}
          progress={progress}
          theme={theme}
          onSelectCampaignLevel={startCampaignLevel}
          onStartCustomBoard={startCustomBoard}
          onClose={() => setShowLevelsModal(false)}
        />
      )}

      {/* KMP + JETPACK COMPOSE SOURCE VIEWER & ZIP DOWNLOADER */}
      {showKmpModal && (
        <KmpSourceModal theme={theme} onClose={() => setShowKmpModal(false)} />
      )}
    </main>
  );
}
