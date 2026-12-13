import * as xb from 'xrblocks';
import {SoundFX} from './audio/SoundFX';
import {
  applyHintTier,
  backspaceLetter,
  createInitialState,
  inputLetter,
  prefillFromPreviousRow,
  type PuzzleState,
  selectCell,
  submitActiveRow,
} from './game/engine';
import {getLocalDateKey, getPracticePuzzle} from './game/puzzles';
import {
  applyGameOutcomeToStats,
  loadDailyState,
  loadStats,
  type PlayerStats,
  saveDailyState,
  saveStats,
} from './game/storage';
import {PuzzleScene} from './scene/PuzzleScene';
import {GameShell} from './ui/GameShell';

class GlyphChainController {
  private sound = new SoundFX();
  private stats: PlayerStats = loadStats();
  private state: PuzzleState;
  private practiceIndex = Math.floor(Math.random() * 28);
  private scene!: PuzzleScene;
  private shell!: GameShell;
  private endModalTimer: number | null = null;

  constructor() {
    const todayKey = getLocalDateKey();
    const savedDaily = loadDailyState(todayKey);
    this.state =
      savedDaily ?? createInitialState({mode: 'daily', dateKey: todayKey});
  }

  mount(): void {
    const root = document.getElementById('root') ?? document.body;

    this.scene = new PuzzleScene({
      onTileSelect: (row, col) => this.handleTileSelect(row, col),
      onHintTier: (tier) => this.handleHintTier(tier),
      onCopyPrev: () => this.handleCopyPrev(),
      onSubmit: () => this.handleSubmit(),
    });

    this.shell = new GameShell(
      root,
      this.state,
      this.stats,
      this.sound.isMuted(),
      {
        onStartDaily: () => this.startDaily(),
        onStartPractice: () => this.startPractice(),
        onRestartCurrent: () => this.restartCurrent(),
        onReturnTitle: () => this.returnToTitle(),
        onPauseChange: (paused) => this.handlePauseChange(paused),
        onLetter: (char) => this.handleLetter(char),
        onBackspace: () => this.handleBackspace(),
        onSubmit: () => this.handleSubmit(),
        onCopyPrev: () => this.handleCopyPrev(),
        onHintTier: (tier) => this.handleHintTier(tier),
        onMoveCursor: (dRow, dCol) => this.handleMoveCursor(dRow, dCol),
        onToggleMute: () => this.sound.toggleMute(),
      }
    );

    // Sync initial puzzle state into 3D scene immediately
    this.scene.syncState(this.state);

    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') {
      this.startDaily();
    } else {
      this.scene.setShellMode('title');
      this.shell.setScreenState('title');
    }

    xb.add(this.scene);

    const options = new xb.Options();
    options.setAppTitle('GlyphChain');
    options.setAppDescription(
      'Daily spatial word-chain and tile-logic puzzle game.'
    );
    options.reticles.enabled = true;
    void xb.init(options);
  }

  private startDaily(): void {
    this.clearEndModalTimer();
    const todayKey = getLocalDateKey();
    const savedDaily = loadDailyState(todayKey);
    this.state =
      savedDaily ?? createInitialState({mode: 'daily', dateKey: todayKey});
    this.scene.setShellMode(this.state.status === 'playing' ? 'playing' : 'gameover');
    this.scene.syncState(this.state);
    this.shell.render(this.state, this.stats);

    if (this.state.status === 'playing') {
      this.shell.setScreenState('playing');
    } else {
      this.shell.setScreenState('gameover');
      this.shell.openModal('gameover');
    }
  }

  private startPractice(): void {
    this.clearEndModalTimer();
    this.practiceIndex += 1;
    const puzzle = getPracticePuzzle(this.practiceIndex, this.state.puzzle.id);
    this.state = createInitialState({
      mode: 'practice',
      dateKey: getLocalDateKey(),
      puzzle,
    });
    this.scene.setShellMode('playing');
    this.scene.syncState(this.state);
    this.shell.render(this.state, this.stats);
    this.shell.setScreenState('playing');
  }

  private restartCurrent(): void {
    this.clearEndModalTimer();
    if (this.state.mode === 'daily' && this.state.status !== 'playing') {
      // Completed daily chains stay preserved; restart opens a fresh practice chain
      this.startPractice();
      return;
    }
    this.state = createInitialState({
      mode: this.state.mode,
      dateKey: this.state.dateKey,
      puzzle: this.state.puzzle,
    });
    if (this.state.mode === 'daily') {
      saveDailyState(this.state);
    }
    this.scene.setShellMode('playing');
    this.scene.syncState(this.state);
    this.shell.render(this.state, this.stats);
    this.shell.setScreenState('playing');
  }

  private returnToTitle(): void {
    this.clearEndModalTimer();
    this.scene.setShellMode('title');
    this.shell.setScreenState('title');
    this.shell.render(this.state, this.stats);
  }

  private handlePauseChange(paused: boolean): void {
    this.scene.setShellMode(paused ? 'paused' : 'playing');
  }

  private handleTileSelect(rowIndex: number, colIndex: number): void {
    if (this.shell.getScreenState() === 'title') return;
    const next = selectCell(this.state, rowIndex, colIndex);
    if (next === this.state) return;
    this.state = next;
    this.sound.playKeyClick(colIndex);
    this.persistAndSync();
  }

  private handleMoveCursor(dRow: number, dCol: number): void {
    const targetRow = Math.max(0, Math.min(3, this.state.activeRow + dRow));
    const targetCol = Math.max(0, Math.min(3, this.state.activeCol + dCol));
    const next = selectCell(this.state, targetRow, targetCol);
    if (next === this.state) return;
    this.state = next;
    this.persistAndSync();
  }

  private handleLetter(char: string): void {
    const colBefore = this.state.activeCol;
    const next = inputLetter(this.state, char);
    if (next === this.state) return;
    this.state = next;
    this.sound.playKeyClick(colBefore);
    this.persistAndSync();
  }

  private handleBackspace(): void {
    const next = backspaceLetter(this.state);
    if (next === this.state) return;
    this.state = next;
    this.sound.playBackspace();
    this.persistAndSync();
  }

  private handleCopyPrev(): void {
    const next = prefillFromPreviousRow(this.state);
    if (next === this.state) return;
    this.state = next;
    this.sound.playKeyClick(1);
    this.persistAndSync();
  }

  private handleSubmit(): void {
    const next = submitActiveRow(this.state);
    if (next === this.state) return;

    const isError = next.lastErrorRow !== null;
    const isSubmitted = next.lastSubmittedRow !== null;
    this.state = next;

    if (isError) {
      this.sound.playInvalid();
      this.scene.syncState(this.state, {triggerShake: true});
      this.shell.render(this.state, this.stats);
      return;
    }

    if (isSubmitted) {
      const rowIdx = next.lastSubmittedRow!;
      const statuses = next.rows[rowIdx].statuses;
      for (let c = 0; c < 4; c++) {
        this.sound.playTileFlip(c, statuses[c]);
      }
    }

    this.handleOutcomeIfEnded();
    this.persistAndSync({
      animateSubmission: isSubmitted,
      emitWinBurst: this.state.status === 'won',
    });
  }

  private handleHintTier(tier: 1 | 2 | 3): void {
    const next = applyHintTier(this.state, tier);
    if (next === this.state) return;

    const isSubmitted = next.lastSubmittedRow !== null;
    this.state = next;
    this.sound.playHint(tier);

    this.handleOutcomeIfEnded();
    this.persistAndSync({
      animateSubmission: isSubmitted,
      emitWinBurst: this.state.status === 'won',
    });
  }

  private handleOutcomeIfEnded(): void {
    if (this.state.status === 'playing') return;

    if (this.state.status === 'won') {
      this.sound.playWinFanfare();
    } else {
      this.sound.playLoseTone();
    }

    if (this.state.mode === 'daily') {
      this.stats = applyGameOutcomeToStats(this.stats, {
        won: this.state.status === 'won',
        movesUsed: this.state.movesUsed,
        hintsUsedCount: this.state.hintsUsedCount,
        dateKey: this.state.dateKey,
        isDaily: true,
      });
      saveStats(this.stats);
    }

    this.scene.setShellMode('gameover');
    this.clearEndModalTimer();
    this.endModalTimer = window.setTimeout(() => {
      this.endModalTimer = null;
      this.shell.setScreenState('gameover');
      this.shell.openModal('gameover');
    }, 680);
  }

  private persistAndSync(
    sceneOptions: {animateSubmission?: boolean; emitWinBurst?: boolean} = {}
  ): void {
    if (this.state.mode === 'daily') {
      saveDailyState(this.state);
    }
    this.scene.syncState(this.state, sceneOptions);
    this.shell.render(this.state, this.stats);
  }

  private clearEndModalTimer(): void {
    if (this.endModalTimer !== null) {
      window.clearTimeout(this.endModalTimer);
      this.endModalTimer = null;
    }
  }
}

document.addEventListener('DOMContentLoaded', () => {
  const controller = new GlyphChainController();
  controller.mount();
});
