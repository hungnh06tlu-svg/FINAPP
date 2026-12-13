import test from 'node:test';
import assert from 'node:assert/strict';
import {
  hammingDistance,
  isValidWord,
  shortestLadderLength,
} from './dictionary';
import {PUZZLES, getDailyPuzzle, getPracticePuzzle} from './puzzles';
import {
  applyHintTier,
  backspaceLetter,
  buildShareGrid,
  createInitialState,
  inputLetter,
  selectRow,
  submitActiveRow,
} from './engine';
import {applyGameOutcomeToStats, createDefaultStats} from './storage';

test('all curated puzzles are valid 5-step word ladders with no shorter shortcuts', () => {
  assert.ok(PUZZLES.length >= 25, 'Expected at least 25 curated puzzles');
  const seenIds = new Set<string>();
  for (const puzzle of PUZZLES) {
    assert.ok(!seenIds.has(puzzle.id), `Duplicate puzzle id: ${puzzle.id}`);
    seenIds.add(puzzle.id);

    const chain = [puzzle.start, ...puzzle.solution, puzzle.goal];
    assert.equal(chain.length, 6);
    for (const word of chain) {
      assert.equal(
        isValidWord(word),
        true,
        `Word "${word}" in puzzle ${puzzle.id} must be in VALID_WORDS`
      );
    }
    for (let i = 1; i < chain.length; i++) {
      assert.equal(
        hammingDistance(chain[i - 1], chain[i]),
        1,
        `Step ${chain[i - 1]} -> ${chain[i]} in ${puzzle.id} must differ by 1 letter`
      );
    }
    const minLen = shortestLadderLength(puzzle.start, puzzle.goal);
    assert.equal(
      minLen,
      5,
      `Puzzle ${puzzle.id} (${puzzle.start} -> ${puzzle.goal}) has shortest path ${minLen}, expected 5`
    );
  }
});

test('daily puzzle selection is deterministic by date', () => {
  const p1 = getDailyPuzzle('2026-12-11');
  const p2 = getDailyPuzzle('2026-12-11');
  const p3 = getDailyPuzzle('2026-12-12');
  assert.equal(p1.id, p2.id);
  assert.notEqual(p1.id, p3.id);

  const practice = getPracticePuzzle(0, p1.id);
  assert.notEqual(practice.id, p1.id);
});

test('typing, backspace, validation, and canonical win work end-to-end', () => {
  const puzzle = PUZZLES[0]; // COOL -> WOOL -> WOOD -> WORD -> WARD -> WARM
  let state = createInitialState({mode: 'daily', dateKey: '2026-12-11', puzzle});

  // Incomplete submission rejected without consuming move
  state = inputLetter(state, 'W');
  state = submitActiveRow(state);
  assert.equal(state.movesUsed, 0);
  assert.equal(state.feedbackTone, 'error');

  // Backspace clears typed letter
  state = backspaceLetter(state);
  assert.deepEqual(state.rows[0].letters, ['', '', '', '']);

  // Non-1-letter diff rejected without consuming move
  for (const ch of 'WARM') state = inputLetter(state, ch);
  state = submitActiveRow(state);
  assert.equal(state.movesUsed, 0);
  assert.equal(state.feedbackTone, 'error');

  // Solve all 4 canonical bridge steps
  for (let r = 0; r < 4; r++) {
    state = selectRow(state, r);
    for (const ch of puzzle.solution[r]) {
      state = inputLetter(state, ch);
    }
    state = submitActiveRow(state);
  }

  assert.equal(state.status, 'won');
  assert.equal(state.movesUsed, 4);
  assert.equal(state.hintsUsedCount, 0);

  const share = buildShareGrid(state, 3);
  assert.match(share, /GLYPHCHAIN/);
  assert.match(share, /COOL → WARM/);
  assert.ok(!share.includes('WOOL'), 'Share grid must be spoiler-free');
  assert.match(share, /🟩🟩🟩🟩/);
});

test('three-tier hint system guides and locks progressively', () => {
  const puzzle = PUZZLES[0]; // COOL -> WOOL -> ...
  let state = createInitialState({mode: 'daily', dateKey: '2026-12-11', puzzle});

  // Tier 1: reveals mutating slot (index 0 for COOL -> WOOL)
  state = applyHintTier(state, 1);
  assert.equal(state.rows[0].hintTierUsed, 1);
  assert.equal(state.rows[0].hintSlot, 0);
  assert.equal(state.hintsUsedCount, 1);

  // Tier 2: reveals and locks letter 'W' at index 0
  state = applyHintTier(state, 2);
  assert.equal(state.rows[0].hintTierUsed, 2);
  assert.equal(state.rows[0].letters[0], 'W');
  assert.equal(state.rows[0].hintLockedCols[0], true);
  assert.equal(state.hintsUsedCount, 2);

  // Tier 3: solves row 0 completely and advances to row 1
  state = applyHintTier(state, 3);
  assert.equal(state.rows[0].hintTierUsed, 3);
  assert.equal(state.rows[0].submittedWord, 'WOOL');
  assert.equal(state.activeRow, 1);

  const share = buildShareGrid(state, 1);
  assert.match(share, /🟪🟪🟪🟪/);
});

test('streak statistics increment on consecutive daily wins and reset on gap or loss', () => {
  let stats = createDefaultStats();
  stats = applyGameOutcomeToStats(stats, {
    won: true,
    movesUsed: 4,
    hintsUsedCount: 0,
    dateKey: '2026-12-10',
    isDaily: true,
  });
  assert.equal(stats.currentStreak, 1);
  assert.equal(stats.pureSolves, 1);

  stats = applyGameOutcomeToStats(stats, {
    won: true,
    movesUsed: 5,
    hintsUsedCount: 1,
    dateKey: '2026-12-11',
    isDaily: true,
  });
  assert.equal(stats.currentStreak, 2);
  assert.equal(stats.maxStreak, 2);
  assert.equal(stats.bestMoves, 4);

  // Skipped day resets streak to 1
  stats = applyGameOutcomeToStats(stats, {
    won: true,
    movesUsed: 6,
    hintsUsedCount: 0,
    dateKey: '2026-12-13',
    isDaily: true,
  });
  assert.equal(stats.currentStreak, 1);
  assert.equal(stats.maxStreak, 2);
});
