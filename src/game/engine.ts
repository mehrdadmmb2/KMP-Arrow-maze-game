import type {
  ArrowEntity,
  BoardShape,
  Direction,
  EscapeCheckResult,
  GridPoint,
  LevelBoard,
  LevelSpec,
} from './types';

export const MAX_HEARTS = 3;

export const DIR_VECTORS: Record<Direction, GridPoint> = {
  UP: { r: -1, c: 0 },
  DOWN: { r: 1, c: 0 },
  LEFT: { r: 0, c: -1 },
  RIGHT: { r: 0, c: 1 },
};

export const ALL_DIRECTIONS: Direction[] = ['UP', 'DOWN', 'LEFT', 'RIGHT'];

/** Deterministic seeded PRNG (Mulberry32) */
export function createRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function pointKey(r: number, c: number): string {
  return `${r},${c}`;
}

export function directionFromStep(from: GridPoint, to: GridPoint): Direction {
  const dr = to.r - from.r;
  const dc = to.c - from.c;
  if (dr === -1 && dc === 0) return 'UP';
  if (dr === 1 && dc === 0) return 'DOWN';
  if (dr === 0 && dc === -1) return 'LEFT';
  if (dr === 0 && dc === 1) return 'RIGHT';
  throw new Error(`Invalid orthogonal step from (${from.r},${from.c}) to (${to.r},${to.c})`);
}

/** Generate silhouette cell masks matching Arrows – Puzzle Escape shaped boards */
export function createBoardMask(rows: number, cols: number, shape: BoardShape): boolean[][] {
  const mask: boolean[][] = Array.from({ length: rows }, () => Array(cols).fill(false));
  const cr = (rows - 1) / 2;
  const cc = (cols - 1) / 2;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      let active = true;
      const nr = rows > 1 ? (r - cr) / (rows / 2) : 0; // roughly [-1, 1]
      const nc = cols > 1 ? (c - cc) / (cols / 2) : 0;

      switch (shape) {
        case 'square':
        case 'rect':
          active = true;
          break;

        case 'diamond': {
          const dist = Math.abs(r - cr) / (rows / 2) + Math.abs(c - cc) / (cols / 2);
          active = dist <= 1.08;
          break;
        }

        case 'cross': {
          const inVerticalArm = Math.abs(c - cc) <= cols * 0.24;
          const inHorizontalArm = Math.abs(r - cr) <= rows * 0.24;
          active = inVerticalArm || inHorizontalArm;
          break;
        }

        case 'frame': {
          const isOuterRing =
            r <= 1 || r >= rows - 2 || c <= 1 || c >= cols - 2;
          active = isOuterRing;
          break;
        }

        case 'hourglass': {
          const yNorm = Math.abs(nr);
          const halfWidth = 0.28 + 0.72 * yNorm;
          active = Math.abs(nc) <= halfWidth + 0.08;
          break;
        }

        case 'heart': {
          // Implicit heart equation mapped cleanly onto grid coordinates
          const x = nc * 1.24;
          const y = -nr * 1.22 + 0.14;
          const val = Math.pow(x * x + y * y - 1, 3) - x * x * Math.pow(y, 3);
          active = val <= 0.08;
          break;
        }

        case 'star': {
          const dist = Math.hypot(nr, nc);
          const angle = Math.atan2(nr, nc);
          const radius = 0.72 + 0.34 * Math.cos(5 * angle - Math.PI / 2);
          active = dist <= radius;
          break;
        }
      }

      mask[r][c] = active;
    }
  }

  return mask;
}

/** Build lookup map from "r,c" -> arrowId */
export function buildOccupancyMap(arrows: ArrowEntity[]): Map<string, string> {
  const occ = new Map<string, string>();
  for (const arrow of arrows) {
    for (const cell of arrow.cells) {
      occ.set(pointKey(cell.r, cell.c), arrow.id);
    }
  }
  return occ;
}

/**
 * Exact Arrows – Puzzle Escape movement rule:
 * Cast a straight ray from the arrowhead cell in `arrow.dir` to the board edge.
 * If any cell on the ray is occupied by ANY active arrow (including self), it is blocked.
 */
export function checkArrowEscape(
  arrow: ArrowEntity,
  activeArrows: ArrowEntity[],
  rows: number,
  cols: number,
  precomputedOcc?: Map<string, string>
): EscapeCheckResult {
  const occ = precomputedOcc ?? buildOccupancyMap(activeArrows);
  const head = arrow.cells[arrow.cells.length - 1];
  const vec = DIR_VECTORS[arrow.dir];
  const ray: GridPoint[] = [];

  let r = head.r + vec.r;
  let c = head.c + vec.c;
  while (r >= 0 && r < rows && c >= 0 && c < cols) {
    const pt = { r, c };
    ray.push(pt);
    const occupant = occ.get(pointKey(r, c));
    if (occupant !== undefined) {
      return {
        canEscape: false,
        ray,
        blockerCell: pt,
        blockerArrowId: occupant,
      };
    }
    r += vec.r;
    c += vec.c;
  }

  return {
    canEscape: true,
    ray,
  };
}

/** Check if an arrow's own body lies along its forward exit ray */
export function isSelfBlocking(arrow: ArrowEntity, rows: number, cols: number): boolean {
  const ownSet = new Set(arrow.cells.map((p) => pointKey(p.r, p.c)));
  const head = arrow.cells[arrow.cells.length - 1];
  const vec = DIR_VECTORS[arrow.dir];
  let r = head.r + vec.r;
  let c = head.c + vec.c;
  while (r >= 0 && r < rows && c >= 0 && c < cols) {
    if (ownSet.has(pointKey(r, c))) return true;
    r += vec.r;
    c += vec.c;
  }
  return false;
}

export interface SolveResult {
  solvable: boolean;
  peelOrder: string[];
  /** Number of sequential waves needed if all currently clear arrows peel simultaneously */
  waveDepth: number;
  remainingIds: string[];
}

/**
 * Deterministic topological peel solver.
 * Because arrow removal is monotone (clearing an arrow can never block another),
 * a board is solvable iff iterative peeling removes every arrow.
 */
export function solveBoard(arrows: ArrowEntity[], rows: number, cols: number): SolveResult {
  let remaining = arrows.slice();
  const peelOrder: string[] = [];
  let waveDepth = 0;

  while (remaining.length > 0) {
    const occ = buildOccupancyMap(remaining);
    const clearWave: ArrowEntity[] = [];

    for (const arrow of remaining) {
      if (checkArrowEscape(arrow, remaining, rows, cols, occ).canEscape) {
        clearWave.push(arrow);
      }
    }

    if (clearWave.length === 0) {
      return {
        solvable: false,
        peelOrder,
        waveDepth,
        remainingIds: remaining.map((a) => a.id),
      };
    }

    waveDepth += 1;
    const clearIds = new Set(clearWave.map((a) => a.id));
    for (const a of clearWave) {
      peelOrder.push(a.id);
    }
    remaining = remaining.filter((a) => !clearIds.has(a.id));
  }

  return {
    solvable: true,
    peelOrder,
    waveDepth,
    remainingIds: [],
  };
}

/** Pick the most helpful escapable arrow for the Hint button (prefers one that unblocks the most other arrows) */
export function pickHintArrow(
  activeArrows: ArrowEntity[],
  rows: number,
  cols: number
): ArrowEntity | null {
  if (activeArrows.length === 0) return null;
  const occ = buildOccupancyMap(activeArrows);
  const escapable = activeArrows.filter(
    (a) => checkArrowEscape(a, activeArrows, rows, cols, occ).canEscape
  );
  if (escapable.length === 0) return null;

  // Score each escapable arrow by how many remaining arrows it currently blocks directly
  let best = escapable[0];
  let bestScore = -1;

  for (const candidate of escapable) {
    const reduced = activeArrows.filter((a) => a.id !== candidate.id);
    const reducedOcc = buildOccupancyMap(reduced);
    let newlyFreed = 0;
    for (const other of reduced) {
      if (checkArrowEscape(other, reduced, rows, cols, reducedOcc).canEscape) {
        newlyFreed += 1;
      }
    }
    // Slight preference for longer snakes as tie-breaker
    const score = newlyFreed * 10 + candidate.cells.length;
    if (score > bestScore) {
      bestScore = score;
      best = candidate;
    }
  }

  return best;
}

/** Assign contrasting ink colors to neighboring arrows via greedy graph coloring */
export function assignDistinctColors(arrows: ArrowEntity[], paletteSize = 6): ArrowEntity[] {
  const occ = buildOccupancyMap(arrows);
  const colorById = new Map<string, number>();

  for (let i = 0; i < arrows.length; i++) {
    const arrow = arrows[i];
    const neighborColors = new Set<number>();

    for (const cell of arrow.cells) {
      for (const dir of ALL_DIRECTIONS) {
        const vec = DIR_VECTORS[dir];
        const nid = occ.get(pointKey(cell.r + vec.r, cell.c + vec.c));
        if (nid && nid !== arrow.id && colorById.has(nid)) {
          neighborColors.add(colorById.get(nid)!);
        }
      }
    }

    let chosen = i % paletteSize;
    for (let offset = 0; offset < paletteSize; offset++) {
      const candidate = (i + offset) % paletteSize;
      if (!neighborColors.has(candidate)) {
        chosen = candidate;
        break;
      }
    }
    colorById.set(arrow.id, chosen);
  }

  return arrows.map((a) => ({
    ...a,
    colorIndex: colorById.get(a.id) ?? a.colorIndex,
  }));
}

/** Generate a single candidate winding arrow starting from `start` within unoccupied mask cells */
function growCandidateSnake(
  start: GridPoint,
  targetLen: number,
  turnChance: number,
  mask: boolean[][],
  occ: Map<string, string>,
  rows: number,
  cols: number,
  rng: () => number
): GridPoint[] | null {
  const cells: GridPoint[] = [start];
  const used = new Set<string>([pointKey(start.r, start.c)]);
  let lastDir: Direction | null = null;

  for (let step = 1; step < targetLen; step++) {
    const cur = cells[cells.length - 1];
    const neighbors: Array<{ pt: GridPoint; dir: Direction; weight: number }> = [];

    for (const dir of ALL_DIRECTIONS) {
      const vec = DIR_VECTORS[dir];
      const nr = cur.r + vec.r;
      const nc = cur.c + vec.c;
      if (nr < 0 || nr >= rows || nc < 0 || nc >= cols) continue;
      if (!mask[nr][nc]) continue;
      const k = pointKey(nr, nc);
      if (occ.has(k) || used.has(k)) continue;

      let weight = 1;
      if (lastDir !== null) {
        if (dir === lastDir) {
          weight = 1 - turnChance;
        } else {
          weight = turnChance * 0.85;
        }
      }
      neighbors.push({ pt: { r: nr, c: nc }, dir, weight: Math.max(0.05, weight) });
    }

    if (neighbors.length === 0) break;

    const totalW = neighbors.reduce((acc, n) => acc + n.weight, 0);
    let pick = rng() * totalW;
    let chosen = neighbors[0];
    for (const n of neighbors) {
      pick -= n.weight;
      if (pick <= 0) {
        chosen = n;
        break;
      }
    }

    cells.push(chosen.pt);
    used.add(pointKey(chosen.pt.r, chosen.pt.c));
    lastDir = chosen.dir;
  }

  return cells.length >= 2 ? cells : null;
}

/**
 * Construct a tightly packed, guaranteed-solvable level with winding curved arrows
 * and genuine multi-step interlocking dependency depth.
 */
export function buildLevelBoard(spec: LevelSpec): LevelBoard {
  const mask = createBoardMask(spec.rows, spec.cols, spec.shape);

  if (spec.handcrafted && spec.handcrafted.length > 0) {
    const arrows: ArrowEntity[] = spec.handcrafted.map((entry, idx) => {
      const cells = entry.cells.map(([r, c]) => ({ r, c }));
      const dir = directionFromStep(cells[cells.length - 2], cells[cells.length - 1]);
      return {
        id: `arrow-${spec.id}-${idx}`,
        cells,
        dir,
        colorIndex: entry.colorIndex ?? idx % 6,
      };
    });
    const solved = solveBoard(arrows, spec.rows, spec.cols);
    if (!solved.solvable) {
      throw new Error(`Handcrafted level ${spec.id} is not solvable!`);
    }
    return {
      id: spec.id,
      name: spec.name,
      chapter: spec.chapter,
      rows: spec.rows,
      cols: spec.cols,
      shape: spec.shape,
      mask,
      arrows,
      maxDependencyDepth: solved.waveDepth,
      monochrome: Boolean(spec.monochrome),
    };
  }

  const rng = createRng(spec.seed);
  const arrows: ArrowEntity[] = [];
  const occ = new Map<string, string>();
  let nextIdx = 0;

  // Collect all active mask cells
  const allActiveCells: GridPoint[] = [];
  for (let r = 0; r < spec.rows; r++) {
    for (let c = 0; c < spec.cols; c++) {
      if (mask[r][c]) allActiveCells.push({ r, c });
    }
  }

  const shuffle = <T,>(arr: T[]): T[] => {
    const copy = arr.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  };

  // Pass 1: Grow long winding snakes while preferring interlocking placements
  const maxPasses = 3;
  for (let pass = 0; pass < maxPasses; pass++) {
    const candidatesStart = shuffle(allActiveCells);
    const minLen = pass === 0 ? spec.minArrowLen : 2;
    const maxLen = pass === 0 ? spec.maxArrowLen : Math.max(3, Math.floor(spec.maxArrowLen * 0.7));

    for (const start of candidatesStart) {
      if (occ.has(pointKey(start.r, start.c))) continue;

      let bestCandidate: ArrowEntity | null = null;
      let bestCandidateScore = -Infinity;

      const attempts = pass === 0 ? 10 : 6;
      for (let attempt = 0; attempt < attempts; attempt++) {
        const targetLen =
          minLen + Math.floor(rng() * (Math.max(minLen, maxLen) - minLen + 1));
        const rawCells = growCandidateSnake(
          start,
          targetLen,
          spec.turnChance,
          mask,
          occ,
          spec.rows,
          spec.cols,
          rng
        );
        if (!rawCells || rawCells.length < 2) continue;

        // Try both orientations of the grown path (normal and reversed) to maximize interlocking + solvability
        const orientations = [rawCells, rawCells.slice().reverse()];
        for (const cells of orientations) {
          const dir = directionFromStep(cells[cells.length - 2], cells[cells.length - 1]);
          const arrow: ArrowEntity = {
            id: `arrow-${spec.id}-${nextIdx}`,
            cells,
            dir,
            colorIndex: nextIdx % 6,
          };

          if (isSelfBlocking(arrow, spec.rows, spec.cols)) continue;

          // Verify placing this arrow preserves 100% solvability (acyclic blocking graph)
          const nextArrows = [...arrows, arrow];
          const solveCheck = solveBoard(nextArrows, spec.rows, spec.cols);
          if (!solveCheck.solvable) continue;

          // Score candidate: reward length, bends, and interlocking dependency depth
          let bends = 0;
          for (let i = 1; i < cells.length - 1; i++) {
            const d1 = directionFromStep(cells[i - 1], cells[i]);
            const d2 = directionFromStep(cells[i], cells[i + 1]);
            if (d1 !== d2) bends += 1;
          }
          const isBlocked = !checkArrowEscape(arrow, nextArrows, spec.rows, spec.cols).canEscape;
          const score =
            cells.length * 2.2 +
            bends * 1.4 +
            (isBlocked ? 3.5 : 0) +
            solveCheck.waveDepth * 1.6 +
            rng() * 0.4;

          if (score > bestCandidateScore) {
            bestCandidateScore = score;
            bestCandidate = arrow;
          }
        }
      }

      if (bestCandidate) {
        arrows.push(bestCandidate);
        for (const pt of bestCandidate.cells) {
          occ.set(pointKey(pt.r, pt.c), bestCandidate.id);
        }
        nextIdx += 1;
      }
    }
  }

  // Color neighboring arrows distinctly unless monochrome mode
  const colored = spec.monochrome
    ? arrows.map((a) => ({ ...a, colorIndex: 0 }))
    : assignDistinctColors(arrows, 6);

  const finalSolve = solveBoard(colored, spec.rows, spec.cols);

  return {
    id: spec.id,
    name: spec.name,
    chapter: spec.chapter,
    rows: spec.rows,
    cols: spec.cols,
    shape: spec.shape,
    mask,
    arrows: colored,
    maxDependencyDepth: finalSolve.waveDepth,
    monochrome: Boolean(spec.monochrome),
  };
}

/** Calculate 1-3 star mastery rating from hearts remaining */
export function computeStars(heartsRemaining: number): number {
  if (heartsRemaining >= 3) return 3;
  if (heartsRemaining === 2) return 2;
  return 1;
}

export interface Point2D {
  x: number;
  y: number;
}

/**
 * Sample a contiguous sub-curve along a polyline from `startDist` to `endDist`.
 * Used to slither curved arrows smoothly along their exact bent track and out along their head ray.
 */
export function samplePolylineSlice(
  points: Point2D[],
  startDist: number,
  endDist: number
): Point2D[] {
  if (points.length < 2 || endDist <= startDist) return [];

  // Cumulative segment lengths
  const cumLen: number[] = [0];
  for (let i = 1; i < points.length; i++) {
    const segLen = Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y);
    cumLen.push(cumLen[i - 1] + segLen);
  }
  const totalLen = cumLen[cumLen.length - 1];
  if (totalLen <= 0) return [];

  const clampedStart = Math.max(0, Math.min(totalLen, startDist));
  const clampedEnd = Math.max(clampedStart, Math.min(totalLen, endDist));
  if (clampedEnd - clampedStart < 0.001) return [];

  const sampleAt = (d: number): Point2D => {
    for (let i = 1; i < cumLen.length; i++) {
      if (d <= cumLen[i] || i === cumLen.length - 1) {
        const segStart = cumLen[i - 1];
        const segLen = cumLen[i] - segStart;
        const t = segLen > 0 ? Math.max(0, Math.min(1, (d - segStart) / segLen)) : 0;
        return {
          x: points[i - 1].x + (points[i].x - points[i - 1].x) * t,
          y: points[i - 1].y + (points[i].y - points[i - 1].y) * t,
        };
      }
    }
    return points[points.length - 1];
  };

  const result: Point2D[] = [sampleAt(clampedStart)];

  for (let i = 1; i < cumLen.length - 1; i++) {
    if (cumLen[i] > clampedStart + 0.001 && cumLen[i] < clampedEnd - 0.001) {
      result.push({ x: points[i].x, y: points[i].y });
    }
  }

  result.push(sampleAt(clampedEnd));
  return result;
}
