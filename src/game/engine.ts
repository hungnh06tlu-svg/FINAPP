import {getChangedIndex, hammingDistance, isValidWord} from './dictionary';
import {
  getDailyNumber,
  getDailyPuzzle,
  getLocalDateKey,
  type PuzzleDefinition,
} from './puzzles';

export type GameMode = 'daily' | 'practice';
export type GameStatus = 'playing' | 'won' | 'lost';
export type TileLogicStatus =
  | 'empty'
  | 'editing'
  | 'anchor-start'
  | 'anchor-goal'
  | 'exact'
  | 'present'
  | 'absent'
  | 'hint-letter'
  | 'hint-solved';

export type HintTier = 0 | 1 | 2 | 3;

export interface BridgeRowState {
  letters: [string, string, string, string];
  statuses: [TileLogicStatus, TileLogicStatus, TileLogicStatus, TileLogicStatus];
  submittedWord: string | null;
  locked: boolean;
  hintTierUsed: HintTier;
  hintSlot: number | null;
  hintLockedCols: [boolean, boolean, boolean, boolean];
  goalMatches: [boolean, boolean, boolean, boolean];
}

export interface SubmissionAttemptRecord {
  rowIndex: number;
  word: string;
  statuses: [TileLogicStatus, TileLogicStatus, TileLogicStatus, TileLogicStatus];
  hintTier: HintTier;
}

export interface PuzzleState {
  mode: GameMode;
  dateKey: string;
  dailyNumber: number;
  puzzle: PuzzleDefinition;
  rows: [BridgeRowState, BridgeRowState, BridgeRowState, BridgeRowState];
  activeRow: number;
  activeCol: number;
  movesUsed: number;
  maxMoves: number;
  hintsUsedCount: number;
  highestHintTier: HintTier;
  status: GameStatus;
  feedback: string;
  feedbackTone: 'neutral' | 'info' | 'success' | 'error';
  lastSubmittedRow: number | null;
  lastErrorRow: number | null;
  attemptHistory: SubmissionAttemptRecord[];
  solvedViaAlternatePath: boolean;
}

export const MAX_MOVES = 8;

function computeGoalMatches(
  letters: readonly [string, string, string, string],
  goal: string
): [boolean, boolean, boolean, boolean] {
  return [
    letters[0] === goal[0],
    letters[1] === goal[1],
    letters[2] === goal[2],
    letters[3] === goal[3],
  ];
}

function createEmptyRow(goal: string): BridgeRowState {
  return {
    letters: ['', '', '', ''],
    statuses: ['empty', 'empty', 'empty', 'empty'],
    submittedWord: null,
    locked: false,
    hintTierUsed: 0,
    hintSlot: null,
    hintLockedCols: [false, false, false, false],
    goalMatches: computeGoalMatches(['', '', '', ''], goal),
  };
}

export function createInitialState(
  options: {
    mode?: GameMode;
    dateKey?: string;
    puzzle?: PuzzleDefinition;
  } = {}
): PuzzleState {
  const mode = options.mode ?? 'daily';
  const dateKey = options.dateKey ?? getLocalDateKey();
  const dailyNumber = getDailyNumber(dateKey);
  const puzzle = options.puzzle ?? getDailyPuzzle(dateKey);

  return {
    mode,
    dateKey,
    dailyNumber,
    puzzle,
    rows: [
      createEmptyRow(puzzle.goal),
      createEmptyRow(puzzle.goal),
      createEmptyRow(puzzle.goal),
      createEmptyRow(puzzle.goal),
    ],
    activeRow: 0,
    activeCol: 0,
    movesUsed: 0,
    maxMoves: MAX_MOVES,
    hintsUsedCount: 0,
    highestHintTier: 0,
    status: 'playing',
    feedback: `Step 1: Change 1 letter from ${puzzle.start}.`,
    feedbackTone: 'neutral',
    lastSubmittedRow: null,
    lastErrorRow: null,
    attemptHistory: [],
    solvedViaAlternatePath: false,
  };
}

export function getPreviousWordForRow(
  state: PuzzleState,
  rowIndex: number
): string | null {
  if (rowIndex === 0) return state.puzzle.start;
  const prevRow = state.rows[rowIndex - 1];
  return prevRow?.submittedWord ?? null;
}

function findNextEditableCol(row: BridgeRowState, fromCol: number): number {
  for (let c = fromCol; c < 4; c++) {
    if (!row.hintLockedCols[c] && row.letters[c] === '') return c;
  }
  for (let c = fromCol; c < 4; c++) {
    if (!row.hintLockedCols[c]) return c;
  }
  for (let c = 0; c < 4; c++) {
    if (!row.hintLockedCols[c]) return c;
  }
  return Math.min(3, Math.max(0, fromCol));
}

function findPrevEditableCol(row: BridgeRowState, fromCol: number): number {
  for (let c = fromCol; c >= 0; c--) {
    if (!row.hintLockedCols[c]) return c;
  }
  return fromCol;
}

function cloneRow(row: BridgeRowState): BridgeRowState {
  return {
    letters: [...row.letters] as [string, string, string, string],
    statuses: [...row.statuses] as [
      TileLogicStatus,
      TileLogicStatus,
      TileLogicStatus,
      TileLogicStatus,
    ],
    submittedWord: row.submittedWord,
    locked: row.locked,
    hintTierUsed: row.hintTierUsed,
    hintSlot: row.hintSlot,
    hintLockedCols: [...row.hintLockedCols] as [
      boolean,
      boolean,
      boolean,
      boolean,
    ],
    goalMatches: [...row.goalMatches] as [boolean, boolean, boolean, boolean],
  };
}

function cloneState(state: PuzzleState): PuzzleState {
  return {
    ...state,
    rows: state.rows.map(cloneRow) as PuzzleState['rows'],
    attemptHistory: state.attemptHistory.map((a) => ({
      ...a,
      statuses: [...a.statuses] as SubmissionAttemptRecord['statuses'],
    })),
  };
}

function clearTransientMarkers(next: PuzzleState): void {
  next.lastSubmittedRow = null;
  next.lastErrorRow = null;
}

export function selectCell(
  state: PuzzleState,
  rowIndex: number,
  colIndex: number
): PuzzleState {
  if (state.status !== 'playing') return state;
  if (rowIndex < 0 || rowIndex > 3 || colIndex < 0 || colIndex > 3) return state;

  // Can select any row that already has a submitted predecessor (or row 0)
  if (rowIndex > 0 && !state.rows[rowIndex - 1].submittedWord) {
    return state;
  }
  if (state.rows[rowIndex].locked) return state;

  const next = cloneState(state);
  clearTransientMarkers(next);
  next.activeRow = rowIndex;
  const row = next.rows[rowIndex];
  next.activeCol = row.hintLockedCols[colIndex]
    ? findNextEditableCol(row, colIndex)
    : colIndex;
  const prevWord = getPreviousWordForRow(next, rowIndex);
  if (prevWord) {
    next.feedback = `Step ${rowIndex + 1}: Change 1 letter from ${prevWord}.`;
    next.feedbackTone = 'neutral';
  }
  return next;
}

export function selectRow(state: PuzzleState, rowIndex: number): PuzzleState {
  if (state.status !== 'playing') return state;
  if (rowIndex < 0 || rowIndex > 3) return state;
  if (rowIndex > 0 && !state.rows[rowIndex - 1].submittedWord) return state;
  if (state.rows[rowIndex].locked) return state;

  const next = cloneState(state);
  clearTransientMarkers(next);
  next.activeRow = rowIndex;
  next.activeCol = findNextEditableCol(next.rows[rowIndex], 0);
  const prevWord = getPreviousWordForRow(next, rowIndex);
  if (prevWord) {
    next.feedback = `Step ${rowIndex + 1}: Change 1 letter from ${prevWord}.`;
    next.feedbackTone = 'neutral';
  }
  return next;
}

export function inputLetter(state: PuzzleState, rawChar: string): PuzzleState {
  if (state.status !== 'playing') return state;
  const char = rawChar.toUpperCase();
  if (!/^[A-Z]$/.test(char)) return state;

  const next = cloneState(state);
  clearTransientMarkers(next);
  const row = next.rows[next.activeRow];
  if (row.locked) return state;

  let col = next.activeCol;
  if (row.hintLockedCols[col]) {
    col = findNextEditableCol(row, col);
    if (row.hintLockedCols[col]) return state;
  }

  row.letters[col] = char;
  row.statuses[col] = 'editing';
  row.goalMatches = computeGoalMatches(row.letters, next.puzzle.goal);
  next.activeCol = findNextEditableCol(row, col + 1 <= 3 ? col + 1 : col);

  const prevWord = getPreviousWordForRow(next, next.activeRow);
  const typed = row.letters.join('');
  if (typed.length === 4 && prevWord) {
    const diff = hammingDistance(prevWord, typed);
    if (diff === 1) {
      next.feedback = `Press Enter to lock ${typed}.`;
      next.feedbackTone = 'info';
    } else if (diff === 0) {
      next.feedback = `Change 1 letter from ${prevWord}.`;
      next.feedbackTone = 'neutral';
    } else {
      next.feedback = `${diff} letters differ from ${prevWord} — change only 1.`;
      next.feedbackTone = 'neutral';
    }
  }

  return next;
}

export function backspaceLetter(state: PuzzleState): PuzzleState {
  if (state.status !== 'playing') return state;
  const next = cloneState(state);
  clearTransientMarkers(next);
  const row = next.rows[next.activeRow];
  if (row.locked) return state;

  let targetCol = next.activeCol;
  if (row.hintLockedCols[targetCol] || row.letters[targetCol] === '') {
    // Move left to find last filled editable cell
    let found = -1;
    for (let c = targetCol - 1; c >= 0; c--) {
      if (!row.hintLockedCols[c] && row.letters[c] !== '') {
        found = c;
        break;
      }
    }
    if (found === -1) {
      for (let c = 3; c >= 0; c--) {
        if (!row.hintLockedCols[c] && row.letters[c] !== '') {
          found = c;
          break;
        }
      }
    }
    if (found === -1) return state;
    targetCol = found;
  }

  row.letters[targetCol] = '';
  row.statuses[targetCol] = 'empty';
  row.goalMatches = computeGoalMatches(row.letters, next.puzzle.goal);
  next.activeCol = findPrevEditableCol(row, targetCol);
  return next;
}

/**
 * Prefills the active row with the previous row's word minus the hinted or active slot
 * when empty, or copies previous row for fast 1-letter editing.
 */
export function prefillFromPreviousRow(state: PuzzleState): PuzzleState {
  if (state.status !== 'playing') return state;
  const prevWord = getPreviousWordForRow(state, state.activeRow);
  if (!prevWord) return state;

  const next = cloneState(state);
  clearTransientMarkers(next);
  const row = next.rows[next.activeRow];
  if (row.locked) return state;

  for (let c = 0; c < 4; c++) {
    if (!row.hintLockedCols[c]) {
      row.letters[c] = prevWord[c];
      row.statuses[c] = 'editing';
    }
  }
  row.goalMatches = computeGoalMatches(row.letters, next.puzzle.goal);
  next.feedback = `Copied ${prevWord} — change 1 letter.`;
  next.feedbackTone = 'info';
  return next;
}

export function evaluateWordAgainstTarget(
  guess: string,
  target: string,
  hintLockedCols?: readonly boolean[],
  hintTierUsed?: HintTier
): [TileLogicStatus, TileLogicStatus, TileLogicStatus, TileLogicStatus] {
  const statuses: [
    TileLogicStatus,
    TileLogicStatus,
    TileLogicStatus,
    TileLogicStatus,
  ] = ['absent', 'absent', 'absent', 'absent'];
  const remaining: Record<string, number> = {};

  for (let i = 0; i < 4; i++) {
    if (guess[i] === target[i]) {
      statuses[i] =
        hintTierUsed === 3
          ? 'hint-solved'
          : hintLockedCols?.[i]
            ? 'hint-letter'
            : 'exact';
    } else {
      remaining[target[i]] = (remaining[target[i]] ?? 0) + 1;
    }
  }

  for (let i = 0; i < 4; i++) {
    if (statuses[i] !== 'absent') continue;
    const ch = guess[i];
    if ((remaining[ch] ?? 0) > 0) {
      statuses[i] = 'present';
      remaining[ch]--;
    }
  }

  return statuses;
}

/**
 * Checks whether all 4 bridge rows form a complete valid word chain from start -> goal.
 */
export function isCompleteValidChain(state: PuzzleState): boolean {
  const words = state.rows.map((r) => r.submittedWord);
  if (words.some((w) => !w || w.length !== 4)) return false;

  const fullChain = [
    state.puzzle.start,
    ...(words as string[]),
    state.puzzle.goal,
  ];
  const seen = new Set<string>();
  for (let i = 0; i < fullChain.length; i++) {
    const word = fullChain[i];
    if (!isValidWord(word)) return false;
    if (seen.has(word)) return false;
    seen.add(word);
    if (i > 0 && hammingDistance(fullChain[i - 1], word) !== 1) {
      return false;
    }
  }
  return true;
}

function finalizeWin(next: PuzzleState): void {
  const canonical = next.puzzle.solution;
  const usedWords = next.rows.map((r) => r.submittedWord ?? r.letters.join(''));
  next.solvedViaAlternatePath = usedWords.some((w, idx) => w !== canonical[idx]);
  for (let r = 0; r < 4; r++) {
    const row = next.rows[r];
    row.locked = true;
    for (let c = 0; c < 4; c++) {
      if (row.hintTierUsed === 3) {
        row.statuses[c] = 'hint-solved';
      } else if (row.hintLockedCols[c]) {
        row.statuses[c] = 'hint-letter';
      } else {
        row.statuses[c] = 'exact';
      }
    }
  }
  next.status = 'won';
  next.feedback = next.solvedViaAlternatePath
    ? 'Creative bridge complete! Chain linked to goal.'
    : 'Chain complete! Every bridge linked cleanly.';
  next.feedbackTone = 'success';
}

export function submitActiveRow(state: PuzzleState): PuzzleState {
  if (state.status !== 'playing') return state;

  const rowIdx = state.activeRow;
  const prevWord = getPreviousWordForRow(state, rowIdx);
  if (!prevWord) return state;

  const row = state.rows[rowIdx];
  const word = row.letters.join('').toUpperCase();

  if (word.length < 4 || row.letters.some((l) => !l)) {
    const next = cloneState(state);
    next.lastErrorRow = rowIdx;
    next.feedback = 'Fill all 4 letter tiles first.';
    next.feedbackTone = 'error';
    return next;
  }

  if (word === state.puzzle.start || word === state.puzzle.goal) {
    const next = cloneState(state);
    next.lastErrorRow = rowIdx;
    next.feedback = `${word} is an anchor word — choose a bridge word.`;
    next.feedbackTone = 'error';
    return next;
  }

  // Prevent repeating an earlier submitted word in the chain
  for (let i = 0; i < rowIdx; i++) {
    if (state.rows[i].submittedWord === word) {
      const next = cloneState(state);
      next.lastErrorRow = rowIdx;
      next.feedback = `${word} is already used in Step ${i + 1}.`;
      next.feedbackTone = 'error';
      return next;
    }
  }

  if (hammingDistance(prevWord, word) !== 1) {
    const next = cloneState(state);
    next.lastErrorRow = rowIdx;
    next.feedback = `${word} must differ by exactly 1 letter from ${prevWord}.`;
    next.feedbackTone = 'error';
    return next;
  }

  if (!isValidWord(word)) {
    const next = cloneState(state);
    next.lastErrorRow = rowIdx;
    next.feedback = `${word} is not in the word list.`;
    next.feedbackTone = 'error';
    return next;
  }

  // Valid 1-letter step! Commit move and evaluate tile logic
  const next = cloneState(state);
  clearTransientMarkers(next);
  next.movesUsed += 1;
  next.lastSubmittedRow = rowIdx;

  const targetRow = next.rows[rowIdx];
  targetRow.submittedWord = word;
  const canonicalTarget = next.puzzle.solution[rowIdx];
  targetRow.statuses = evaluateWordAgainstTarget(
    word,
    canonicalTarget,
    targetRow.hintLockedCols,
    targetRow.hintTierUsed
  );
  targetRow.goalMatches = computeGoalMatches(
    targetRow.letters,
    next.puzzle.goal
  );

  // If this word equals the canonical word for this row, lock it cleanly
  if (word === canonicalTarget) {
    targetRow.locked = true;
  }

  // If editing an earlier row broke continuity with a downstream row, clear downstream submitted rows
  for (let r = rowIdx + 1; r < 4; r++) {
    const downstream = next.rows[r];
    const upstreamWord = next.rows[r - 1].submittedWord;
    if (
      downstream.submittedWord &&
      (!upstreamWord ||
        hammingDistance(upstreamWord, downstream.submittedWord) !== 1)
    ) {
      next.rows[r] = createEmptyRow(next.puzzle.goal);
    }
  }

  next.attemptHistory.push({
    rowIndex: rowIdx,
    word,
    statuses: [...targetRow.statuses] as SubmissionAttemptRecord['statuses'],
    hintTier: targetRow.hintTierUsed,
  });

  // Check win condition (all 4 bridge rows form a valid chain into goal)
  if (isCompleteValidChain(next)) {
    finalizeWin(next);
    return next;
  }

  // Check out-of-moves defeat condition
  if (next.movesUsed >= next.maxMoves) {
    next.status = 'lost';
    next.feedback = `Out of moves! Optimal path: ${next.puzzle.solution.join(' → ')}.`;
    next.feedbackTone = 'error';
    return next;
  }

  // If on final bridge row (row 3) and it wasn't 1 letter away from goal, inform player
  if (rowIdx === 3) {
    const distToGoal = hammingDistance(word, next.puzzle.goal);
    next.feedback = `${word} is ${distToGoal} letters from ${next.puzzle.goal}. Revise any step (${next.maxMoves - next.movesUsed} moves left).`;
    next.feedbackTone = 'info';
    return next;
  }

  // Advance to next row if unlocked
  const nextRowIdx = Math.min(3, rowIdx + 1);
  next.activeRow = nextRowIdx;
  next.activeCol = findNextEditableCol(next.rows[nextRowIdx], 0);
  next.feedback = `Locked ${word}. Step ${nextRowIdx + 1}: Change 1 letter from ${word}.`;
  next.feedbackTone = 'info';
  return next;
}

/**
 * Three-Tier Hint System for the active bridge row:
 * Tier 1: Reveal which letter slot (0..3) mutates in the canonical step.
 * Tier 2: Reveal and lock the canonical letter in that mutating slot.
 * Tier 3: Reveal and submit the full canonical word for the active row.
 */
export function applyHintTier(state: PuzzleState, tier: 1 | 2 | 3): PuzzleState {
  if (state.status !== 'playing') return state;
  const rowIdx = state.activeRow;
  const prevWord = getPreviousWordForRow(state, rowIdx);
  if (!prevWord) return state;

  const row = state.rows[rowIdx];
  if (row.locked) return state;

  const canonicalPrev =
    rowIdx === 0 ? state.puzzle.start : state.puzzle.solution[rowIdx - 1];
  const canonicalTarget = state.puzzle.solution[rowIdx];
  const mutatingCol = Math.max(
    0,
    getChangedIndex(canonicalPrev, canonicalTarget)
  );

  if (tier === 1) {
    if (row.hintTierUsed >= 1 && row.hintSlot !== null) return state;
    const next = cloneState(state);
    clearTransientMarkers(next);
    const nextRow = next.rows[rowIdx];
    nextRow.hintTierUsed = Math.max(nextRow.hintTierUsed, 1) as HintTier;
    nextRow.hintSlot = mutatingCol;
    next.hintsUsedCount += 1;
    next.highestHintTier = Math.max(next.highestHintTier, 1) as HintTier;
    next.activeCol = mutatingCol;
    next.feedback = `Tier 1 Hint: Slot ${mutatingCol + 1} mutates in Step ${rowIdx + 1}.`;
    next.feedbackTone = 'info';
    return next;
  }

  if (tier === 2) {
    if (row.hintTierUsed >= 2 && row.hintLockedCols[mutatingCol]) return state;
    const next = cloneState(state);
    clearTransientMarkers(next);
    const nextRow = next.rows[rowIdx];
    const wasTier1 = nextRow.hintTierUsed >= 1;
    nextRow.hintTierUsed = Math.max(nextRow.hintTierUsed, 2) as HintTier;
    nextRow.hintSlot = mutatingCol;
    nextRow.letters[mutatingCol] = canonicalTarget[mutatingCol];
    nextRow.statuses[mutatingCol] = 'hint-letter';
    nextRow.hintLockedCols[mutatingCol] = true;
    nextRow.goalMatches = computeGoalMatches(
      nextRow.letters,
      next.puzzle.goal
    );
    next.hintsUsedCount += wasTier1 ? 1 : 2;
    next.highestHintTier = Math.max(next.highestHintTier, 2) as HintTier;
    next.activeCol = findNextEditableCol(nextRow, 0);
    next.feedback = `Tier 2 Hint: Slot ${mutatingCol + 1} is "${canonicalTarget[mutatingCol]}".`;
    next.feedbackTone = 'info';
    return next;
  }

  // Tier 3: Solve full bridge step (first ensure upstream rows align if needed)
  const next = cloneState(state);
  clearTransientMarkers(next);
  const nextRow = next.rows[rowIdx];
  const prevTier = nextRow.hintTierUsed;
  const tierDelta = 3 - prevTier;
  next.hintsUsedCount += Math.max(1, tierDelta);
  next.highestHintTier = 3;
  nextRow.hintTierUsed = 3;
  nextRow.hintSlot = mutatingCol;

  // Use canonical step if upstream matches canonicalPrev, otherwise find any 1-step valid neighbor closer to goal
  const sourceWord =
    prevWord === canonicalPrev
      ? canonicalTarget
      : findGuidedBridgeStep(prevWord, canonicalTarget, next.puzzle.goal) ??
        canonicalTarget;

  for (let c = 0; c < 4; c++) {
    nextRow.letters[c] = sourceWord[c];
    nextRow.statuses[c] = 'hint-solved';
    nextRow.hintLockedCols[c] = true;
  }
  nextRow.submittedWord = sourceWord;
  nextRow.locked = true;
  nextRow.goalMatches = computeGoalMatches(nextRow.letters, next.puzzle.goal);
  next.lastSubmittedRow = rowIdx;
  next.movesUsed = Math.min(next.maxMoves, next.movesUsed + 1);
  next.attemptHistory.push({
    rowIndex: rowIdx,
    word: sourceWord,
    statuses: ['hint-solved', 'hint-solved', 'hint-solved', 'hint-solved'],
    hintTier: 3,
  });

  if (isCompleteValidChain(next)) {
    finalizeWin(next);
    return next;
  }

  if (next.movesUsed >= next.maxMoves) {
    next.status = 'lost';
    next.feedback = `Out of moves! Optimal path: ${next.puzzle.solution.join(' → ')}.`;
    next.feedbackTone = 'error';
    return next;
  }

  const nextRowIdx = Math.min(3, rowIdx + 1);
  next.activeRow = nextRowIdx;
  next.activeCol = findNextEditableCol(next.rows[nextRowIdx], 0);
  next.feedback = `Tier 3 Hint: Step ${rowIdx + 1} revealed (${sourceWord}).`;
  next.feedbackTone = 'info';
  return next;
}

function findGuidedBridgeStep(
  prevWord: string,
  canonicalTarget: string,
  goal: string
): string | null {
  let bestWord: string | null = null;
  let bestScore = Infinity;
  for (let i = 0; i < 4; i++) {
    for (let c = 65; c <= 90; c++) {
      const ch = String.fromCharCode(c);
      if (ch === prevWord[i]) continue;
      const candidate = prevWord.slice(0, i) + ch + prevWord.slice(i + 1);
      if (!isValidWord(candidate)) continue;
      const score =
        hammingDistance(candidate, canonicalTarget) +
        hammingDistance(candidate, goal) * 0.5;
      if (score < bestScore) {
        bestScore = score;
        bestWord = candidate;
      }
    }
  }
  return bestWord;
}

/**
 * Generates a spoiler-free emoji result grid (no letters revealed).
 */
export function buildShareGrid(
  state: PuzzleState,
  currentStreak = 0
): string {
  const modeLabel =
    state.mode === 'daily' ? `#${state.dailyNumber}` : 'Practice';
  const resultCount =
    state.status === 'won' ? `${state.movesUsed}/${state.maxMoves}` : `X/${state.maxMoves}`;
  const streakPart =
    state.mode === 'daily' && currentStreak > 0
      ? ` · Streak ${currentStreak}🔥`
      : '';
  const header = `GLYPHCHAIN ${modeLabel} · ${resultCount}${streakPart}`;
  const subheader = `${state.puzzle.start} → ${state.puzzle.goal}`;

  const gridRows = state.rows.map((row) => {
    if (!row.submittedWord) return '⬛⬛⬛⬛';
    return row.statuses
      .map((st, idx) => {
        if (row.hintTierUsed === 3 || st === 'hint-solved') return '🟪';
        if (st === 'hint-letter' || row.hintLockedCols[idx]) return '🟨';
        if (row.hintTierUsed === 1 && row.hintSlot === idx) return '🟦';
        if (st === 'exact') return '🟩';
        if (st === 'present') return '🟨';
        return '⬜';
      })
      .join('');
  });

  return `${header}\n${subheader}\n${gridRows.join('\n')}`;
}
