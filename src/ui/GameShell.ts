import {
  buildShareGrid,
  type PuzzleState,
  type TileLogicStatus,
} from '../game/engine';
import type {PlayerStats} from '../game/storage';

export type ShellScreenState = 'title' | 'playing' | 'paused' | 'gameover';
export type SubModalType = 'none' | 'pause' | 'stats' | 'help' | 'gameover';

export interface GameShellCallbacks {
  onStartDaily: () => void;
  onStartPractice: () => void;
  onRestartCurrent: () => void;
  onReturnTitle: () => void;
  onPauseChange: (paused: boolean) => void;
  onLetter: (char: string) => void;
  onBackspace: () => void;
  onSubmit: () => void;
  onCopyPrev: () => void;
  onHintTier: (tier: 1 | 2 | 3) => void;
  onMoveCursor: (dRow: number, dCol: number) => void;
  onToggleMute: () => boolean;
}

const KEY_ROWS = [
  ['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P'],
  ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L'],
  ['ENTER', 'Z', 'X', 'C', 'V', 'B', 'N', 'M', 'BACK'],
] as const;

const LOCKUP_SVG = `
<svg class="gc-logo-svg" viewBox="0 0 264 44" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <rect x="2" y="6" width="24" height="32" rx="6" fill="#2b200e" stroke="#f59e0b" stroke-width="2"/>
  <rect x="30" y="6" width="24" height="32" rx="6" fill="#0c2d42" stroke="#38bdf8" stroke-width="2"/>
  <rect x="58" y="6" width="24" height="32" rx="6" fill="#113a23" stroke="#34d399" stroke-width="2"/>
  <line x1="25" y1="22" x2="31" y2="22" stroke="#7dd3fc" stroke-width="2.5" stroke-linecap="round"/>
  <line x1="53" y1="22" x2="59" y2="22" stroke="#34d399" stroke-width="2.5" stroke-linecap="round"/>
  <text x="14" y="27" text-anchor="middle" fill="#fef3c7" font-family="Google Sans, Segoe UI, sans-serif" font-weight="800" font-size="14">G</text>
  <text x="42" y="27" text-anchor="middle" fill="#e0f2fe" font-family="Google Sans, Segoe UI, sans-serif" font-weight="800" font-size="14">L</text>
  <text x="70" y="27" text-anchor="middle" fill="#ecfdf5" font-family="Google Sans, Segoe UI, sans-serif" font-weight="800" font-size="14">Y</text>
  <text x="92" y="28" fill="#f8fafc" font-family="Google Sans, Segoe UI, sans-serif" font-weight="800" font-size="20" letter-spacing="1.2">GLYPHCHAIN</text>
</svg>
`;

export class GameShell {
  private root: HTMLElement;
  private callbacks: GameShellCallbacks;

  private titleOverlay!: HTMLElement;
  private titleBadgeEl!: HTMLElement;
  private titlePuzzleTitleEl!: HTMLElement;
  private titlePreviewEl!: HTMLElement;
  private titlePrimaryBtn!: HTMLButtonElement;
  private titlePracticeBtn!: HTMLButtonElement;

  private hudEl!: HTMLElement;
  private hudModeEl!: HTMLElement;
  private hudClueEl!: HTMLElement;
  private hudMovesEl!: HTMLElement;
  private hudStreakEl!: HTMLElement;
  private muteBtn!: HTMLButtonElement;
  private feedbackEl!: HTMLElement;
  private hintBtns: [HTMLButtonElement, HTMLButtonElement, HTMLButtonElement] =
    [] as unknown as [HTMLButtonElement, HTMLButtonElement, HTMLButtonElement];
  private copyPrevBtn!: HTMLButtonElement;
  private resultsBtn!: HTMLButtonElement;
  private keyButtons = new Map<string, HTMLButtonElement>();

  private modalBackdrop!: HTMLElement;
  private modalCard!: HTMLElement;

  private screenState: ShellScreenState = 'title';
  private activeModal: SubModalType = 'none';
  private returnStateAfterSubModal: ShellScreenState = 'title';
  private latestState!: PuzzleState;
  private latestStats!: PlayerStats;
  private muted = false;
  private copyStatusText = '';
  private copyResetTimer: number | null = null;

  constructor(
    container: HTMLElement,
    initialState: PuzzleState,
    initialStats: PlayerStats,
    initialMuted: boolean,
    callbacks: GameShellCallbacks
  ) {
    this.root = container;
    this.latestState = initialState;
    this.latestStats = initialStats;
    this.muted = initialMuted;
    this.callbacks = callbacks;

    this.buildDOM();
    this.bindKeyboard();
    this.setScreenState('title');
    this.render(initialState, initialStats);
  }

  private buildDOM(): void {
    this.root.innerHTML = '';
    this.root.className = 'gc-shell-root';

    // 1. Title Overlay
    this.titleOverlay = document.createElement('div');
    this.titleOverlay.className = 'gc-title-overlay';
    this.titleOverlay.innerHTML = `
      <div class="gc-title-card" role="dialog" aria-label="GlyphChain Title Screen">
        <div class="gc-title-header">
          ${LOCKUP_SVG}
          <span class="gc-daily-badge" data-role="title-badge">DAILY #1</span>
        </div>
        <div class="gc-title-puzzle" data-role="title-puzzle">Fireside Shift</div>
        <div class="gc-title-preview" data-role="title-preview">COOL → · · · · → WARM</div>
        <p class="gc-title-sub">
          Link Start to Goal in 4 bridge words, changing one letter per step.
        </p>
        <div class="gc-title-actions">
          <button type="button" class="gc-btn gc-btn-primary" data-start="true" data-action="start-daily" tabindex="-1">
            Play Today's Chain
          </button>
          <div class="gc-title-secondary-row">
            <button type="button" class="gc-btn gc-btn-secondary" data-action="start-practice" tabindex="-1">
              Practice
            </button>
            <button type="button" class="gc-btn gc-btn-ghost" data-action="open-stats" tabindex="-1">
              Stats
            </button>
            <button type="button" class="gc-btn gc-btn-ghost" data-action="open-help" tabindex="-1">
              Rules
            </button>
          </div>
        </div>
        <div class="gc-controls-line">
          Type A–Z or Tap Keys · Enter Submit · 1/2/3 Hints · Esc Pause
        </div>
      </div>
    `;

    this.titleBadgeEl = this.titleOverlay.querySelector('[data-role="title-badge"]')!;
    this.titlePuzzleTitleEl = this.titleOverlay.querySelector('[data-role="title-puzzle"]')!;
    this.titlePreviewEl = this.titleOverlay.querySelector('[data-role="title-preview"]')!;
    this.titlePrimaryBtn = this.titleOverlay.querySelector('[data-action="start-daily"]')!;
    this.titlePracticeBtn = this.titleOverlay.querySelector('[data-action="start-practice"]')!;

    this.titlePrimaryBtn.addEventListener('click', (e) => {
      (e.currentTarget as HTMLButtonElement).blur();
      this.callbacks.onStartDaily();
    });
    this.titlePracticeBtn.addEventListener('click', (e) => {
      (e.currentTarget as HTMLButtonElement).blur();
      this.callbacks.onStartPractice();
    });
    this.titleOverlay
      .querySelector('[data-action="open-stats"]')!
      .addEventListener('click', (e) => {
        (e.currentTarget as HTMLButtonElement).blur();
        this.openModal('stats');
      });
    this.titleOverlay
      .querySelector('[data-action="open-help"]')!
      .addEventListener('click', (e) => {
        (e.currentTarget as HTMLButtonElement).blur();
        this.openModal('help');
      });

    // 2. Playing HUD (pointer-events: none wrapper)
    this.hudEl = document.createElement('div');
    this.hudEl.className = 'gc-hud';

    const topBar = document.createElement('header');
    topBar.className = 'gc-topbar';
    topBar.innerHTML = `
      <div class="gc-topbar-left">
        <span class="gc-mode-pill" data-role="hud-mode">DAILY #1</span>
        <span class="gc-clue-text" data-role="hud-clue">Turn chilly air into glowing embers.</span>
      </div>
      <div class="gc-topbar-right">
        <div class="gc-stat-chip" title="Moves used out of 8">
          <span class="gc-stat-label">MOVES</span>
          <span class="gc-stat-val" data-role="hud-moves">0/8</span>
        </div>
        <div class="gc-stat-chip" title="Current Daily Streak">
          <span class="gc-stat-label">STREAK</span>
          <span class="gc-stat-val" data-role="hud-streak">0</span>
        </div>
        <button type="button" class="gc-icon-btn" data-action="hud-stats" aria-label="Statistics" title="Statistics" tabindex="-1">📊</button>
        <button type="button" class="gc-icon-btn" data-action="hud-help" aria-label="How to Play" title="How to Play" tabindex="-1">?</button>
        <button type="button" class="gc-icon-btn" data-action="hud-mute" aria-label="Toggle Sound" title="Toggle Sound" tabindex="-1">🔊</button>
        <button type="button" class="gc-icon-btn" data-action="hud-pause" aria-label="Pause Game" title="Pause (Esc)" tabindex="-1">⏸</button>
      </div>
    `;
    this.hudModeEl = topBar.querySelector('[data-role="hud-mode"]')!;
    this.hudClueEl = topBar.querySelector('[data-role="hud-clue"]')!;
    this.hudMovesEl = topBar.querySelector('[data-role="hud-moves"]')!;
    this.hudStreakEl = topBar.querySelector('[data-role="hud-streak"]')!;
    this.muteBtn = topBar.querySelector('[data-action="hud-mute"]')!;
    this.updateMuteButton();

    topBar.querySelector('[data-action="hud-stats"]')!.addEventListener('click', (e) => {
      (e.currentTarget as HTMLButtonElement).blur();
      this.openModal('stats');
    });
    topBar.querySelector('[data-action="hud-help"]')!.addEventListener('click', (e) => {
      (e.currentTarget as HTMLButtonElement).blur();
      this.openModal('help');
    });
    this.muteBtn.addEventListener('click', (e) => {
      (e.currentTarget as HTMLButtonElement).blur();
      this.muted = this.callbacks.onToggleMute();
      this.updateMuteButton();
    });
    topBar.querySelector('[data-action="hud-pause"]')!.addEventListener('click', (e) => {
      (e.currentTarget as HTMLButtonElement).blur();
      this.togglePause();
    });

    // Bottom Dock (Status + Hints + Keyboard)
    const bottomDock = document.createElement('div');
    bottomDock.className = 'gc-bottom-dock';

    this.feedbackEl = document.createElement('div');
    this.feedbackEl.className = 'gc-feedback';
    this.feedbackEl.setAttribute('aria-live', 'polite');

    const hintBar = document.createElement('div');
    hintBar.className = 'gc-hint-bar';
    hintBar.innerHTML = `
      <button type="button" class="gc-hint-btn" data-hint="1" tabindex="-1" title="Tier 1 Hint (Key 1): Reveal mutating slot">
        <span class="gc-hint-tier">T1</span> Slot
      </button>
      <button type="button" class="gc-hint-btn" data-hint="2" tabindex="-1" title="Tier 2 Hint (Key 2): Reveal letter in mutating slot">
        <span class="gc-hint-tier">T2</span> Letter
      </button>
      <button type="button" class="gc-hint-btn" data-hint="3" tabindex="-1" title="Tier 3 Hint (Key 3): Reveal & lock full step">
        <span class="gc-hint-tier">T3</span> Step
      </button>
      <button type="button" class="gc-hint-btn gc-hint-copy" data-action="copy-prev" tabindex="-1" title="Copy previous word (Space)">
        Copy Prev
      </button>
      <button type="button" class="gc-hint-btn gc-hint-results" data-action="open-results" tabindex="-1" hidden>
        Results &amp; Share
      </button>
    `;
    this.hintBtns = [
      hintBar.querySelector('[data-hint="1"]')!,
      hintBar.querySelector('[data-hint="2"]')!,
      hintBar.querySelector('[data-hint="3"]')!,
    ];
    this.copyPrevBtn = hintBar.querySelector('[data-action="copy-prev"]')!;
    this.resultsBtn = hintBar.querySelector('[data-action="open-results"]')!;

    this.hintBtns[0].addEventListener('click', (e) => {
      (e.currentTarget as HTMLButtonElement).blur();
      this.callbacks.onHintTier(1);
    });
    this.hintBtns[1].addEventListener('click', (e) => {
      (e.currentTarget as HTMLButtonElement).blur();
      this.callbacks.onHintTier(2);
    });
    this.hintBtns[2].addEventListener('click', (e) => {
      (e.currentTarget as HTMLButtonElement).blur();
      this.callbacks.onHintTier(3);
    });
    this.copyPrevBtn.addEventListener('click', (e) => {
      (e.currentTarget as HTMLButtonElement).blur();
      this.callbacks.onCopyPrev();
    });
    this.resultsBtn.addEventListener('click', (e) => {
      (e.currentTarget as HTMLButtonElement).blur();
      this.openModal('gameover');
    });

    const keyboard = document.createElement('div');
    keyboard.className = 'gc-keyboard';
    keyboard.setAttribute('role', 'group');
    keyboard.setAttribute('aria-label', 'Letter Keyboard');

    for (const rowKeys of KEY_ROWS) {
      const rowEl = document.createElement('div');
      rowEl.className = 'gc-key-row';
      for (const key of rowKeys) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.tabIndex = -1;
        btn.dataset.key = key;
        if (key === 'ENTER') {
          btn.className = 'gc-key gc-key-wide gc-key-enter';
          btn.textContent = 'ENTER';
          btn.setAttribute('aria-label', 'Submit word');
          btn.addEventListener('click', (e) => {
            (e.currentTarget as HTMLButtonElement).blur();
            this.callbacks.onSubmit();
          });
        } else if (key === 'BACK') {
          btn.className = 'gc-key gc-key-wide';
          btn.textContent = '⌫';
          btn.setAttribute('aria-label', 'Backspace');
          btn.addEventListener('click', (e) => {
            (e.currentTarget as HTMLButtonElement).blur();
            this.callbacks.onBackspace();
          });
        } else {
          btn.className = 'gc-key';
          btn.textContent = key;
          btn.setAttribute('aria-label', `Letter ${key}`);
          btn.addEventListener('click', (e) => {
            (e.currentTarget as HTMLButtonElement).blur();
            this.callbacks.onLetter(key);
          });
        }
        this.keyButtons.set(key, btn);
        rowEl.appendChild(btn);
      }
      keyboard.appendChild(rowEl);
    }

    bottomDock.appendChild(this.feedbackEl);
    bottomDock.appendChild(hintBar);
    bottomDock.appendChild(keyboard);

    this.hudEl.appendChild(topBar);
    this.hudEl.appendChild(bottomDock);

    // 3. Modal Backdrop + Card
    this.modalBackdrop = document.createElement('div');
    this.modalBackdrop.className = 'gc-modal-backdrop';
    this.modalBackdrop.hidden = true;
    this.modalCard = document.createElement('div');
    this.modalCard.className = 'gc-modal-card';
    this.modalCard.setAttribute('role', 'dialog');
    this.modalCard.setAttribute('aria-modal', 'true');
    this.modalBackdrop.appendChild(this.modalCard);

    this.modalBackdrop.addEventListener('click', (e) => {
      if (e.target === this.modalBackdrop && this.activeModal !== 'pause') {
        this.closeModal();
      }
    });

    this.root.appendChild(this.titleOverlay);
    this.root.appendChild(this.hudEl);
    this.root.appendChild(this.modalBackdrop);
  }

  private bindKeyboard(): void {
    // Capture phase ensures SimulatorControls never intercepts WASDQE during puzzle typing
    document.addEventListener(
      'keydown',
      (event: KeyboardEvent) => {
        if (event.ctrlKey || event.metaKey || event.altKey) return;

        if (this.activeModal !== 'none') {
          if (event.key === 'Escape') {
            event.preventDefault();
            event.stopImmediatePropagation();
            if (this.activeModal === 'pause') {
              this.closeModal();
            } else {
              this.closeModal();
            }
          } else if (this.activeModal === 'gameover' && event.key === 'Enter') {
            event.preventDefault();
            event.stopImmediatePropagation();
            this.closeModal();
            this.callbacks.onStartPractice();
          }
          return;
        }

        if (this.screenState === 'title') {
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            event.stopImmediatePropagation();
            this.callbacks.onStartDaily();
          }
          return;
        }

        if (this.screenState === 'playing') {
          if (event.key === 'Escape') {
            event.preventDefault();
            event.stopImmediatePropagation();
            this.togglePause();
            return;
          }
          if (/^[a-zA-Z]$/.test(event.key)) {
            event.preventDefault();
            event.stopImmediatePropagation();
            this.callbacks.onLetter(event.key.toUpperCase());
            return;
          }
          if (event.key === 'Backspace') {
            event.preventDefault();
            event.stopImmediatePropagation();
            this.callbacks.onBackspace();
            return;
          }
          if (event.key === 'Enter') {
            event.preventDefault();
            event.stopImmediatePropagation();
            this.callbacks.onSubmit();
            return;
          }
          if (event.key === ' ') {
            event.preventDefault();
            event.stopImmediatePropagation();
            this.callbacks.onCopyPrev();
            return;
          }
          if (event.key === '1' || event.key === '2' || event.key === '3') {
            event.preventDefault();
            event.stopImmediatePropagation();
            this.callbacks.onHintTier(Number(event.key) as 1 | 2 | 3);
            return;
          }
          if (event.key === 'ArrowLeft') {
            event.preventDefault();
            event.stopImmediatePropagation();
            this.callbacks.onMoveCursor(0, -1);
            return;
          }
          if (event.key === 'ArrowRight') {
            event.preventDefault();
            event.stopImmediatePropagation();
            this.callbacks.onMoveCursor(0, 1);
            return;
          }
          if (event.key === 'ArrowUp') {
            event.preventDefault();
            event.stopImmediatePropagation();
            this.callbacks.onMoveCursor(-1, 0);
            return;
          }
          if (event.key === 'ArrowDown') {
            event.preventDefault();
            event.stopImmediatePropagation();
            this.callbacks.onMoveCursor(1, 0);
          }
        }
      },
      true
    );
  }

  getScreenState(): ShellScreenState {
    return this.screenState;
  }

  setScreenState(next: ShellScreenState): void {
    this.screenState = next;
    document.body.dataset.state = next;
    this.titleOverlay.hidden = next !== 'title';
    this.hudEl.hidden = next === 'title';
  }

  togglePause(): void {
    if (this.activeModal === 'pause') {
      this.closeModal();
    } else if (this.screenState === 'playing') {
      this.openModal('pause');
    }
  }

  openModal(modal: Exclude<SubModalType, 'none'>): void {
    if (this.activeModal === 'none') {
      this.returnStateAfterSubModal =
        this.screenState === 'paused' ? 'playing' : this.screenState;
    }
    this.activeModal = modal;
    if (modal === 'pause') {
      this.setScreenState('paused');
      this.callbacks.onPauseChange(true);
    } else if (modal === 'gameover') {
      this.setScreenState('gameover');
    }
    this.modalBackdrop.hidden = false;
    this.renderModalContent();
  }

  closeModal(): void {
    const wasPause = this.activeModal === 'pause';
    this.activeModal = 'none';
    this.modalBackdrop.hidden = true;
    this.modalCard.innerHTML = '';
    if (wasPause) {
      this.callbacks.onPauseChange(false);
    }
    if (this.latestState.status !== 'playing' && this.screenState !== 'title') {
      this.setScreenState('gameover');
    } else {
      this.setScreenState(
        this.returnStateAfterSubModal === 'title' ? 'title' : 'playing'
      );
    }
  }

  render(state: PuzzleState, stats: PlayerStats): void {
    this.latestState = state;
    this.latestStats = stats;

    // Update Title screen metadata
    const isCompletedToday = stats.lastCompletedDate === state.dateKey && state.mode === 'daily';
    this.titleBadgeEl.textContent = isCompletedToday
      ? `DAILY #${state.dailyNumber} · SOLVED`
      : `DAILY #${state.dailyNumber}`;
    this.titlePuzzleTitleEl.textContent = state.puzzle.title;
    this.titlePreviewEl.textContent = `${state.puzzle.start} → · · · · → ${state.puzzle.goal}`;
    this.titlePrimaryBtn.textContent =
      state.mode === 'daily' && state.status !== 'playing'
        ? "View Today's Chain"
        : state.mode === 'daily' && state.movesUsed > 0
          ? "Resume Today's Chain"
          : "Play Today's Chain";

    // Update HUD bar
    this.hudModeEl.textContent =
      state.mode === 'daily' ? `DAILY #${state.dailyNumber}` : 'PRACTICE';
    this.hudClueEl.textContent = `${state.puzzle.title} — ${state.puzzle.clue}`;
    this.hudMovesEl.textContent = `${state.movesUsed}/${state.maxMoves}`;
    this.hudStreakEl.textContent = `${stats.currentStreak}`;

    // Feedback strip
    this.feedbackEl.textContent = state.feedback;
    this.feedbackEl.dataset.tone = state.feedbackTone;

    // Hint buttons state
    const activeRow = state.rows[state.activeRow];
    const rowLocked = state.status !== 'playing' || activeRow.locked;
    this.hintBtns[0].disabled =
      rowLocked || (activeRow.hintTierUsed >= 1 && activeRow.hintSlot !== null);
    this.hintBtns[1].disabled = rowLocked || activeRow.hintTierUsed >= 2;
    this.hintBtns[2].disabled = rowLocked;
    this.copyPrevBtn.disabled = rowLocked;
    this.copyPrevBtn.hidden = state.status !== 'playing';
    this.resultsBtn.hidden = state.status === 'playing';

    // Keyboard letter color hints from submitted rows
    const keyStatus = this.computeKeyboardStatuses(state);
    for (const [key, btn] of this.keyButtons.entries()) {
      if (key === 'ENTER' || key === 'BACK') {
        btn.disabled = state.status !== 'playing';
        continue;
      }
      btn.disabled = state.status !== 'playing';
      const st = keyStatus.get(key);
      btn.dataset.status = st ?? 'unused';
    }

    if (this.activeModal !== 'none') {
      this.renderModalContent();
    }
  }

  private computeKeyboardStatuses(state: PuzzleState): Map<string, TileLogicStatus> {
    const priority: Record<TileLogicStatus, number> = {
      empty: 0,
      editing: 0,
      absent: 1,
      present: 2,
      'hint-letter': 3,
      'hint-solved': 4,
      exact: 5,
      'anchor-start': 5,
      'anchor-goal': 5,
    };
    const map = new Map<string, TileLogicStatus>();
    for (const row of state.rows) {
      if (!row.submittedWord) continue;
      for (let c = 0; c < 4; c++) {
        const ch = row.letters[c];
        const st = row.statuses[c];
        if (!ch) continue;
        const prev = map.get(ch);
        if (!prev || priority[st] > priority[prev]) {
          map.set(ch, st);
        }
      }
    }
    return map;
  }

  private updateMuteButton(): void {
    this.muteBtn.textContent = this.muted ? '🔇' : '🔊';
    this.muteBtn.setAttribute(
      'aria-label',
      this.muted ? 'Unmute Sound' : 'Mute Sound'
    );
  }

  private renderModalContent(): void {
    if (this.activeModal === 'pause') {
      this.modalCard.innerHTML = `
        <h2 class="gc-modal-title">Paused</h2>
        <p class="gc-modal-sub">${
          this.latestState.mode === 'daily'
            ? `Daily #${this.latestState.dailyNumber}`
            : 'Practice Mode'
        } · ${this.latestState.puzzle.title}</p>
        <div class="gc-modal-stack">
          <button type="button" class="gc-btn gc-btn-primary" data-modal-action="resume" tabindex="-1">Resume</button>
          <button type="button" class="gc-btn gc-btn-secondary" data-modal-action="restart" tabindex="-1">Restart Puzzle</button>
          <button type="button" class="gc-btn gc-btn-secondary" data-modal-action="practice" tabindex="-1">New Practice Chain</button>
          <button type="button" class="gc-btn gc-btn-ghost" data-modal-action="help" tabindex="-1">How to Play</button>
          <button type="button" class="gc-btn gc-btn-ghost" data-modal-action="stats" tabindex="-1">Statistics</button>
          <button type="button" class="gc-btn gc-btn-ghost" data-modal-action="title" tabindex="-1">Return to Title</button>
        </div>
      `;
      this.bindModalButton('resume', () => this.closeModal());
      this.bindModalButton('restart', () => {
        this.closeModal();
        this.callbacks.onRestartCurrent();
      });
      this.bindModalButton('practice', () => {
        this.closeModal();
        this.callbacks.onStartPractice();
      });
      this.bindModalButton('help', () => this.openModal('help'));
      this.bindModalButton('stats', () => this.openModal('stats'));
      this.bindModalButton('title', () => {
        this.closeModal();
        this.callbacks.onReturnTitle();
      });
      return;
    }

    if (this.activeModal === 'help') {
      this.modalCard.innerHTML = `
        <div class="gc-modal-header">
          <h2 class="gc-modal-title">How to Play</h2>
          <button type="button" class="gc-icon-btn" data-modal-action="close" aria-label="Close" tabindex="-1">✕</button>
        </div>
        <div class="gc-help-body">
          <p>Bridge <strong>START</strong> to <strong>GOAL</strong> in 4 valid 4-letter words. Each step must change <strong>exactly 1 letter</strong> from the row above it.</p>
          <div class="gc-help-legend">
            <div><span class="gc-swatch gc-swatch-exact">🟩</span> Letter is in the optimal step &amp; right slot</div>
            <div><span class="gc-swatch gc-swatch-present">🟨</span> Letter appears in another slot of the step</div>
            <div><span class="gc-swatch gc-swatch-absent">⬜</span> Valid chain step, letter not in canonical step</div>
          </div>
          <h3>Three-Tier Hint System</h3>
          <div class="gc-help-legend">
            <div><span class="gc-swatch gc-swatch-t1">T1</span> <strong>Slot:</strong> Highlights which letter slot mutates</div>
            <div><span class="gc-swatch gc-swatch-t2">T2</span> <strong>Letter:</strong> Locks the target letter in that slot</div>
            <div><span class="gc-swatch gc-swatch-t3">T3</span> <strong>Step:</strong> Reveals &amp; locks the full bridge word</div>
          </div>
          <p class="gc-help-note">Any valid 4-step chain that links cleanly into Goal wins! Click any 3D tile or use your keyboard.</p>
        </div>
        <button type="button" class="gc-btn gc-btn-primary" data-modal-action="close" tabindex="-1">Got It</button>
      `;
      this.modalCard
        .querySelectorAll('[data-modal-action="close"]')
        .forEach((el) =>
          el.addEventListener('click', (e) => {
            (e.currentTarget as HTMLButtonElement).blur();
            this.closeModal();
          })
        );
      return;
    }

    if (this.activeModal === 'stats') {
      const winPct =
        this.latestStats.played > 0
          ? Math.round((this.latestStats.wins / this.latestStats.played) * 100)
          : 0;
      const distEntries = ['4', '5', '6', '7', '8'].map((k) => ({
        moves: k,
        count: this.latestStats.moveDistribution[k] ?? 0,
      }));
      const maxCount = Math.max(1, ...distEntries.map((d) => d.count));

      this.modalCard.innerHTML = `
        <div class="gc-modal-header">
          <h2 class="gc-modal-title">Streak Statistics</h2>
          <button type="button" class="gc-icon-btn" data-modal-action="close" aria-label="Close" tabindex="-1">✕</button>
        </div>
        <div class="gc-stats-grid">
          <div class="gc-metric"><div class="gc-metric-val">${this.latestStats.played}</div><div class="gc-metric-lbl">Played</div></div>
          <div class="gc-metric"><div class="gc-metric-val">${winPct}%</div><div class="gc-metric-lbl">Win %</div></div>
          <div class="gc-metric"><div class="gc-metric-val">${this.latestStats.currentStreak}</div><div class="gc-metric-lbl">Streak</div></div>
          <div class="gc-metric"><div class="gc-metric-val">${this.latestStats.maxStreak}</div><div class="gc-metric-lbl">Max Streak</div></div>
        </div>
        <div class="gc-stats-subgrid">
          <div class="gc-submetric">Pure Solves (0 Hints): <strong>${this.latestStats.pureSolves}</strong></div>
          <div class="gc-submetric">Best Moves: <strong>${this.latestStats.bestMoves ?? '—'}</strong></div>
        </div>
        <div class="gc-dist-title">Move Distribution</div>
        <div class="gc-dist-bars">
          ${distEntries
            .map((d) => {
              const widthPct = Math.max(10, Math.round((d.count / maxCount) * 100));
              return `
                <div class="gc-dist-row">
                  <span class="gc-dist-key">${d.moves}</span>
                  <div class="gc-dist-track">
                    <div class="gc-dist-fill" style="width: ${d.count > 0 ? widthPct : 8}%">${d.count}</div>
                  </div>
                </div>
              `;
            })
            .join('')}
        </div>
        <button type="button" class="gc-btn gc-btn-primary" data-modal-action="close" tabindex="-1">Done</button>
      `;
      this.modalCard
        .querySelectorAll('[data-modal-action="close"]')
        .forEach((el) =>
          el.addEventListener('click', (e) => {
            (e.currentTarget as HTMLButtonElement).blur();
            this.closeModal();
          })
        );
      return;
    }

    if (this.activeModal === 'gameover') {
      const won = this.latestState.status === 'won';
      const shareText = buildShareGrid(
        this.latestState,
        this.latestStats.currentStreak
      );
      const solveBadge =
        won && this.latestState.hintsUsedCount === 0
          ? 'Pure Solve · 0 Hints'
          : won && this.latestState.solvedViaAlternatePath
            ? 'Creative Alternate Chain'
            : won
              ? `${this.latestState.hintsUsedCount} Hint${this.latestState.hintsUsedCount === 1 ? '' : 's'} Used`
              : `Optimal: ${this.latestState.puzzle.solution.join(' → ')}`;

      this.modalCard.innerHTML = `
        <div class="gc-modal-header">
          <h2 class="gc-modal-title">${won ? 'Chain Complete!' : 'Chain Broken'}</h2>
          <button type="button" class="gc-icon-btn" data-modal-action="view-board" aria-label="Inspect 3D Board" tabindex="-1">✕</button>
        </div>
        <p class="gc-modal-sub">${solveBadge}</p>
        <div class="gc-stats-grid">
          <div class="gc-metric"><div class="gc-metric-val">${won ? this.latestState.movesUsed : 'X'}/${this.latestState.maxMoves}</div><div class="gc-metric-lbl">Moves</div></div>
          <div class="gc-metric"><div class="gc-metric-val">${this.latestState.hintsUsedCount}</div><div class="gc-metric-lbl">Hints</div></div>
          <div class="gc-metric"><div class="gc-metric-val">${this.latestStats.currentStreak}</div><div class="gc-metric-lbl">Streak</div></div>
          <div class="gc-metric"><div class="gc-metric-val">${this.latestStats.bestMoves ?? '—'}</div><div class="gc-metric-lbl">Best</div></div>
        </div>
        <div class="gc-share-box">
          <div class="gc-share-label">Spoiler-Free Result Grid</div>
          <pre class="gc-share-grid" data-role="share-grid"></pre>
          <div class="gc-copy-status" data-role="copy-status">${this.copyStatusText}</div>
        </div>
        <div class="gc-modal-stack">
          <button type="button" class="gc-btn gc-btn-primary" data-modal-action="copy-grid" tabindex="-1">Copy Result Grid</button>
          <div class="gc-title-secondary-row">
            <button type="button" class="gc-btn gc-btn-secondary" data-start="true" data-modal-action="next-practice" tabindex="-1">Practice Chain</button>
            <button type="button" class="gc-btn gc-btn-ghost" data-modal-action="stats" tabindex="-1">Stats</button>
            <button type="button" class="gc-btn gc-btn-ghost" data-modal-action="view-board" tabindex="-1">Board</button>
          </div>
        </div>
      `;

      const preEl = this.modalCard.querySelector('[data-role="share-grid"]')!;
      preEl.textContent = shareText;

      this.bindModalButton('copy-grid', () => void this.copyShareGrid(shareText));
      this.bindModalButton('next-practice', () => {
        this.closeModal();
        this.callbacks.onStartPractice();
      });
      this.bindModalButton('stats', () => this.openModal('stats'));
      this.modalCard
        .querySelectorAll('[data-modal-action="view-board"]')
        .forEach((el) =>
          el.addEventListener('click', (e) => {
            (e.currentTarget as HTMLButtonElement).blur();
            this.closeModal();
          })
        );
    }
  }

  private bindModalButton(action: string, handler: () => void): void {
    const btn = this.modalCard.querySelector(`[data-modal-action="${action}"]`);
    if (btn) {
      btn.addEventListener('click', (e) => {
        (e.currentTarget as HTMLButtonElement).blur();
        handler();
      });
    }
  }

  private async copyShareGrid(text: string): Promise<void> {
    let copied = false;
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
        copied = true;
      }
    } catch {
      copied = false;
    }

    if (!copied) {
      try {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        copied = document.execCommand('copy');
        ta.remove();
      } catch {
        copied = false;
      }
    }

    this.copyStatusText = copied
      ? 'Copied spoiler-free grid!'
      : 'Grid ready — select & copy above.';
    const statusEl = this.modalCard.querySelector('[data-role="copy-status"]');
    if (statusEl) statusEl.textContent = this.copyStatusText;

    if (this.copyResetTimer !== null) window.clearTimeout(this.copyResetTimer);
    this.copyResetTimer = window.setTimeout(() => {
      this.copyStatusText = '';
      const el = this.modalCard.querySelector('[data-role="copy-status"]');
      if (el) el.textContent = '';
    }, 2600);
  }
}
