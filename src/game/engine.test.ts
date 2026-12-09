import test from 'node:test';
import assert from 'node:assert/strict';
import {
  checkArrowEscape,
  computeStars,
  createBoardMask,
  directionFromStep,
  isSelfBlocking,
  pickHintArrow,
  samplePolylineSlice,
  solveBoard,
} from './engine';
import { CAMPAIGN_LEVELS, buildCustomLevel, getCampaignLevel } from './levels';
import { DEFAULT_PROGRESS, recordLevelVictory } from './storage';
import { KMP_PROJECT_FILES } from '../kmp/kmpProjectFiles';
import { createZipArchive } from '../kmp/zipBuilder';
import type { ArrowEntity, BoardShape } from './types';

test('checkArrowEscape detects clear escape vs blocked collision accurately', () => {
  const blocker: ArrowEntity = {
    id: 'a1',
    cells: [
      { r: 0, c: 2 },
      { r: 0, c: 3 },
    ],
    dir: 'RIGHT',
    colorIndex: 0,
  };
  const blocked: ArrowEntity = {
    id: 'a2',
    cells: [
      { r: 1, c: 0 },
      { r: 0, c: 0 },
      { r: 0, c: 1 },
    ],
    dir: 'RIGHT',
    colorIndex: 1,
  };

  const r1 = checkArrowEscape(blocker, [blocker, blocked], 4, 4);
  assert.equal(r1.canEscape, true);

  const r2 = checkArrowEscape(blocked, [blocker, blocked], 4, 4);
  assert.equal(r2.canEscape, false);
  assert.equal(r2.blockerArrowId, 'a1');
  assert.deepEqual(r2.blockerCell, { r: 0, c: 2 });

  // Once blocker escapes, blocked becomes free
  const r2After = checkArrowEscape(blocked, [blocked], 4, 4);
  assert.equal(r2After.canEscape, true);
});

test('isSelfBlocking detects when a U-turn arrow points back into its own body', () => {
  const selfBlocked: ArrowEntity = {
    id: 'u-turn',
    cells: [
      { r: 0, c: 0 },
      { r: 0, c: 1 },
      { r: 1, c: 1 },
      { r: 2, c: 1 },
      { r: 2, c: 0 },
      { r: 1, c: 0 },
    ],
    dir: 'UP', // Points directly at (0,0) which is its own tail!
    colorIndex: 0,
  };
  assert.equal(isSelfBlocking(selfBlocked, 4, 4), true);
});

test('all 20 campaign levels are 100% solvable, non-overlapping, orthogonal, and within mask', () => {
  assert.equal(CAMPAIGN_LEVELS.length, 20);

  for (const spec of CAMPAIGN_LEVELS) {
    const board = getCampaignLevel(spec.id);
    assert.ok(board.arrows.length >= 4, `Level ${spec.id} should have at least 4 arrows`);

    const seenCells = new Set<string>();
    for (const arrow of board.arrows) {
      assert.ok(arrow.cells.length >= 2, `Arrow ${arrow.id} must have >= 2 cells`);
      assert.equal(isSelfBlocking(arrow, board.rows, board.cols), false);

      for (let i = 0; i < arrow.cells.length; i++) {
        const pt = arrow.cells[i];
        assert.equal(board.mask[pt.r]?.[pt.c], true, `Cell (${pt.r},${pt.c}) outside mask in level ${spec.id}`);
        const key = `${pt.r},${pt.c}`;
        assert.equal(seenCells.has(key), false, `Overlapping cell ${key} in level ${spec.id}`);
        seenCells.add(key);

        if (i > 0) {
          // Throws if non-orthogonal
          const dir = directionFromStep(arrow.cells[i - 1], pt);
          if (i === arrow.cells.length - 1) {
            assert.equal(dir, arrow.dir);
          }
        }
      }
    }

    const solved = solveBoard(board.arrows, board.rows, board.cols);
    assert.equal(solved.solvable, true, `Level ${spec.id} (${spec.name}) must be solvable`);
    assert.equal(solved.peelOrder.length, board.arrows.length);
  }
});

test('custom board generator produces solvable boards for every silhouette shape', () => {
  const shapes: BoardShape[] = ['square', 'heart', 'diamond', 'cross', 'frame', 'hourglass', 'star'];
  for (const shape of shapes) {
    const mask = createBoardMask(9, 9, shape);
    const activeCount = mask.flat().filter(Boolean).length;
    assert.ok(activeCount >= 16, `Shape ${shape} should have >= 16 active cells`);

    const board = buildCustomLevel({ shape, size: 'medium', monochrome: false, seed: 777 });
    assert.ok(board.arrows.length >= 6, `Custom ${shape} board should have >= 6 arrows`);
    const solved = solveBoard(board.arrows, board.rows, board.cols);
    assert.equal(solved.solvable, true, `Custom ${shape} board must be solvable`);
  }
});

test('pickHintArrow always selects an immediately escapable arrow until board is cleared', () => {
  const board = getCampaignLevel(7); // Heartstrings
  let remaining = board.arrows.slice();
  let steps = 0;

  while (remaining.length > 0) {
    const hint = pickHintArrow(remaining, board.rows, board.cols);
    assert.ok(hint !== null, 'Hint must exist on solvable board');
    const check = checkArrowEscape(hint!, remaining, board.rows, board.cols);
    assert.equal(check.canEscape, true, 'Hinted arrow must be escapable');
    remaining = remaining.filter((a) => a.id !== hint!.id);
    steps += 1;
  }

  assert.equal(steps, board.arrows.length);
});

test('samplePolylineSlice extracts exact sub-curve along bent rail', () => {
  // L-shaped rail of length 10 + 10 = 20
  const rail = [
    { x: 0, y: 0 },
    { x: 10, y: 0 },
    { x: 10, y: 10 },
  ];

  // Slice from 5 to 15 should pass through (5,0) -> (10,0) -> (10,5)
  const slice = samplePolylineSlice(rail, 5, 15);
  assert.equal(slice.length, 3);
  assert.deepEqual(slice[0], { x: 5, y: 0 });
  assert.deepEqual(slice[1], { x: 10, y: 0 });
  assert.deepEqual(slice[2], { x: 10, y: 5 });
});

test('computeStars and campaign progression unlock next level cleanly', () => {
  assert.equal(computeStars(3), 3);
  assert.equal(computeStars(2), 2);
  assert.equal(computeStars(1), 1);

  const next = recordLevelVictory(DEFAULT_PROGRESS, 1, 3, 18, 20, false);
  assert.equal(next.highestUnlockedLevel, 2);
  assert.equal(next.starsByLevel[1], 3);
  assert.equal(next.bestTimeByLevel[1], 18);
  assert.equal(next.totalClearedBoards, 1);

  // Replaying with fewer stars or slower time preserves best record
  const replay = recordLevelVictory(next, 1, 2, 25, 20, false);
  assert.equal(replay.starsByLevel[1], 3);
  assert.equal(replay.bestTimeByLevel[1], 18);
});

test('createZipArchive creates a valid PKZIP archive containing all KMP project files', () => {
  const bytes = createZipArchive(
    KMP_PROJECT_FILES.map((f) => ({ path: f.path, content: f.content }))
  );
  assert.ok(bytes.length > 5000);
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  // Local file header signature PK\x03\x04
  assert.equal(view.getUint32(0, true), 0x04034b50);
  // EOCD signature PK\x05\x06 at last 22 bytes
  assert.equal(view.getUint32(bytes.length - 22, true), 0x06054b50);
  // Entry count matches KMP_PROJECT_FILES.length
  assert.equal(view.getUint16(bytes.length - 12, true), KMP_PROJECT_FILES.length);
});
