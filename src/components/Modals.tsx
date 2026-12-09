import React, { useMemo, useState } from 'react';
import {
  Check,
  Code2,
  Copy,
  Download,
  Lock,
  Play,
  RotateCcw,
  Shuffle,
  X,
} from 'lucide-react';
import { CAMPAIGN_LEVELS } from '../game/levels';
import type {
  BoardShape,
  ProgressRecord,
  RunSnapshot,
  ThemeMode,
} from '../game/types';
import { KMP_PROJECT_FILES, KmpProjectFile } from '../kmp/kmpProjectFiles';
import { triggerZipDownload } from '../kmp/zipBuilder';
import { MasteryStar, ShapeMiniIcon } from './GameSvgIcons';

function formatDuration(totalSeconds: number): string {
  const s = Math.max(0, Math.round(totalSeconds));
  const mins = Math.floor(s / 60);
  const secs = s % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

interface PauseModalProps {
  levelName: string;
  theme: ThemeMode;
  onResume: () => void;
  onRestart: () => void;
  onOpenLevels: () => void;
  onOpenKmp: () => void;
  onBackToTitle: () => void;
}

export const PauseModal: React.FC<PauseModalProps> = ({
  levelName,
  theme,
  onResume,
  onRestart,
  onOpenLevels,
  onOpenKmp,
  onBackToTitle,
}) => {
  const isDark = theme === 'dark';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="pause-modal-title"
      className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-black/45"
    >
      <div
        className={`w-full max-w-sm rounded-3xl border p-6 shadow-2xl ${
          isDark
            ? 'bg-[#1B1F26] border-[#2D3440] text-slate-100'
            : 'bg-white border-[#E4E1D8] text-[#181A1F]'
        }`}
      >
        <div className="mb-5">
          <p className={`text-xs font-mono-tabular uppercase tracking-widest ${isDark ? 'text-slate-400' : 'text-[#6E727B]'}`}>
            Paused
          </p>
          <h2 id="pause-modal-title" className="text-2xl font-extrabold tracking-tight mt-1">
            {levelName}
          </h2>
        </div>

        <div className="flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onResume}
            className={`w-full py-3 px-5 rounded-xl font-semibold text-sm flex items-center justify-center gap-2 transition-colors whitespace-nowrap ${
              isDark
                ? 'bg-slate-100 text-[#121418] hover:bg-white'
                : 'bg-[#181A1F] text-white hover:bg-[#2A2E38]'
            }`}
          >
            <Play className="w-4 h-4 fill-current" />
            Resume
          </button>

          <button
            type="button"
            onClick={onRestart}
            className={`w-full py-2.5 px-5 rounded-xl font-semibold text-sm border transition-colors whitespace-nowrap ${
              isDark
                ? 'border-[#2D3440] text-slate-200 hover:bg-[#252B36]'
                : 'border-[#E4E1D8] text-[#181A1F] hover:bg-[#F5F4EF]'
            }`}
          >
            Restart Level
          </button>

          <button
            type="button"
            onClick={onOpenLevels}
            className={`w-full py-2.5 px-5 rounded-xl font-semibold text-sm border transition-colors whitespace-nowrap ${
              isDark
                ? 'border-[#2D3440] text-slate-200 hover:bg-[#252B36]'
                : 'border-[#E4E1D8] text-[#181A1F] hover:bg-[#F5F4EF]'
            }`}
          >
            Levels & Generator
          </button>

          <button
            type="button"
            onClick={onOpenKmp}
            className={`w-full py-2.5 px-5 rounded-xl font-semibold text-sm border flex items-center justify-center gap-2 transition-colors whitespace-nowrap ${
              isDark
                ? 'border-[#2D3440] text-slate-200 hover:bg-[#252B36]'
                : 'border-[#E4E1D8] text-[#181A1F] hover:bg-[#F5F4EF]'
            }`}
          >
            <Code2 className="w-4 h-4" />
            KMP + Compose Code
          </button>

          <button
            type="button"
            onClick={onBackToTitle}
            className={`w-full py-2 px-5 rounded-xl text-sm font-medium transition-colors whitespace-nowrap mt-1 ${
              isDark
                ? 'text-slate-400 hover:text-slate-100'
                : 'text-[#6E727B] hover:text-[#181A1F]'
            }`}
          >
            Return to Title
          </button>
        </div>
      </div>
    </div>
  );
};

interface OutcomeModalProps {
  snapshot: RunSnapshot;
  hasNextCampaignLevel: boolean;
  theme: ThemeMode;
  onPrimaryAction: () => void;
  onReplay: () => void;
  onOpenLevels: () => void;
}

export const OutcomeModal: React.FC<OutcomeModalProps> = ({
  snapshot,
  hasNextCampaignLevel,
  theme,
  onPrimaryAction,
  onReplay,
  onOpenLevels,
}) => {
  const isDark = theme === 'dark';
  const won = snapshot.outcome === 'victory';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="outcome-modal-title"
      className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-black/45"
    >
      <div
        className={`w-full max-w-md rounded-3xl border p-6 sm:p-7 shadow-2xl ${
          isDark
            ? 'bg-[#1B1F26] border-[#2D3440] text-slate-100'
            : 'bg-white border-[#E4E1D8] text-[#181A1F]'
        }`}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <p
              className={`text-xs font-mono-tabular uppercase tracking-widest font-semibold ${
                won
                  ? isDark
                    ? 'text-teal-400'
                    : 'text-teal-700'
                  : 'text-rose-500'
              }`}
            >
              {won ? 'Board Cleared' : 'Out of Hearts'}
            </p>
            <h2 id="outcome-modal-title" className="text-2xl sm:text-3xl font-extrabold tracking-tight mt-1">
              {won ? snapshot.levelName : 'Blocked Path'}
            </h2>
          </div>

          {won && (
            <div
              className="flex items-center gap-1 pt-1"
              aria-label={`${snapshot.stars} of 3 stars`}
            >
              {[1, 2, 3].map((n) => (
                <MasteryStar key={n} filled={n <= snapshot.stars} isDark={isDark} />
              ))}
            </div>
          )}
        </div>

        <p className={`text-sm mt-2 leading-relaxed ${isDark ? 'text-slate-400' : 'text-[#5C6069]'}`}>
          {won
            ? 'Every arrow escaped cleanly along its path.'
            : 'Start from outer edges with open sightlines to unlock inner arrows.'}
        </p>

        {/* 3 Tabular Stat Tiles */}
        <div className="grid grid-cols-3 gap-2.5 my-6">
          <div
            className={`rounded-2xl p-3 border ${
              isDark ? 'bg-[#14171D] border-[#262C37]' : 'bg-[#F7F6F2] border-[#E7E4DC]'
            }`}
          >
            <div className={`text-[11px] font-mono-tabular uppercase ${isDark ? 'text-slate-400' : 'text-[#6E727B]'}`}>
              Cleared
            </div>
            <div className="text-lg font-mono-tabular font-bold mt-1">
              {snapshot.clearedCount}/{snapshot.totalArrows}
            </div>
          </div>

          <div
            className={`rounded-2xl p-3 border ${
              isDark ? 'bg-[#14171D] border-[#262C37]' : 'bg-[#F7F6F2] border-[#E7E4DC]'
            }`}
          >
            <div className={`text-[11px] font-mono-tabular uppercase ${isDark ? 'text-slate-400' : 'text-[#6E727B]'}`}>
              Time
            </div>
            <div className="text-lg font-mono-tabular font-bold mt-1">
              {formatDuration(snapshot.elapsedSeconds)}
            </div>
          </div>

          <div
            className={`rounded-2xl p-3 border ${
              isDark ? 'bg-[#14171D] border-[#262C37]' : 'bg-[#F7F6F2] border-[#E7E4DC]'
            }`}
          >
            <div className={`text-[11px] font-mono-tabular uppercase ${isDark ? 'text-slate-400' : 'text-[#6E727B]'}`}>
              {won ? 'Hearts' : 'Mistakes'}
            </div>
            <div className="text-lg font-mono-tabular font-bold mt-1">
              {won ? `${snapshot.heartsRemaining}/${snapshot.maxHearts}` : snapshot.mistakes}
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-2.5">
          <button
            type="button"
            data-start="true"
            onClick={onPrimaryAction}
            className={`w-full py-3.5 px-5 rounded-xl font-bold text-sm flex items-center justify-center gap-2 transition-colors whitespace-nowrap ${
              won
                ? isDark
                  ? 'bg-slate-100 text-[#121418] hover:bg-white'
                  : 'bg-[#181A1F] text-white hover:bg-[#2B303A]'
                : 'bg-[#E04F3E] text-white hover:bg-[#C94232]'
            }`}
          >
            {won ? (
              <>
                <Play className="w-4 h-4 fill-current" />
                {snapshot.isCustom
                  ? 'New Custom Board'
                  : hasNextCampaignLevel
                    ? 'Next Level'
                    : 'Play Again'}
              </>
            ) : (
              <>
                <RotateCcw className="w-4 h-4" />
                Try Again
              </>
            )}
          </button>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={onReplay}
              className={`py-2.5 px-4 rounded-xl text-sm font-semibold border transition-colors whitespace-nowrap ${
                isDark
                  ? 'border-[#2D3440] text-slate-200 hover:bg-[#252B36]'
                  : 'border-[#E4E1D8] text-[#181A1F] hover:bg-[#F5F4EF]'
              }`}
            >
              Replay Board
            </button>
            <button
              type="button"
              onClick={onOpenLevels}
              className={`py-2.5 px-4 rounded-xl text-sm font-semibold border transition-colors whitespace-nowrap ${
                isDark
                  ? 'border-[#2D3440] text-slate-200 hover:bg-[#252B36]'
                  : 'border-[#E4E1D8] text-[#181A1F] hover:bg-[#F5F4EF]'
              }`}
            >
              All Levels
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

interface LevelSelectModalProps {
  currentLevelId: number;
  progress: ProgressRecord;
  theme: ThemeMode;
  onSelectCampaignLevel: (levelId: number) => void;
  onStartCustomBoard: (opts: {
    shape: BoardShape;
    size: 'small' | 'medium' | 'large';
    monochrome: boolean;
  }) => void;
  onClose: () => void;
}

const SHAPE_CHOICES: Array<{ value: BoardShape; label: string }> = [
  { value: 'square', label: 'Square' },
  { value: 'heart', label: 'Heart' },
  { value: 'diamond', label: 'Diamond' },
  { value: 'cross', label: 'Cross' },
  { value: 'frame', label: 'Frame' },
  { value: 'hourglass', label: 'Hourglass' },
  { value: 'star', label: 'Star' },
];

export const LevelSelectModal: React.FC<LevelSelectModalProps> = ({
  currentLevelId,
  progress,
  theme,
  onSelectCampaignLevel,
  onStartCustomBoard,
  onClose,
}) => {
  const isDark = theme === 'dark';
  const [tab, setTab] = useState<'campaign' | 'custom'>('campaign');
  const [customShape, setCustomShape] = useState<BoardShape>('heart');
  const [customSize, setCustomSize] = useState<'small' | 'medium' | 'large'>('medium');
  const [customMono, setCustomMono] = useState(false);

  const chapters = useMemo(() => {
    const map = new Map<string, typeof CAMPAIGN_LEVELS>();
    for (const spec of CAMPAIGN_LEVELS) {
      const list = map.get(spec.chapter) ?? [];
      list.push(spec);
      map.set(spec.chapter, list);
    }
    return Array.from(map.entries());
  }, []);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="levels-modal-title"
      className="fixed inset-0 z-40 flex items-center justify-center p-3 sm:p-6 bg-black/50"
    >
      <div
        className={`w-full max-w-2xl max-h-[86vh] flex flex-col rounded-3xl border shadow-2xl overflow-hidden ${
          isDark
            ? 'bg-[#1B1F26] border-[#2D3440] text-slate-100'
            : 'bg-white border-[#E4E1D8] text-[#181A1F]'
        }`}
      >
        {/* Header */}
        <div
          className={`flex items-center justify-between gap-4 px-5 sm:px-6 py-4 border-b ${
            isDark ? 'border-[#2A303C]' : 'border-[#ECE9E1]'
          }`}
        >
          <div>
            <h2 id="levels-modal-title" className="text-xl font-extrabold tracking-tight">
              Puzzle Boards
            </h2>
            <p className={`text-xs mt-0.5 ${isDark ? 'text-slate-400' : 'text-[#6E727B]'}`}>
              {Object.keys(progress.starsByLevel).length} / {CAMPAIGN_LEVELS.length} campaign boards cleared
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close level selector"
            className={`w-9 h-9 rounded-xl flex items-center justify-center transition-colors ${
              isDark ? 'hover:bg-[#272D38] text-slate-300' : 'hover:bg-[#F3F1EB] text-[#4B505B]'
            }`}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Segmented Tab Bar */}
        <div className="px-5 sm:px-6 pt-4">
          <div
            className={`inline-flex p-1 rounded-xl ${
              isDark ? 'bg-[#12151B]' : 'bg-[#F2F0EA]'
            }`}
          >
            <button
              type="button"
              onClick={() => setTab('campaign')}
              className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                tab === 'campaign'
                  ? isDark
                    ? 'bg-[#262C37] text-white'
                    : 'bg-white text-[#181A1F] shadow-sm'
                  : isDark
                    ? 'text-slate-400 hover:text-slate-200'
                    : 'text-[#636770] hover:text-[#181A1F]'
              }`}
            >
              Campaign ({CAMPAIGN_LEVELS.length})
            </button>
            <button
              type="button"
              onClick={() => setTab('custom')}
              className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                tab === 'custom'
                  ? isDark
                    ? 'bg-[#262C37] text-white'
                    : 'bg-white text-[#181A1F] shadow-sm'
                  : isDark
                    ? 'text-slate-400 hover:text-slate-200'
                    : 'text-[#636770] hover:text-[#181A1F]'
              }`}
            >
              Custom Generator
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-5 sm:px-6 py-4">
          {tab === 'campaign' ? (
            <div className="space-y-6">
              {chapters.map(([chapterName, specs], chapterIdx) => (
                <section key={chapterName}>
                  <h3
                    className={`text-xs font-semibold tracking-wide mb-2.5 ${
                      isDark ? 'text-slate-400' : 'text-[#6E727B]'
                    }`}
                  >
                    0{chapterIdx + 1}. {chapterName}
                  </h3>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                    {specs.map((spec) => {
                      const unlocked = spec.id <= progress.highestUnlockedLevel;
                      const stars = progress.starsByLevel[spec.id] ?? 0;
                      const isCurrent = spec.id === currentLevelId;

                      return (
                        <button
                          key={spec.id}
                          type="button"
                          disabled={!unlocked}
                          onClick={() => onSelectCampaignLevel(spec.id)}
                          aria-label={`Level ${spec.id} ${spec.name}${unlocked ? '' : ', locked'}`}
                          className={`group flex flex-col justify-between p-3.5 rounded-2xl border text-left transition-all ${
                            !unlocked
                              ? isDark
                                ? 'bg-[#15181E] border-[#232833] text-slate-600 cursor-not-allowed'
                                : 'bg-[#F8F7F3] border-[#ECE9E1] text-[#A2A5AD] cursor-not-allowed'
                              : isCurrent
                                ? isDark
                                  ? 'bg-[#232934] border-slate-300 text-white'
                                  : 'bg-[#F5F4EF] border-[#181A1F] text-[#181A1F]'
                                : isDark
                                  ? 'bg-[#14171D] border-[#2A303C] text-slate-100 hover:border-slate-500'
                                  : 'bg-white border-[#E4E1D8] text-[#181A1F] hover:border-[#181A1F]'
                          }`}
                        >
                          <div className="flex items-center justify-between w-full">
                            <span className="text-xs font-mono-tabular font-bold">
                              {spec.id.toString().padStart(2, '0')}
                            </span>
                            {unlocked ? (
                              <ShapeMiniIcon
                                shape={spec.shape}
                                className={`w-4 h-4 ${
                                  spec.shape === 'heart'
                                    ? 'text-rose-500'
                                    : isDark
                                      ? 'text-slate-400'
                                      : 'text-[#6E727B]'
                                }`}
                              />
                            ) : (
                              <Lock className="w-3.5 h-3.5" />
                            )}
                          </div>

                          <div className="mt-2.5">
                            <div className="text-sm font-bold leading-snug truncate">
                              {spec.name}
                            </div>
                            <div className="flex items-center justify-between mt-1.5">
                              <span className="text-[11px] font-mono-tabular opacity-70">
                                {spec.rows}×{spec.cols}
                              </span>
                              <div className="flex items-center gap-0.5">
                                {[1, 2, 3].map((n) => (
                                  <span
                                    key={n}
                                    className={`w-1.5 h-1.5 rounded-full ${
                                      n <= stars
                                        ? 'bg-amber-500'
                                        : isDark
                                          ? 'bg-[#2E3440]'
                                          : 'bg-[#DDD9CE]'
                                    }`}
                                  />
                                ))}
                              </div>
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </section>
              ))}
            </div>
          ) : (
            <div className="space-y-5 py-1">
              <div>
                <label className={`block text-xs font-semibold mb-2 ${isDark ? 'text-slate-300' : 'text-[#4B505B]'}`}>
                  Board Silhouette
                </label>
                <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                  {SHAPE_CHOICES.map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setCustomShape(opt.value)}
                      className={`flex items-center gap-2 px-3 py-2.5 rounded-xl border text-xs font-semibold transition-colors ${
                        customShape === opt.value
                          ? isDark
                            ? 'bg-slate-100 text-[#121418] border-slate-100'
                            : 'bg-[#181A1F] text-white border-[#181A1F]'
                          : isDark
                            ? 'bg-[#14171D] border-[#2A303C] text-slate-300 hover:border-slate-500'
                            : 'bg-white border-[#E4E1D8] text-[#181A1F] hover:border-[#181A1F]'
                      }`}
                    >
                      <ShapeMiniIcon shape={opt.value} className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">{opt.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className={`block text-xs font-semibold mb-2 ${isDark ? 'text-slate-300' : 'text-[#4B505B]'}`}>
                    Grid Density
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {(['small', 'medium', 'large'] as const).map((sz) => (
                      <button
                        key={sz}
                        type="button"
                        onClick={() => setCustomSize(sz)}
                        className={`py-2 px-3 rounded-xl border text-xs font-semibold capitalize transition-colors ${
                          customSize === sz
                            ? isDark
                              ? 'bg-slate-100 text-[#121418] border-slate-100'
                              : 'bg-[#181A1F] text-white border-[#181A1F]'
                            : isDark
                              ? 'bg-[#14171D] border-[#2A303C] text-slate-300'
                              : 'bg-white border-[#E4E1D8] text-[#181A1F]'
                        }`}
                      >
                        {sz}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className={`block text-xs font-semibold mb-2 ${isDark ? 'text-slate-300' : 'text-[#4B505B]'}`}>
                    Ink Style
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {[
                      { mono: false, label: 'Multi-Ink' },
                      { mono: true, label: 'Monochrome' },
                    ].map((st) => (
                      <button
                        key={st.label}
                        type="button"
                        onClick={() => setCustomMono(st.mono)}
                        className={`py-2 px-3 rounded-xl border text-xs font-semibold transition-colors ${
                          customMono === st.mono
                            ? isDark
                              ? 'bg-slate-100 text-[#121418] border-slate-100'
                              : 'bg-[#181A1F] text-white border-[#181A1F]'
                            : isDark
                              ? 'bg-[#14171D] border-[#2A303C] text-slate-300'
                              : 'bg-white border-[#E4E1D8] text-[#181A1F]'
                        }`}
                      >
                        {st.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() =>
                  onStartCustomBoard({
                    shape: customShape,
                    size: customSize,
                    monochrome: customMono,
                  })
                }
                className={`w-full py-3.5 px-5 rounded-xl font-bold text-sm flex items-center justify-center gap-2 transition-colors ${
                  isDark
                    ? 'bg-slate-100 text-[#121418] hover:bg-white'
                    : 'bg-[#181A1F] text-white hover:bg-[#2B303A]'
                }`}
              >
                <Shuffle className="w-4 h-4" />
                Generate Solvable Board
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

interface KmpSourceModalProps {
  theme: ThemeMode;
  onClose: () => void;
}

export const KmpSourceModal: React.FC<KmpSourceModalProps> = ({ theme, onClose }) => {
  const isDark = theme === 'dark';
  const [selectedPath, setSelectedPath] = useState<string>(KMP_PROJECT_FILES[4].path);
  const [copied, setCopied] = useState(false);

  const selectedFile: KmpProjectFile =
    KMP_PROJECT_FILES.find((f) => f.path === selectedPath) ?? KMP_PROJECT_FILES[0];

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(selectedFile.content);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard may be blocked in sandboxed iframes
    }
  };

  const handleDownloadZip = () => {
    triggerZipDownload(
      'arrows-escape-kmp.zip',
      KMP_PROJECT_FILES.map((f) => ({ path: f.path, content: f.content }))
    );
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="kmp-modal-title"
      className="fixed inset-0 z-40 flex items-center justify-center p-3 sm:p-6 bg-black/55"
    >
      <div
        className={`w-full max-w-5xl h-[86vh] flex flex-col rounded-3xl border shadow-2xl overflow-hidden ${
          isDark
            ? 'bg-[#161920] border-[#2C323E] text-slate-100'
            : 'bg-white border-[#E4E1D8] text-[#181A1F]'
        }`}
      >
        {/* Modal Header */}
        <div
          className={`flex flex-wrap items-center justify-between gap-3 px-5 py-4 border-b ${
            isDark ? 'border-[#282E3A]' : 'border-[#ECE9E1]'
          }`}
        >
          <div>
            <h2 id="kmp-modal-title" className="text-lg sm:text-xl font-extrabold tracking-tight">
              Kotlin Multiplatform + Jetpack Compose Project
            </h2>
            <p className={`text-xs mt-0.5 ${isDark ? 'text-slate-400' : 'text-[#6E727B]'}`}>
              Shared commonMain engine & Compose Canvas · Android, iOS & Desktop targets
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleDownloadZip}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                isDark
                  ? 'bg-slate-100 text-[#121418] hover:bg-white'
                  : 'bg-[#181A1F] text-white hover:bg-[#2A2E38]'
              }`}
            >
              <Download className="w-3.5 h-3.5" />
              Download .zip
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close KMP project viewer"
              className={`w-9 h-9 rounded-xl flex items-center justify-center transition-colors ${
                isDark ? 'hover:bg-[#252B36] text-slate-300' : 'hover:bg-[#F3F1EB] text-[#4B505B]'
              }`}
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Two-Pane Explorer */}
        <div className="flex-1 min-h-0 flex flex-col md:flex-row">
          {/* File Tree Sidebar */}
          <aside
            className={`w-full md:w-64 shrink-0 overflow-y-auto border-b md:border-b-0 md:border-r p-3 ${
              isDark
                ? 'bg-[#12151B] border-[#282E3A]'
                : 'bg-[#F8F7F3] border-[#ECE9E1]'
            }`}
          >
            <div className="flex md:flex-col gap-1 overflow-x-auto md:overflow-x-visible">
              {KMP_PROJECT_FILES.map((file) => {
                const active = file.path === selectedFile.path;
                return (
                  <button
                    key={file.path}
                    type="button"
                    onClick={() => setSelectedPath(file.path)}
                    className={`shrink-0 md:w-full text-left px-3 py-2 rounded-xl transition-colors ${
                      active
                        ? isDark
                          ? 'bg-[#242A35] text-white'
                          : 'bg-white text-[#181A1F] shadow-sm'
                        : isDark
                          ? 'text-slate-400 hover:text-slate-200 hover:bg-[#1A1E27]'
                          : 'text-[#5C6069] hover:text-[#181A1F] hover:bg-[#EFECE4]'
                    }`}
                  >
                    <div className="text-xs font-semibold truncate">{file.label}</div>
                    <div className="text-[10px] font-mono-tabular opacity-65 mt-0.5">
                      {file.target}
                    </div>
                  </button>
                );
              })}
            </div>
          </aside>

          {/* Code Pane */}
          <div className="flex-1 min-w-0 min-h-0 flex flex-col">
            <div
              className={`flex items-center justify-between gap-2 px-4 py-2.5 border-b text-xs ${
                isDark
                  ? 'bg-[#161920] border-[#282E3A] text-slate-400'
                  : 'bg-[#FCFCFA] border-[#ECE9E1] text-[#6E727B]'
              }`}
            >
              <span className="font-mono-tabular truncate">{selectedFile.path}</span>
              <button
                type="button"
                onClick={handleCopy}
                className={`px-2.5 py-1 rounded-lg border text-xs font-medium flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                  isDark
                    ? 'border-[#2D3440] text-slate-200 hover:bg-[#242A35]'
                    : 'border-[#E4E1D8] text-[#181A1F] hover:bg-[#F3F1EB]'
                }`}
              >
                {copied ? <Check className="w-3.5 h-3.5 text-teal-500" /> : <Copy className="w-3.5 h-3.5" />}
                {copied ? 'Copied' : 'Copy'}
              </button>
            </div>

            <pre
              className={`flex-1 overflow-auto p-4 sm:p-5 text-xs sm:text-[13px] leading-relaxed font-mono-tabular ${
                isDark ? 'bg-[#101217] text-slate-200' : 'bg-[#FAF9F5] text-[#1E2430]'
              }`}
            >
              <code>{selectedFile.content}</code>
            </pre>
          </div>
        </div>
      </div>
    </div>
  );
};
