import type {PuzzleState} from './engine';

export interface PlayerStats {
  played: number;
  wins: number;
  currentStreak: number;
  maxStreak: number;
  pureSolves: number;
  bestMoves: number | null;
  moveDistribution: Record<string, number>;
  lastCompletedDate: string | null;
}

const STATS_KEY = 'glyphchain_stats_v1';
const DAILY_PREFIX = 'glyphchain_daily_v1_';
const MUTE_KEY = 'glyphchain_muted_v1';

export function createDefaultStats(): PlayerStats {
  return {
    played: 0,
    wins: 0,
    currentStreak: 0,
    maxStreak: 0,
    pureSolves: 0,
    bestMoves: null,
    moveDistribution: {'4': 0, '5': 0, '6': 0, '7': 0, '8': 0},
    lastCompletedDate: null,
  };
}

export function getPreviousDateKey(dateKey: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateKey);
  if (!match) return '';
  const utc = Date.UTC(
    Number(match[1]),
    Number(match[2]) - 1,
    Number(match[3]) - 1
  );
  const d = new Date(utc);
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function applyGameOutcomeToStats(
  stats: PlayerStats,
  outcome: {
    won: boolean;
    movesUsed: number;
    hintsUsedCount: number;
    dateKey: string;
    isDaily: boolean;
  }
): PlayerStats {
  if (!outcome.isDaily) return stats;
  // Do not double-count if same day already recorded
  if (stats.lastCompletedDate === outcome.dateKey) return stats;

  const next: PlayerStats = {
    ...stats,
    moveDistribution: {...stats.moveDistribution},
  };
  next.played += 1;

  if (outcome.won) {
    next.wins += 1;
    const yesterday = getPreviousDateKey(outcome.dateKey);
    if (stats.lastCompletedDate === yesterday) {
      next.currentStreak = stats.currentStreak + 1;
    } else {
      next.currentStreak = 1;
    }
    next.maxStreak = Math.max(next.maxStreak, next.currentStreak);
    if (outcome.hintsUsedCount === 0) {
      next.pureSolves += 1;
    }
    next.bestMoves =
      next.bestMoves === null
        ? outcome.movesUsed
        : Math.min(next.bestMoves, outcome.movesUsed);
    const bucket = String(Math.min(8, Math.max(4, outcome.movesUsed)));
    next.moveDistribution[bucket] = (next.moveDistribution[bucket] ?? 0) + 1;
  } else {
    next.currentStreak = 0;
  }

  next.lastCompletedDate = outcome.dateKey;
  return next;
}

export function loadStats(): PlayerStats {
  try {
    const raw = localStorage.getItem(STATS_KEY);
    if (!raw) return createDefaultStats();
    const parsed = JSON.parse(raw) as Partial<PlayerStats>;
    return {
      ...createDefaultStats(),
      ...parsed,
      moveDistribution: {
        ...createDefaultStats().moveDistribution,
        ...(parsed.moveDistribution ?? {}),
      },
    };
  } catch {
    return createDefaultStats();
  }
}

export function saveStats(stats: PlayerStats): void {
  try {
    localStorage.setItem(STATS_KEY, JSON.stringify(stats));
  } catch {
    // Ignore storage quota errors
  }
}

export function saveDailyState(state: PuzzleState): void {
  if (state.mode !== 'daily') return;
  try {
    localStorage.setItem(DAILY_PREFIX + state.dateKey, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadDailyState(dateKey: string): PuzzleState | null {
  try {
    const raw = localStorage.getItem(DAILY_PREFIX + dateKey);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as PuzzleState;
    if (
      parsed &&
      parsed.mode === 'daily' &&
      parsed.dateKey === dateKey &&
      Array.isArray(parsed.rows) &&
      parsed.rows.length === 4
    ) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

export function loadMuted(): boolean {
  try {
    return localStorage.getItem(MUTE_KEY) === '1';
  } catch {
    return false;
  }
}

export function saveMuted(muted: boolean): void {
  try {
    localStorage.setItem(MUTE_KEY, muted ? '1' : '0');
  } catch {
    // Ignore
  }
}
