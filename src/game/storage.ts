import type { ProgressRecord, ThemeMode } from './types';

const PROGRESS_KEY = 'arrows_escape_progress_v1';
const PREFS_KEY = 'arrows_escape_prefs_v1';

export interface UserPrefs {
  theme: ThemeMode;
  muted: boolean;
  showSightlines: boolean;
}

export const DEFAULT_PROGRESS: ProgressRecord = {
  highestUnlockedLevel: 1,
  starsByLevel: {},
  bestTimeByLevel: {},
  totalClearedBoards: 0,
};

export const DEFAULT_PREFS: UserPrefs = {
  theme: 'light',
  muted: false,
  showSightlines: false,
};

export function loadProgress(): ProgressRecord {
  try {
    const raw = window.localStorage.getItem(PROGRESS_KEY);
    if (!raw) return { ...DEFAULT_PROGRESS };
    const parsed = JSON.parse(raw) as Partial<ProgressRecord>;
    return {
      highestUnlockedLevel: Math.max(1, Number(parsed.highestUnlockedLevel) || 1),
      starsByLevel: parsed.starsByLevel && typeof parsed.starsByLevel === 'object' ? parsed.starsByLevel : {},
      bestTimeByLevel: parsed.bestTimeByLevel && typeof parsed.bestTimeByLevel === 'object' ? parsed.bestTimeByLevel : {},
      totalClearedBoards: Number(parsed.totalClearedBoards) || 0,
    };
  } catch {
    return { ...DEFAULT_PROGRESS };
  }
}

export function saveProgress(progress: ProgressRecord): void {
  try {
    window.localStorage.setItem(PROGRESS_KEY, JSON.stringify(progress));
  } catch {
    // Ignore storage quota errors in restricted sandboxes
  }
}

export function recordLevelVictory(
  current: ProgressRecord,
  levelId: number,
  stars: number,
  elapsedSeconds: number,
  maxCampaignLevels: number,
  isCustom = false
): ProgressRecord {
  const next: ProgressRecord = {
    highestUnlockedLevel: isCustom
      ? current.highestUnlockedLevel
      : Math.min(maxCampaignLevels, Math.max(current.highestUnlockedLevel, levelId + 1)),
    starsByLevel: { ...current.starsByLevel },
    bestTimeByLevel: { ...current.bestTimeByLevel },
    totalClearedBoards: current.totalClearedBoards + 1,
  };

  if (!isCustom) {
    next.starsByLevel[levelId] = Math.max(current.starsByLevel[levelId] ?? 0, stars);
    const prevBest = current.bestTimeByLevel[levelId];
    next.bestTimeByLevel[levelId] =
      prevBest === undefined ? elapsedSeconds : Math.min(prevBest, elapsedSeconds);
  }

  return next;
}

export function loadPrefs(): UserPrefs {
  try {
    const raw = window.localStorage.getItem(PREFS_KEY);
    if (!raw) return { ...DEFAULT_PREFS };
    const parsed = JSON.parse(raw) as Partial<UserPrefs>;
    return {
      theme: parsed.theme === 'dark' ? 'dark' : 'light',
      muted: Boolean(parsed.muted),
      showSightlines: Boolean(parsed.showSightlines),
    };
  } catch {
    return { ...DEFAULT_PREFS };
  }
}

export function savePrefs(prefs: UserPrefs): void {
  try {
    window.localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage quota errors
  }
}
