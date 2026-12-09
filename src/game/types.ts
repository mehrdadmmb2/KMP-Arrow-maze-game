export type Direction = 'UP' | 'DOWN' | 'LEFT' | 'RIGHT';

export interface GridPoint {
  r: number;
  c: number;
}

export interface ArrowEntity {
  id: string;
  /** Ordered cells from tail (index 0) to head (last index) */
  cells: GridPoint[];
  /** Cardinal direction the arrowhead points (matches last segment) */
  dir: Direction;
  /** Palette index for ink differentiation */
  colorIndex: number;
}

export type BoardShape =
  | 'square'
  | 'rect'
  | 'diamond'
  | 'cross'
  | 'heart'
  | 'frame'
  | 'hourglass'
  | 'star';

export interface LevelSpec {
  id: number;
  name: string;
  chapter: string;
  rows: number;
  cols: number;
  shape: BoardShape;
  seed: number;
  minArrowLen: number;
  maxArrowLen: number;
  turnChance: number;
  monochrome?: boolean;
  /** Optional handcrafted arrows (guaranteed exact layout for intro tutorial levels) */
  handcrafted?: Array<{ cells: Array<[number, number]>; colorIndex?: number }>;
}

export interface LevelBoard {
  id: number;
  name: string;
  chapter: string;
  rows: number;
  cols: number;
  shape: BoardShape;
  mask: boolean[][];
  arrows: ArrowEntity[];
  maxDependencyDepth: number;
  monochrome: boolean;
}

export interface EscapeCheckResult {
  canEscape: boolean;
  /** Ray cells strictly ahead of the head until board edge (or blocker inclusive) */
  ray: GridPoint[];
  blockerCell?: GridPoint;
  blockerArrowId?: string;
}

export type GameShellState = 'title' | 'playing' | 'paused' | 'gameover';

export type EndOutcome = 'victory' | 'defeat';

export interface RunSnapshot {
  outcome: EndOutcome;
  levelId: number;
  levelName: string;
  clearedCount: number;
  totalArrows: number;
  heartsRemaining: number;
  maxHearts: number;
  mistakes: number;
  elapsedSeconds: number;
  stars: number;
  isCustom?: boolean;
}

export interface ProgressRecord {
  highestUnlockedLevel: number;
  starsByLevel: Record<number, number>;
  bestTimeByLevel: Record<number, number>;
  totalClearedBoards: number;
}

export type ThemeMode = 'light' | 'dark';
