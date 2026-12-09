import React, { useEffect, useRef } from 'react';
import {
  DIR_VECTORS,
  Point2D,
  samplePolylineSlice,
} from '../game/engine';
import type {
  ArrowEntity,
  GameShellState,
  GridPoint,
  LevelBoard,
  ThemeMode,
} from '../game/types';

export interface EscapingAnim {
  arrow: ArrowEntity;
  elapsed: number;
  duration: number;
}

export interface RecoilAnim {
  arrowId: string;
  blockerCell: GridPoint;
  elapsed: number;
  duration: number;
}

export interface ArrowsCanvasHandle {
  triggerEscape: (arrow: ArrowEntity) => void;
  triggerRecoil: (arrowId: string, blockerCell: GridPoint) => void;
  resetAnimations: () => void;
}

interface ArrowsCanvasProps {
  board: LevelBoard;
  activeArrows: ArrowEntity[];
  shellState: GameShellState;
  theme: ThemeMode;
  hintArrowId: string | null;
  focusedArrowId: string | null;
  showSightlines: boolean;
  onTapArrow: (arrowId: string) => void;
  handleRef: React.MutableRefObject<ArrowsCanvasHandle | null>;
}

const LIGHT_INK_PALETTE = [
  '#1E2430', // Deep Architectural Ink
  '#2563EB', // Cobalt Blue
  '#0D9488', // Deep Teal
  '#D97706', // Drafting Ochre
  '#7C3AED', // Indigo Plum
  '#C2410C', // Burnt Sienna
];

const DARK_INK_PALETTE = [
  '#F1F5F9', // Crisp Chalk
  '#60A5FA', // Sky Cobalt
  '#2DD4BF', // Mint Teal
  '#FBBF24', // Warm Amber
  '#A78BFA', // Soft Violet
  '#FB923C', // Warm Copper
];

interface Particle {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  radius: number;
  color: string;
}

interface ImpactRing {
  active: boolean;
  x: number;
  y: number;
  life: number;
  maxLife: number;
  maxRadius: number;
  color: string;
}

const PARTICLE_POOL_SIZE = 72;
const RING_POOL_SIZE = 8;

interface BoardLayout {
  originX: number;
  originY: number;
  cellSize: number;
}

function computeBoardLayout(
  width: number,
  height: number,
  rows: number,
  cols: number,
  shellState: GameShellState
): BoardLayout {
  if (shellState === 'title') {
    const isWide = width >= 900;
    const availW = isWide ? width * 0.48 : width * 0.84;
    const availH = isWide ? height * 0.7 : height * 0.42;
    const cellSize = Math.max(18, Math.min(availW / cols, availH / rows, 62));
    const boardW = cellSize * cols;
    const boardH = cellSize * rows;
    const centerX = isWide ? width * 0.68 : width * 0.5;
    const centerY = isWide ? height * 0.5 : height * 0.28;
    return {
      originX: centerX - boardW / 2,
      originY: centerY - boardH / 2,
      cellSize,
    };
  }

  const topSafe = width < 640 ? 96 : 104;
  const bottomSafe = width < 640 ? 64 : 68;
  const sidePad = Math.max(20, Math.min(width * 0.08, 64));
  const availW = Math.max(160, width - sidePad * 2);
  const availH = Math.max(160, height - topSafe - bottomSafe);
  const cellSize = Math.max(20, Math.min(availW / cols, availH / rows, 84));
  const boardW = cellSize * cols;
  const boardH = cellSize * rows;

  return {
    originX: (width - boardW) / 2,
    originY: topSafe + (availH - boardH) / 2,
    cellSize,
  };
}

function buildArrowRail(
  arrow: ArrowEntity,
  layout: BoardLayout,
  extraCells: number
): Point2D[] {
  const pts: Point2D[] = arrow.cells.map((cell) => ({
    x: layout.originX + (cell.c + 0.5) * layout.cellSize,
    y: layout.originY + (cell.r + 0.5) * layout.cellSize,
  }));
  const head = arrow.cells[arrow.cells.length - 1];
  const vec = DIR_VECTORS[arrow.dir];
  pts.push({
    x: layout.originX + (head.c + vec.c * extraCells + 0.5) * layout.cellSize,
    y: layout.originY + (head.r + vec.r * extraCells + 0.5) * layout.cellSize,
  });
  return pts;
}

/** Draw a smooth filleted architectural arrow polyline with crisp open chevron head */
function drawCurvedArrow(
  ctx: CanvasRenderingContext2D,
  pts: Point2D[],
  color: string,
  cellSize: number,
  options: {
    alpha?: number;
    scaleWidth?: number;
    glowColor?: string;
  } = {}
): void {
  if (pts.length < 2) return;
  const alpha = options.alpha ?? 1;
  if (alpha <= 0.01) return;

  const baseStroke = Math.max(4, Math.min(13, cellSize * 0.165));
  const strokeW = baseStroke * (options.scaleWidth ?? 1);
  const cornerRadius = Math.min(cellSize * 0.34, 24);

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const traceBody = () => {
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length - 1; i++) {
      const prev = pts[i - 1];
      const curr = pts[i];
      const next = pts[i + 1];
      const d1 = Math.hypot(curr.x - prev.x, curr.y - prev.y);
      const d2 = Math.hypot(next.x - curr.x, next.y - curr.y);
      const r = Math.min(cornerRadius, d1 * 0.45, d2 * 0.45);
      if (r < 0.5) {
        ctx.lineTo(curr.x, curr.y);
      } else {
        const p1x = curr.x - ((curr.x - prev.x) / d1) * r;
        const p1y = curr.y - ((curr.y - prev.y) / d1) * r;
        const p2x = curr.x + ((next.x - curr.x) / d2) * r;
        const p2y = curr.y + ((next.y - curr.y) / d2) * r;
        ctx.lineTo(p1x, p1y);
        ctx.quadraticCurveTo(curr.x, curr.y, p2x, p2y);
      }
    }
    const last = pts[pts.length - 1];
    ctx.lineTo(last.x, last.y);
  };

  if (options.glowColor) {
    traceBody();
    ctx.strokeStyle = options.glowColor;
    ctx.lineWidth = strokeW + Math.max(6, cellSize * 0.14);
    ctx.stroke();
  }

  traceBody();
  ctx.strokeStyle = color;
  ctx.lineWidth = strokeW;
  ctx.stroke();

  const tip = pts[pts.length - 1];
  const beforeTip = pts[pts.length - 2];
  const angle = Math.atan2(tip.y - beforeTip.y, tip.x - beforeTip.x);
  const headLen = Math.max(8, Math.min(22, cellSize * 0.285)) * (options.scaleWidth ?? 1);
  const spread = 0.56;

  const wing1X = tip.x - Math.cos(angle - spread) * headLen;
  const wing1Y = tip.y - Math.sin(angle - spread) * headLen;
  const wing2X = tip.x - Math.cos(angle + spread) * headLen;
  const wing2Y = tip.y - Math.sin(angle + spread) * headLen;

  ctx.beginPath();
  ctx.moveTo(wing1X, wing1Y);
  ctx.lineTo(tip.x, tip.y);
  ctx.lineTo(wing2X, wing2Y);
  ctx.strokeStyle = color;
  ctx.lineWidth = strokeW;
  ctx.stroke();

  const backX = tip.x - Math.cos(angle) * (headLen * 0.52);
  const backY = tip.y - Math.sin(angle) * (headLen * 0.52);
  ctx.beginPath();
  ctx.moveTo(tip.x, tip.y);
  ctx.lineTo(wing1X, wing1Y);
  ctx.lineTo(backX, backY);
  ctx.lineTo(wing2X, wing2Y);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();

  ctx.restore();
}

export const ArrowsCanvas: React.FC<ArrowsCanvasProps> = ({
  board,
  activeArrows,
  shellState,
  theme,
  hintArrowId,
  focusedArrowId,
  showSightlines,
  onTapArrow,
  handleRef,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const requestDrawRef = useRef<(() => void) | null>(null);

  const propsRef = useRef({
    board,
    activeArrows,
    shellState,
    theme,
    hintArrowId,
    focusedArrowId,
    showSightlines,
    onTapArrow,
  });
  propsRef.current = {
    board,
    activeArrows,
    shellState,
    theme,
    hintArrowId,
    focusedArrowId,
    showSightlines,
    onTapArrow,
  };

  // Trigger a redraw whenever any visual React prop changes
  useEffect(() => {
    requestDrawRef.current?.();
  }, [board, activeArrows, shellState, theme, hintArrowId, focusedArrowId, showSightlines]);

  const simRef = useRef({
    width: 1280,
    height: 800,
    dpr: 1,
    time: 0,
    hitstop: 0,
    trauma: 0,
    hoveredArrowId: null as string | null,
    pointerX: 0,
    pointerY: 0,
    pointerActive: false,
    escaping: [] as EscapingAnim[],
    recoils: [] as RecoilAnim[],
    particles: Array.from({ length: PARTICLE_POOL_SIZE }, (): Particle => ({
      active: false,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      life: 0,
      maxLife: 0.4,
      radius: 2,
      color: '#1E2430',
    })),
    particleCursor: 0,
    rings: Array.from({ length: RING_POOL_SIZE }, (): ImpactRing => ({
      active: false,
      x: 0,
      y: 0,
      life: 0,
      maxLife: 0.35,
      maxRadius: 36,
      color: '#E04F3E',
    })),
    ringCursor: 0,
    // Cached 1-tile background dot pattern (1 draw call instead of 1,200 arc calls per frame)
    patternKey: '',
    dotPattern: null as CanvasPattern | null,
  });

  useEffect(() => {
    const spawnParticles = (
      x: number,
      y: number,
      count: number,
      color: string,
      speedMin: number,
      speedMax: number,
      dirBiasX = 0,
      dirBiasY = 0
    ) => {
      const sim = simRef.current;
      for (let i = 0; i < count; i++) {
        const p = sim.particles[sim.particleCursor];
        sim.particleCursor = (sim.particleCursor + 1) % PARTICLE_POOL_SIZE;
        const angle = Math.random() * Math.PI * 2;
        const speed = speedMin + Math.random() * (speedMax - speedMin);
        p.active = true;
        p.x = x;
        p.y = y;
        p.vx = Math.cos(angle) * speed + dirBiasX;
        p.vy = Math.sin(angle) * speed + dirBiasY;
        p.life = 0;
        p.maxLife = 0.28 + Math.random() * 0.24;
        p.radius = 2.2 + Math.random() * 2.4;
        p.color = color;
      }
    };

    const spawnRing = (x: number, y: number, maxRadius: number, color: string) => {
      const sim = simRef.current;
      const ring = sim.rings[sim.ringCursor];
      sim.ringCursor = (sim.ringCursor + 1) % RING_POOL_SIZE;
      ring.active = true;
      ring.x = x;
      ring.y = y;
      ring.life = 0;
      ring.maxLife = 0.36;
      ring.maxRadius = maxRadius;
      ring.color = color;
    };

    handleRef.current = {
      triggerEscape: (arrow: ArrowEntity) => {
        const sim = simRef.current;
        const { board: b, theme: th, shellState: st } = propsRef.current;
        sim.escaping.push({ arrow, elapsed: 0, duration: 0.42 });

        const layout = computeBoardLayout(sim.width, sim.height, b.rows, b.cols, st);
        const head = arrow.cells[arrow.cells.length - 1];
        const vec = DIR_VECTORS[arrow.dir];
        const hx = layout.originX + (head.c + 0.5) * layout.cellSize;
        const hy = layout.originY + (head.r + 0.5) * layout.cellSize;
        const palette = th === 'dark' ? DARK_INK_PALETTE : LIGHT_INK_PALETTE;
        const color = b.monochrome ? palette[0] : palette[arrow.colorIndex % palette.length];
        spawnParticles(hx, hy, 7, color, 40, 125, vec.c * 140, vec.r * 140);
        requestDrawRef.current?.();
      },

      triggerRecoil: (arrowId: string, blockerCell: GridPoint) => {
        const sim = simRef.current;
        const { board: b, shellState: st } = propsRef.current;
        sim.recoils = sim.recoils.filter((r) => r.arrowId !== arrowId);
        sim.recoils.push({ arrowId, blockerCell, elapsed: 0, duration: 0.34 });
        sim.hitstop = 0.045;
        sim.trauma = Math.min(1, sim.trauma + 0.68);

        const layout = computeBoardLayout(sim.width, sim.height, b.rows, b.cols, st);
        const bx = layout.originX + (blockerCell.c + 0.5) * layout.cellSize;
        const by = layout.originY + (blockerCell.r + 0.5) * layout.cellSize;
        spawnParticles(bx, by, 14, '#E04F3E', 55, 190);
        spawnRing(bx, by, layout.cellSize * 0.78, '#E04F3E');
        requestDrawRef.current?.();
      },

      resetAnimations: () => {
        const sim = simRef.current;
        sim.escaping = [];
        sim.recoils = [];
        sim.hitstop = 0;
        sim.trauma = 0;
        for (const p of sim.particles) p.active = false;
        for (const r of sim.rings) r.active = false;
        requestDrawRef.current?.();
      },
    };
  }, [handleRef]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let ambientTimer: number | null = null;
    let lastTs = performance.now();

    const ensureDotPattern = (spacing: number, isDark: boolean) => {
      const sim = simRef.current;
      const rounded = Math.max(24, Math.round(spacing));
      const key = `${rounded}-${isDark ? 'd' : 'l'}`;
      if (sim.patternKey === key && sim.dotPattern) return sim.dotPattern;

      const tile = document.createElement('canvas');
      tile.width = rounded;
      tile.height = rounded;
      const tctx = tile.getContext('2d');
      if (tctx) {
        tctx.fillStyle = isDark ? 'rgba(255,255,255,0.05)' : 'rgba(24,26,31,0.055)';
        tctx.beginPath();
        tctx.arc(rounded / 2, rounded / 2, 1.35, 0, Math.PI * 2);
        tctx.fill();
        sim.dotPattern = ctx.createPattern(tile, 'repeat');
        sim.patternKey = key;
      }
      return sim.dotPattern;
    };

    const hasActiveBurstAnimation = () => {
      const sim = simRef.current;
      if (sim.escaping.length > 0 || sim.recoils.length > 0 || sim.trauma > 0.01 || sim.hitstop > 0) {
        return true;
      }
      for (let i = 0; i < PARTICLE_POOL_SIZE; i++) {
        if (sim.particles[i].active) return true;
      }
      for (let i = 0; i < RING_POOL_SIZE; i++) {
        if (sim.rings[i].active) return true;
      }
      return false;
    };

    const drawFrame = (ts: number) => {
      rafId = 0;
      const rawDt = (ts - lastTs) / 1000;
      lastTs = ts;
      const dt = Math.min(Math.max(rawDt, 0.001), 0.05);
      const sim = simRef.current;
      sim.time += dt;

      let simDt = dt;
      if (sim.hitstop > 0) {
        sim.hitstop = Math.max(0, sim.hitstop - dt);
        simDt = 0;
      }

      sim.trauma = Math.max(0, sim.trauma - dt * 2.6);

      for (let i = sim.escaping.length - 1; i >= 0; i--) {
        sim.escaping[i].elapsed += simDt;
        if (sim.escaping[i].elapsed >= sim.escaping[i].duration) {
          sim.escaping.splice(i, 1);
        }
      }

      for (let i = sim.recoils.length - 1; i >= 0; i--) {
        sim.recoils[i].elapsed += simDt;
        if (sim.recoils[i].elapsed >= sim.recoils[i].duration) {
          sim.recoils.splice(i, 1);
        }
      }

      for (let i = 0; i < PARTICLE_POOL_SIZE; i++) {
        const p = sim.particles[i];
        if (!p.active) continue;
        p.life += dt;
        if (p.life >= p.maxLife) {
          p.active = false;
          continue;
        }
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vx *= 0.92;
        p.vy *= 0.92;
      }

      for (let i = 0; i < RING_POOL_SIZE; i++) {
        const ring = sim.rings[i];
        if (!ring.active) continue;
        ring.life += dt;
        if (ring.life >= ring.maxLife) {
          ring.active = false;
        }
      }

      const {
        board: b,
        activeArrows: arrows,
        shellState: st,
        theme: th,
        hintArrowId: hintId,
        focusedArrowId: focusId,
        showSightlines: sightlines,
      } = propsRef.current;

      const isDark = th === 'dark';
      const palette = isDark ? DARK_INK_PALETTE : LIGHT_INK_PALETTE;
      const bgPaper = isDark ? '#121418' : '#F5F4EF';
      const activeDot = isDark ? '#343C4A' : '#CCC8BC';

      ctx.save();
      ctx.scale(sim.dpr, sim.dpr);

      // 1. Clean architectural paper backdrop + cached single-draw dot pattern
      ctx.fillStyle = bgPaper;
      ctx.fillRect(0, 0, sim.width, sim.height);

      const layout = computeBoardLayout(sim.width, sim.height, b.rows, b.cols, st);
      const pattern = ensureDotPattern(layout.cellSize, isDark);
      if (pattern) {
        ctx.save();
        ctx.fillStyle = pattern;
        ctx.fillRect(0, 0, sim.width, sim.height);
        ctx.restore();
      }

      const shakeMag = sim.trauma * sim.trauma * 8;
      const shakeX = shakeMag > 0.1 ? Math.sin(sim.time * 74) * shakeMag : 0;
      const shakeY = shakeMag > 0.1 ? Math.cos(sim.time * 88) * shakeMag : 0;

      let parallaxX = 0;
      let parallaxY = 0;
      if (st === 'title' && sim.pointerActive) {
        parallaxX = (sim.pointerX / sim.width - 0.5) * -10;
        parallaxY = (sim.pointerY / sim.height - 0.5) * -8;
      }

      ctx.translate(shakeX + parallaxX, shakeY + parallaxY);

      // 2. Active board cell dots batched into a single path fill
      const dotRadius = Math.max(2.3, layout.cellSize * 0.062);
      ctx.fillStyle = activeDot;
      ctx.beginPath();
      for (let r = 0; r < b.rows; r++) {
        for (let c = 0; c < b.cols; c++) {
          if (!b.mask[r]?.[c]) continue;
          const cx = layout.originX + (c + 0.5) * layout.cellSize;
          const cy = layout.originY + (r + 0.5) * layout.cellSize;
          ctx.moveTo(cx + dotRadius, cy);
          ctx.arc(cx, cy, dotRadius, 0, Math.PI * 2);
        }
      }
      ctx.fill();

      // Helper for dashed trajectory sightline clipped cleanly to viewport edge
      const drawRayGuide = (arrow: ArrowEntity, color: string, pulseAlpha: number) => {
        const head = arrow.cells[arrow.cells.length - 1];
        const vec = DIR_VECTORS[arrow.dir];
        const hx = layout.originX + (head.c + 0.5) * layout.cellSize;
        const hy = layout.originY + (head.r + 0.5) * layout.cellSize;
        const ex = vec.c > 0 ? sim.width : vec.c < 0 ? 0 : hx;
        const ey = vec.r > 0 ? sim.height : vec.r < 0 ? 0 : hy;

        ctx.save();
        ctx.strokeStyle = color;
        ctx.globalAlpha = pulseAlpha;
        ctx.lineWidth = Math.max(2, layout.cellSize * 0.055);
        ctx.setLineDash([6, 8]);
        ctx.lineDashOffset = -sim.time * 32;
        ctx.beginPath();
        ctx.moveTo(hx, hy);
        ctx.lineTo(ex, ey);
        ctx.stroke();
        ctx.restore();
      };

      // 3. Active arrows
      for (const arrow of arrows) {
        const isHint = st === 'playing' && arrow.id === hintId;
        const isHovered = (st === 'playing' || st === 'title') && arrow.id === sim.hoveredArrowId;
        const isFocused = st === 'playing' && arrow.id === focusId;
        const recoil = sim.recoils.find((r) => r.arrowId === arrow.id);

        if (isHint) {
          const pulse = 0.55 + 0.25 * Math.sin(sim.time * 4.8);
          drawRayGuide(arrow, isDark ? '#2DD4BF' : '#0D9488', pulse);
        } else if (st === 'playing' && sightlines && (isHovered || isFocused)) {
          drawRayGuide(arrow, isDark ? '#94A3B8' : '#64748B', 0.36);
        }

        const baseColor = b.monochrome
          ? palette[0]
          : palette[arrow.colorIndex % palette.length];
        const strokeColor = recoil ? '#E04F3E' : baseColor;

        let distOffset = 0;
        if (recoil) {
          const t = recoil.elapsed / recoil.duration;
          const curve =
            t < 0.25
              ? Math.sin((t / 0.25) * (Math.PI / 2))
              : Math.cos(((t - 0.25) / 0.75) * (Math.PI / 2));
          distOffset = curve * layout.cellSize * 0.42;
        } else if (st === 'title') {
          const phase = arrow.colorIndex * 1.1 + arrow.cells[0].r * 0.4;
          distOffset = (Math.sin(sim.time * 1.35 + phase) * 0.5 + 0.5) * layout.cellSize * 0.06;
        } else if (isHint) {
          distOffset = (Math.sin(sim.time * 5.2) * 0.5 + 0.5) * layout.cellSize * 0.09;
        }

        const rail = buildArrowRail(arrow, layout, 2);
        const bodyLen = (arrow.cells.length - 1) * layout.cellSize;
        const slice = samplePolylineSlice(rail, distOffset, distOffset + bodyLen);

        const glowColor = isHint
          ? isDark
            ? 'rgba(45, 212, 191, 0.28)'
            : 'rgba(13, 148, 136, 0.22)'
          : isFocused
            ? isDark
              ? 'rgba(241, 245, 249, 0.22)'
              : 'rgba(24, 26, 31, 0.16)'
            : isHovered
              ? isDark
                ? 'rgba(255, 255, 255, 0.11)'
                : 'rgba(24, 26, 31, 0.08)'
              : undefined;

        drawCurvedArrow(ctx, slice, strokeColor, layout.cellSize, {
          scaleWidth: isHovered || isHint || isFocused ? 1.09 : 1,
          glowColor,
        });
      }

      // 4. Escaping arrows slithering smoothly along their bent track off-screen
      const extraEscapeCells =
        Math.max(b.rows, b.cols) +
        Math.ceil(Math.max(sim.width, sim.height) / layout.cellSize);
      for (const anim of sim.escaping) {
        const t = Math.min(1, anim.elapsed / anim.duration);
        const eased =
          t < 0.12
            ? -(t / 0.12) * 0.014
            : Math.pow((t - 0.12) / 0.88, 2.05);

        const rail = buildArrowRail(anim.arrow, layout, extraEscapeCells);
        const bodyLen = (anim.arrow.cells.length - 1) * layout.cellSize;
        const travelSpan = extraEscapeCells * layout.cellSize;
        const startDist = Math.max(0, eased * travelSpan);
        const slice = samplePolylineSlice(rail, startDist, startDist + bodyLen);

        const baseColor = b.monochrome
          ? palette[0]
          : palette[anim.arrow.colorIndex % palette.length];
        const alpha = t > 0.72 ? Math.max(0, 1 - (t - 0.72) / 0.28) : 1;

        drawCurvedArrow(ctx, slice, baseColor, layout.cellSize, { alpha });
      }

      // 5. Impact rings
      for (let i = 0; i < RING_POOL_SIZE; i++) {
        const ring = sim.rings[i];
        if (!ring.active) continue;
        const t = ring.life / ring.maxLife;
        const radius = ring.maxRadius * (0.2 + 0.8 * (1 - Math.pow(1 - t, 3)));
        ctx.save();
        ctx.strokeStyle = ring.color;
        ctx.globalAlpha = Math.max(0, (1 - t) * 0.85);
        ctx.lineWidth = Math.max(1.5, 3.5 * (1 - t));
        ctx.beginPath();
        ctx.arc(ring.x, ring.y, radius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // 6. Pooled particles
      for (let i = 0; i < PARTICLE_POOL_SIZE; i++) {
        const p = sim.particles[i];
        if (!p.active) continue;
        const t = p.life / p.maxLife;
        ctx.save();
        ctx.fillStyle = p.color;
        ctx.globalAlpha = Math.max(0, 1 - t);
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius * (1 - t * 0.45), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      ctx.restore();

      // Schedule next frame: full 60Hz during active bursts, gentle 24fps during subtle ambient breathe, idle 0Hz otherwise
      if (hasActiveBurstAnimation()) {
        rafId = requestAnimationFrame(drawFrame);
      } else if (st === 'title' || (st === 'playing' && hintId !== null)) {
        ambientTimer = window.setTimeout(() => {
          ambientTimer = null;
          if (!rafId) rafId = requestAnimationFrame(drawFrame);
        }, 42);
      }
    };

    const scheduleDraw = () => {
      if (ambientTimer !== null) {
        window.clearTimeout(ambientTimer);
        ambientTimer = null;
      }
      if (!rafId) {
        lastTs = performance.now();
        rafId = requestAnimationFrame(drawFrame);
      }
    };

    requestDrawRef.current = scheduleDraw;

    const updateSize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(1, Math.floor(rect.width));
      const h = Math.max(1, Math.floor(rect.height));
      if (canvas.width !== Math.floor(w * dpr) || canvas.height !== Math.floor(h * dpr)) {
        canvas.width = Math.floor(w * dpr);
        canvas.height = Math.floor(h * dpr);
      }
      simRef.current.width = w;
      simRef.current.height = h;
      simRef.current.dpr = dpr;
      scheduleDraw();
    };

    updateSize();
    const ro = new ResizeObserver(updateSize);
    ro.observe(canvas);

    const hitTestArrow = (clientX: number, clientY: number): ArrowEntity | null => {
      const { board: b, activeArrows: arrows, shellState: st } = propsRef.current;
      const rect = canvas.getBoundingClientRect();
      const x = clientX - rect.left;
      const y = clientY - rect.top;
      const layout = computeBoardLayout(rect.width, rect.height, b.rows, b.cols, st);

      const col = Math.floor((x - layout.originX) / layout.cellSize);
      const row = Math.floor((y - layout.originY) / layout.cellSize);

      for (const arrow of arrows) {
        for (const cell of arrow.cells) {
          if (cell.r === row && cell.c === col) {
            return arrow;
          }
        }
      }

      let closest: ArrowEntity | null = null;
      let bestDist = layout.cellSize * 0.45;
      for (const arrow of arrows) {
        for (const cell of arrow.cells) {
          const cx = layout.originX + (cell.c + 0.5) * layout.cellSize;
          const cy = layout.originY + (cell.r + 0.5) * layout.cellSize;
          const d = Math.hypot(x - cx, y - cy);
          if (d < bestDist) {
            bestDist = d;
            closest = arrow;
          }
        }
      }
      return closest;
    };

    const onPointerMove = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      simRef.current.pointerX = e.clientX - rect.left;
      simRef.current.pointerY = e.clientY - rect.top;
      simRef.current.pointerActive = true;

      const prevHover = simRef.current.hoveredArrowId;
      if (propsRef.current.shellState === 'playing' || propsRef.current.shellState === 'title') {
        const hit = hitTestArrow(e.clientX, e.clientY);
        simRef.current.hoveredArrowId = hit?.id ?? null;
        canvas.style.cursor =
          propsRef.current.shellState === 'playing' && hit ? 'pointer' : 'default';
      } else {
        simRef.current.hoveredArrowId = null;
        canvas.style.cursor = 'default';
      }
      if (prevHover !== simRef.current.hoveredArrowId || propsRef.current.shellState === 'title') {
        scheduleDraw();
      }
    };

    const onPointerLeave = () => {
      simRef.current.pointerActive = false;
      if (simRef.current.hoveredArrowId !== null) {
        simRef.current.hoveredArrowId = null;
        scheduleDraw();
      }
      canvas.style.cursor = 'default';
    };

    const onPointerDown = (e: PointerEvent) => {
      if (e.button !== 0) return;
      if (propsRef.current.shellState !== 'playing') return;
      const hit = hitTestArrow(e.clientX, e.clientY);
      if (hit) {
        propsRef.current.onTapArrow(hit.id);
      }
    };

    canvas.addEventListener('pointermove', onPointerMove);
    canvas.addEventListener('pointerleave', onPointerLeave);
    canvas.addEventListener('pointerdown', onPointerDown);

    scheduleDraw();

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      if (ambientTimer !== null) window.clearTimeout(ambientTimer);
      ro.disconnect();
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerleave', onPointerLeave);
      canvas.removeEventListener('pointerdown', onPointerDown);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      data-testid="arrows-canvas"
      data-level-id={board.id}
      data-active-arrows={activeArrows.length}
      data-hint-arrow={hintArrowId ?? ''}
      className="fixed inset-0 w-full h-full block select-none"
      aria-label={`Arrows puzzle board for ${board.name} with ${activeArrows.length} arrows remaining`}
    />
  );
};
