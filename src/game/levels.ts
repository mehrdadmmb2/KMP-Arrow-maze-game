import { buildLevelBoard } from './engine';
import type { BoardShape, LevelBoard, LevelSpec } from './types';

export const CAMPAIGN_LEVELS: LevelSpec[] = [
  // Chapter 1: First Paths (Handcrafted intro levels teaching clear lines, bends & peel order)
  {
    id: 1,
    name: 'First Escape',
    chapter: 'First Paths',
    rows: 4,
    cols: 4,
    shape: 'square',
    seed: 101,
    minArrowLen: 2,
    maxArrowLen: 4,
    turnChance: 0.4,
    handcrafted: [
      { cells: [[1, 2], [0, 2], [0, 3]], colorIndex: 0 },
      { cells: [[1, 3], [2, 3], [3, 3]], colorIndex: 1 },
      { cells: [[2, 0], [1, 0], [0, 0]], colorIndex: 2 },
      { cells: [[1, 1], [0, 1]], colorIndex: 3 },
      { cells: [[3, 0], [3, 1], [3, 2], [2, 2]], colorIndex: 4 },
    ],
  },
  {
    id: 2,
    name: 'Corner Turn',
    chapter: 'First Paths',
    rows: 5,
    cols: 5,
    shape: 'square',
    seed: 204,
    minArrowLen: 3,
    maxArrowLen: 5,
    turnChance: 0.55,
  },
  {
    id: 3,
    name: 'Crossroads',
    chapter: 'First Paths',
    rows: 5,
    cols: 5,
    shape: 'cross',
    seed: 317,
    minArrowLen: 2,
    maxArrowLen: 4,
    turnChance: 0.5,
  },
  {
    id: 4,
    name: 'Paper Knot',
    chapter: 'First Paths',
    rows: 6,
    cols: 6,
    shape: 'square',
    seed: 429,
    minArrowLen: 3,
    maxArrowLen: 6,
    turnChance: 0.65,
  },
  {
    id: 5,
    name: 'Ink Minimal',
    chapter: 'First Paths',
    rows: 6,
    cols: 6,
    shape: 'square',
    seed: 511,
    minArrowLen: 3,
    maxArrowLen: 6,
    turnChance: 0.6,
    monochrome: true,
  },

  // Chapter 2: Silhouettes (Iconic shaped boards including Heart milestone)
  {
    id: 6,
    name: 'Diamond Cut',
    chapter: 'Silhouettes',
    rows: 7,
    cols: 7,
    shape: 'diamond',
    seed: 618,
    minArrowLen: 3,
    maxArrowLen: 6,
    turnChance: 0.62,
  },
  {
    id: 7,
    name: 'Heartstrings',
    chapter: 'Silhouettes',
    rows: 9,
    cols: 9,
    shape: 'heart',
    seed: 742,
    minArrowLen: 3,
    maxArrowLen: 6,
    turnChance: 0.68,
  },
  {
    id: 8,
    name: 'Courtyard Frame',
    chapter: 'Silhouettes',
    rows: 7,
    cols: 7,
    shape: 'frame',
    seed: 851,
    minArrowLen: 3,
    maxArrowLen: 6,
    turnChance: 0.58,
  },
  {
    id: 9,
    name: 'Sandglass',
    chapter: 'Silhouettes',
    rows: 8,
    cols: 7,
    shape: 'hourglass',
    seed: 963,
    minArrowLen: 3,
    maxArrowLen: 6,
    turnChance: 0.65,
  },
  {
    id: 10,
    name: 'North Star',
    chapter: 'Silhouettes',
    rows: 9,
    cols: 9,
    shape: 'star',
    seed: 1077,
    minArrowLen: 3,
    maxArrowLen: 6,
    turnChance: 0.66,
  },

  // Chapter 3: Interlock (Denser grids with deeper peel chains)
  {
    id: 11,
    name: 'Woven Ribbon',
    chapter: 'Interlock',
    rows: 7,
    cols: 7,
    shape: 'square',
    seed: 1189,
    minArrowLen: 4,
    maxArrowLen: 7,
    turnChance: 0.7,
  },
  {
    id: 12,
    name: 'Drafting Plate',
    chapter: 'Interlock',
    rows: 8,
    cols: 7,
    shape: 'rect',
    seed: 1294,
    minArrowLen: 4,
    maxArrowLen: 8,
    turnChance: 0.72,
    monochrome: true,
  },
  {
    id: 13,
    name: 'Swiss Cross',
    chapter: 'Interlock',
    rows: 9,
    cols: 9,
    shape: 'cross',
    seed: 1355,
    minArrowLen: 3,
    maxArrowLen: 7,
    turnChance: 0.68,
  },
  {
    id: 14,
    name: 'Prism Vault',
    chapter: 'Interlock',
    rows: 9,
    cols: 9,
    shape: 'diamond',
    seed: 1462,
    minArrowLen: 4,
    maxArrowLen: 8,
    turnChance: 0.7,
  },
  {
    id: 15,
    name: 'Crimson Heart',
    chapter: 'Interlock',
    rows: 11,
    cols: 11,
    shape: 'heart',
    seed: 1599,
    minArrowLen: 4,
    maxArrowLen: 8,
    turnChance: 0.74,
  },

  // Chapter 4: Grand Labyrinth (Large satisfying untangling boards)
  {
    id: 16,
    name: 'Architect Grid',
    chapter: 'Grand Labyrinth',
    rows: 9,
    cols: 9,
    shape: 'square',
    seed: 1644,
    minArrowLen: 4,
    maxArrowLen: 9,
    turnChance: 0.75,
  },
  {
    id: 17,
    name: 'Monolith Frame',
    chapter: 'Grand Labyrinth',
    rows: 10,
    cols: 10,
    shape: 'frame',
    seed: 1771,
    minArrowLen: 4,
    maxArrowLen: 8,
    turnChance: 0.72,
    monochrome: true,
  },
  {
    id: 18,
    name: 'Celestial Star',
    chapter: 'Grand Labyrinth',
    rows: 11,
    cols: 11,
    shape: 'star',
    seed: 1888,
    minArrowLen: 4,
    maxArrowLen: 9,
    turnChance: 0.74,
  },
  {
    id: 19,
    name: 'Deep Meridian',
    chapter: 'Grand Labyrinth',
    rows: 10,
    cols: 10,
    shape: 'square',
    seed: 1993,
    minArrowLen: 5,
    maxArrowLen: 10,
    turnChance: 0.78,
  },
  {
    id: 20,
    name: 'Obsidian Heart',
    chapter: 'Grand Labyrinth',
    rows: 13,
    cols: 13,
    shape: 'heart',
    seed: 2099,
    minArrowLen: 5,
    maxArrowLen: 10,
    turnChance: 0.76,
    monochrome: true,
  },
];

// Cache built boards so switching levels is instantaneous
const boardCache = new Map<number, LevelBoard>();

export function getCampaignLevel(levelId: number): LevelBoard {
  const clampedId = Math.max(1, Math.min(CAMPAIGN_LEVELS.length, levelId));
  const cached = boardCache.get(clampedId);
  if (cached) return cached;
  const spec = CAMPAIGN_LEVELS.find((l) => l.id === clampedId) ?? CAMPAIGN_LEVELS[0];
  const built = buildLevelBoard(spec);
  boardCache.set(clampedId, built);
  return built;
}

export function buildCustomLevel(options: {
  shape: BoardShape;
  size: 'small' | 'medium' | 'large';
  monochrome: boolean;
  seed?: number;
}): LevelBoard {
  const dims =
    options.size === 'small'
      ? { rows: 6, cols: 6, minLen: 3, maxLen: 5 }
      : options.size === 'medium'
        ? { rows: 9, cols: 9, minLen: 4, maxLen: 7 }
        : { rows: 11, cols: 11, minLen: 4, maxLen: 9 };

  const seed = options.seed ?? Math.floor(Date.now() % 1_000_000);
  const shapeLabel = options.shape.charAt(0).toUpperCase() + options.shape.slice(1);
  return buildLevelBoard({
    id: 1000 + (seed % 9000),
    name: `Custom ${shapeLabel}`,
    chapter: 'Endless Studio',
    rows: dims.rows,
    cols: dims.cols,
    shape: options.shape,
    seed,
    minArrowLen: dims.minLen,
    maxArrowLen: dims.maxLen,
    turnChance: 0.68,
    monochrome: options.monochrome,
  });
}

/** Artistic Heart-silhouette showcase board rendered live on the Title screen centerpiece */
export function getTitleShowcaseBoard(): LevelBoard {
  return buildLevelBoard({
    id: 0,
    name: 'Title Showcase',
    chapter: 'Showcase',
    rows: 9,
    cols: 9,
    shape: 'heart',
    seed: 742,
    minArrowLen: 3,
    maxArrowLen: 6,
    turnChance: 0.68,
    monochrome: false,
  });
}
