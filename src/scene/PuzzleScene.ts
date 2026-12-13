import * as THREE from 'three';
import * as xb from 'xrblocks';
import type {PuzzleState, TileLogicStatus} from '../game/engine';
import {ParticleBurst3D} from './ParticleBurst3D';
import {
  createSharedTileResources,
  type SharedTileResources,
  TileCard3D,
  TILE_HEIGHT,
  TILE_WIDTH,
  type TileVisualState,
} from './TileCard3D';

export type ShellVisualMode = 'title' | 'playing' | 'paused' | 'gameover';

export interface SceneActionHandlers {
  onTileSelect: (rowIndex: number, colIndex: number) => void;
  onHintTier: (tier: 1 | 2 | 3) => void;
  onCopyPrev: () => void;
  onSubmit: () => void;
}

const COL_GAP = 0.022;
const ROW_GAP = 0.032;
const GRID_STEP_X = TILE_WIDTH + COL_GAP;
const GRID_STEP_Y = TILE_HEIGHT + ROW_GAP;

function createBoardFrameGeometry(width: number, height: number): THREE.ExtrudeGeometry {
  const hw = width / 2;
  const hh = height / 2;
  const r = 0.036;
  const shape = new THREE.Shape();
  shape.moveTo(-hw + r, -hh);
  shape.lineTo(hw - r, -hh);
  shape.quadraticCurveTo(hw, -hh, hw, -hh + r);
  shape.lineTo(hw, hh - r);
  shape.quadraticCurveTo(hw, hh, hw - r, hh);
  shape.lineTo(-hw + r, hh);
  shape.quadraticCurveTo(-hw, hh, -hw, hh - r);
  shape.lineTo(-hw, -hh + r);
  shape.quadraticCurveTo(-hw, -hh, -hw + r, -hh);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.034,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.008,
    bevelSegments: 3,
    curveSegments: 8,
  });
  geo.center();
  return geo;
}

export class PuzzleScene extends xb.Script {
  private handlers: SceneActionHandlers;
  private sharedTileResources: SharedTileResources;

  private boardRoot = new THREE.Group();
  private tiles: TileCard3D[][] = []; // 6 rows x 4 cols (0=start, 1..4=bridges, 5=goal)
  private chainBars: THREE.Mesh[] = [];
  private chainBarMaterials: THREE.MeshStandardMaterial[] = [];
  private chainPins: THREE.Mesh[][] = [];

  private frameGeometry: THREE.ExtrudeGeometry;
  private frameMaterial: THREE.MeshStandardMaterial;
  private trimGeometry: THREE.BoxGeometry;
  private trimMaterial: THREE.MeshStandardMaterial;
  private barGeometry: THREE.BoxGeometry;
  private pinGeometry: THREE.CylinderGeometry;
  private pinMaterialIdle: THREE.MeshStandardMaterial;
  private pinMaterialLit: THREE.MeshStandardMaterial;

  private particles = new ParticleBurst3D();

  // Spatial UI card alongside monolith for XR & desktop spatial interaction
  private spatialCard!: xb.UICard;
  private spatialTitleText!: xb.UIText;
  private spatialClueText!: xb.UIText;
  private spatialStatusText!: xb.UIText;
  private hint1Btn!: xb.UIButton;
  private hint2Btn!: xb.UIButton;
  private hint3Btn!: xb.UIButton;
  private copyBtn!: xb.UIButton;
  private submitBtn!: xb.UIButton;

  private shellMode: ShellVisualMode = 'title';
  private clock = 0;
  private isInXRSession = false;

  // Scratch vector for bursts (no per-frame allocations)
  private burstOrigin = new THREE.Vector3();

  constructor(handlers: SceneActionHandlers) {
    super();
    this.handlers = handlers;
    this.name = 'GlyphChainPuzzleScene';
    this.sharedTileResources = createSharedTileResources();

    const frameWidth = GRID_STEP_X * 4 + 0.075;
    const frameHeight = GRID_STEP_Y * 6 + 0.075;
    this.frameGeometry = createBoardFrameGeometry(frameWidth, frameHeight);
    this.frameMaterial = new THREE.MeshStandardMaterial({
      color: 0x0b101d,
      roughness: 0.42,
      metalness: 0.38,
    });
    this.trimGeometry = new THREE.BoxGeometry(frameWidth * 0.72, 0.008, 0.012);
    this.trimMaterial = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0ea5e9,
      emissiveIntensity: 0.45,
      roughness: 0.25,
      metalness: 0.6,
    });
    this.barGeometry = new THREE.BoxGeometry(GRID_STEP_X * 3 + 0.02, 0.0065, 0.01);
    this.pinGeometry = new THREE.CylinderGeometry(0.0055, 0.0055, ROW_GAP + 0.008, 10);
    this.pinMaterialIdle = new THREE.MeshStandardMaterial({
      color: 0x26314a,
      roughness: 0.5,
      metalness: 0.35,
    });
    this.pinMaterialLit = new THREE.MeshStandardMaterial({
      color: 0x34d399,
      emissive: 0x10b981,
      emissiveIntensity: 0.55,
      roughness: 0.3,
      metalness: 0.45,
    });

    this.buildBoard(frameHeight);
    this.buildSpatialCard();
  }

  private buildBoard(frameHeight: number): void {
    this.boardRoot.position.set(0, 1.52, -1.24);
    this.add(this.boardRoot);

    const backing = new THREE.Mesh(this.frameGeometry, this.frameMaterial);
    backing.position.set(0, 0, -0.024);
    backing.xb = {pointerEvents: 'none'};
    this.boardRoot.add(backing);

    const topTrim = new THREE.Mesh(this.trimGeometry, this.trimMaterial);
    topTrim.position.set(0, frameHeight / 2 + 0.002, -0.006);
    topTrim.xb = {pointerEvents: 'none'};
    this.boardRoot.add(topTrim);

    const bottomTrim = new THREE.Mesh(this.trimGeometry, this.trimMaterial);
    bottomTrim.position.set(0, -frameHeight / 2 - 0.002, -0.006);
    bottomTrim.xb = {pointerEvents: 'none'};
    this.boardRoot.add(bottomTrim);

    // 6 rows (0 = Start, 1..4 = Bridge rows 0..3, 5 = Goal)
    const startY = ((6 - 1) * GRID_STEP_Y) / 2;
    const startX = -((4 - 1) * GRID_STEP_X) / 2;

    for (let r = 0; r < 6; r++) {
      const rowTiles: TileCard3D[] = [];
      const y = startY - r * GRID_STEP_Y;
      const isAnchor = r === 0 || r === 5;
      const bridgeRowIndex = r - 1;

      for (let c = 0; c < 4; c++) {
        const x = startX + c * GRID_STEP_X;
        const tile = new TileCard3D(
          isAnchor ? r : bridgeRowIndex,
          c,
          isAnchor,
          this.sharedTileResources,
          isAnchor
            ? undefined
            : (rowIdx, colIdx) => this.handlers.onTileSelect(rowIdx, colIdx)
        );
        tile.position.set(x, y, 0);
        this.boardRoot.add(tile);
        rowTiles.push(tile);
      }
      this.tiles.push(rowTiles);

      // Build chain link connector rail below rows 0..4
      if (r < 5) {
        const linkY = y - GRID_STEP_Y / 2;
        const barMat = new THREE.MeshStandardMaterial({
          color: 0x1f2a42,
          emissive: 0x0f172a,
          emissiveIntensity: 0.2,
          roughness: 0.4,
          metalness: 0.45,
        });
        const bar = new THREE.Mesh(this.barGeometry, barMat);
        bar.position.set(0, linkY, -0.002);
        bar.xb = {pointerEvents: 'none'};
        this.boardRoot.add(bar);
        this.chainBars.push(bar);
        this.chainBarMaterials.push(barMat);

        const rowPins: THREE.Mesh[] = [];
        for (let c = 0; c < 4; c++) {
          const pin = new THREE.Mesh(this.pinGeometry, this.pinMaterialIdle);
          pin.position.set(startX + c * GRID_STEP_X, linkY, -0.002);
          pin.xb = {pointerEvents: 'none'};
          this.boardRoot.add(pin);
          rowPins.push(pin);
        }
        this.chainPins.push(rowPins);
      }
    }

    this.particles.position.set(0, 0, 0.02);
    this.boardRoot.add(this.particles);
  }

  private buildSpatialCard(): void {
    this.spatialTitleText = new xb.UIText({
      text: 'GLYPHCHAIN',
      style: {
        fontSize: 22,
        fontWeight: 'bold',
        color: '#f8fafc',
        textAlign: 'center',
      },
    });
    this.spatialClueText = new xb.UIText({
      text: 'Link Start to Goal by changing 1 letter per bridge step.',
      style: {
        fontSize: 15,
        lineHeight: 1.35,
        color: '#cbd5e1',
        textAlign: 'center',
      },
    });
    this.spatialStatusText = new xb.UIText({
      text: 'Moves: 0/8',
      style: {
        fontSize: 15,
        fontWeight: 'bold',
        color: '#7dd3fc',
        textAlign: 'center',
      },
    });

    const spatialBtnStyle = {
      flexGrow: 1,
      fontSize: 14,
      backgroundColor: '#1e293b',
      color: '#f8fafc',
      borderColor: '#475569',
      borderWidth: 1,
      ':hover': {backgroundColor: '#334155'},
      ':disabled': {backgroundColor: '#0f172a', color: '#64748b'},
    };

    this.hint1Btn = new xb.UIButton({
      label: 'T1: Slot',
      icon: 'ads_click',
      style: spatialBtnStyle,
      onClick: () => this.handlers.onHintTier(1),
    });
    this.hint2Btn = new xb.UIButton({
      label: 'T2: Letter',
      icon: 'lightbulb',
      style: spatialBtnStyle,
      onClick: () => this.handlers.onHintTier(2),
    });
    this.hint3Btn = new xb.UIButton({
      label: 'T3: Step',
      icon: 'bolt',
      style: {...spatialBtnStyle, flexGrow: 0, width: '100%'},
      onClick: () => this.handlers.onHintTier(3),
    });
    this.copyBtn = new xb.UIButton({
      label: 'Copy Prev',
      icon: 'content_copy',
      style: spatialBtnStyle,
      onClick: () => this.handlers.onCopyPrev(),
    });
    this.submitBtn = new xb.UIButton({
      label: 'Submit',
      icon: 'check_circle',
      style: {
        ...spatialBtnStyle,
        backgroundColor: '#0369a1',
        borderColor: '#38bdf8',
        ':hover': {backgroundColor: '#0284c7'},
      },
      onClick: () => this.handlers.onSubmit(),
    });

    this.spatialCard = new xb.UICard({
      size: {width: 0.36, height: 'auto'},
      manipulation: true,
      edge: true,
      style: {
        flexDirection: 'column',
        gap: 10,
        padding: 16,
      },
      children: [
        this.spatialTitleText,
        this.spatialClueText,
        this.spatialStatusText,
        new xb.UIPanel({
          style: {width: '100%', flexDirection: 'row', gap: 8},
          children: [this.hint1Btn, this.hint2Btn],
        }),
        this.hint3Btn,
        new xb.UIPanel({
          style: {width: '100%', flexDirection: 'row', gap: 8},
          children: [this.copyBtn, this.submitBtn],
        }),
        new xb.UIExitButton(),
      ],
    });
    this.spatialCard.name = 'Spatial Controls Deck';
    this.spatialCard.position.set(0.54, 1.48, -1.2);
    this.spatialCard.rotation.y = -0.22;
    this.spatialCard.visible = false;
    this.add(this.spatialCard);
  }

  init(): void {
    this.add(new THREE.HemisphereLight(0xf1f5f9, 0x1e293b, 2.35));

    const keyLight = new THREE.DirectionalLight(0xfff7ed, 2.1);
    keyLight.position.set(1.2, 2.4, 1.8);
    this.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x38bdf8, 0.95);
    rimLight.position.set(-1.6, 1.3, 0.9);
    this.add(rimLight);
  }

  onXRSessionStarted(): void {
    this.isInXRSession = true;
    this.updateSpatialVisibility();
  }

  onXRSessionEnded(): void {
    this.isInXRSession = false;
    this.updateSpatialVisibility();
  }

  setShellMode(mode: ShellVisualMode): void {
    this.shellMode = mode;
    this.updateSpatialVisibility();
  }

  private updateSpatialVisibility(): void {
    if (!this.spatialCard) return;
    const isDesktopWide =
      typeof window === 'undefined' ? true : window.innerWidth >= 900;
    this.spatialCard.visible =
      this.shellMode !== 'title' && (this.isInXRSession || isDesktopWide);
  }

  syncState(
    state: PuzzleState,
    options: {animateSubmission?: boolean; triggerShake?: boolean; emitWinBurst?: boolean} = {}
  ): void {
    // 1. Update Start & Goal anchor rows
    for (let c = 0; c < 4; c++) {
      this.tiles[0][c].applyState({
        letter: state.puzzle.start[c] ?? '',
        status: 'anchor-start',
        isAnchor: true,
        isActiveRow: false,
        isActiveCursor: false,
        isHintSlot: false,
        goalMatch: false,
        isLocked: true,
      });

      this.tiles[5][c].applyState({
        letter: state.puzzle.goal[c] ?? '',
        status: 'anchor-goal',
        isAnchor: true,
        isActiveRow: false,
        isActiveCursor: false,
        isHintSlot: false,
        goalMatch: true,
        isLocked: true,
      });
    }

    // 2. Update 4 bridge rows
    const submittedRow = options.animateSubmission ? state.lastSubmittedRow : null;
    for (let r = 0; r < 4; r++) {
      const rowData = state.rows[r];
      const isActiveRow = state.status === 'playing' && state.activeRow === r;
      const shouldFlip = submittedRow === r;

      for (let c = 0; c < 4; c++) {
        const isActiveCursor = isActiveRow && state.activeCol === c;
        const isHintSlot = rowData.hintSlot === c && rowData.hintTierUsed >= 1;
        const status: TileLogicStatus = rowData.statuses[c];
        const visualState: TileVisualState = {
          letter: rowData.letters[c],
          status,
          isAnchor: false,
          isActiveRow,
          isActiveCursor,
          isHintSlot,
          goalMatch: rowData.goalMatches[c],
          isLocked: rowData.locked,
        };
        this.tiles[r + 1][c].applyState(
          visualState,
          shouldFlip ? c * 0.075 : null
        );
      }

      if (options.triggerShake && state.lastErrorRow === r) {
        for (let c = 0; c < 4; c++) {
          this.tiles[r + 1][c].triggerShake();
        }
      }
    }

    // 3. Update 3D chain link bars & vertical pins
    for (let linkIdx = 0; linkIdx < 5; linkIdx++) {
      let linked = false;
      if (linkIdx === 0) {
        linked = Boolean(state.rows[0].submittedWord);
      } else if (linkIdx >= 1 && linkIdx <= 3) {
        linked = Boolean(
          state.rows[linkIdx - 1].submittedWord && state.rows[linkIdx].submittedWord
        );
      } else if (linkIdx === 4) {
        linked = state.status === 'won';
      }

      const mat = this.chainBarMaterials[linkIdx];
      if (state.status === 'won') {
        mat.color.setHex(0x34d399);
        mat.emissive.setHex(0x10b981);
        mat.emissiveIntensity = 0.72;
      } else if (linked) {
        mat.color.setHex(0x38bdf8);
        mat.emissive.setHex(0x0284c7);
        mat.emissiveIntensity = 0.55;
      } else {
        mat.color.setHex(0x1f2a42);
        mat.emissive.setHex(0x0f172a);
        mat.emissiveIntensity = 0.2;
      }

      const rowPins = this.chainPins[linkIdx];
      for (let c = 0; c < 4; c++) {
        rowPins[c].material =
          linked || state.status === 'won'
            ? this.pinMaterialLit
            : this.pinMaterialIdle;
      }
    }

    // 4. Trigger particle bursts on submission / win
    if (shouldBurstForSubmit(options.animateSubmission, submittedRow)) {
      const y = ((6 - 1) * GRID_STEP_Y) / 2 - (submittedRow! + 1) * GRID_STEP_Y;
      this.burstOrigin.set(0, y, 0.03);
      this.particles.emitBurst(
        this.burstOrigin,
        14,
        [0x34d399, 0x38bdf8, 0xfbbf24],
        0.75
      );
    }

    if (options.emitWinBurst) {
      this.burstOrigin.set(0, 0.1, 0.05);
      this.particles.emitBurst(
        this.burstOrigin,
        46,
        [0x34d399, 0xfbbf24, 0x38bdf8, 0xc084fc, 0xf472b6],
        1.25
      );
    }

    // 5. Update spatial UICard text & disabled states
    const modeTitle =
      state.mode === 'daily'
        ? `DAILY #${state.dailyNumber} · ${state.puzzle.title.toUpperCase()}`
        : `PRACTICE · ${state.puzzle.title.toUpperCase()}`;
    this.spatialTitleText.text = modeTitle;
    this.spatialClueText.text = state.puzzle.clue;
    this.spatialStatusText.text =
      state.status === 'won'
        ? `Solved in ${state.movesUsed}/${state.maxMoves} moves!`
        : state.status === 'lost'
          ? `Out of moves (${state.maxMoves}/${state.maxMoves})`
          : `Step ${state.activeRow + 1}/4 · Moves ${state.movesUsed}/${state.maxMoves}`;

    const activeRowData = state.rows[state.activeRow];
    const disablePlaying = state.status !== 'playing' || activeRowData.locked;
    this.hint1Btn.disabled =
      disablePlaying ||
      (activeRowData.hintTierUsed >= 1 && activeRowData.hintSlot !== null);
    this.hint2Btn.disabled = disablePlaying || activeRowData.hintTierUsed >= 2;
    this.hint3Btn.disabled = disablePlaying;
    this.copyBtn.disabled = disablePlaying;
    this.submitBtn.disabled = disablePlaying;
  }

  update(): void {
    const dt = Math.min(xb.getDeltaTime(), 0.05);
    this.clock += dt;

    if (!this.isInXRSession && typeof window !== 'undefined') {
      const aspect = window.innerWidth / Math.max(1, window.innerHeight);
      const isCompact = aspect < 0.85;
      const targetZ =
        this.shellMode === 'title' ? (isCompact ? -1.42 : -1.16) : isCompact ? -1.56 : -1.24;
      const targetY =
        this.shellMode === 'title' ? (isCompact ? 1.56 : 1.51) : isCompact ? 1.62 : 1.54;
      const targetX =
        this.shellMode === 'title'
          ? 0
          : this.spatialCard.visible
            ? -0.14
            : 0;

      if (this.shellMode === 'title') {
        this.boardRoot.position.x = THREE.MathUtils.lerp(
          this.boardRoot.position.x,
          targetX,
          1 - Math.exp(-8 * dt)
        );
        this.boardRoot.position.y = THREE.MathUtils.lerp(
          this.boardRoot.position.y,
          targetY + Math.sin(this.clock * 1.4) * 0.018,
          1 - Math.exp(-8 * dt)
        );
        this.boardRoot.position.z = THREE.MathUtils.lerp(
          this.boardRoot.position.z,
          targetZ,
          1 - Math.exp(-8 * dt)
        );
        this.boardRoot.rotation.y = THREE.MathUtils.lerp(
          this.boardRoot.rotation.y,
          Math.sin(this.clock * 0.65) * 0.14,
          1 - Math.exp(-6 * dt)
        );
      } else {
        this.boardRoot.position.x = THREE.MathUtils.lerp(
          this.boardRoot.position.x,
          targetX,
          1 - Math.exp(-10 * dt)
        );
        this.boardRoot.position.y = THREE.MathUtils.lerp(
          this.boardRoot.position.y,
          targetY,
          1 - Math.exp(-10 * dt)
        );
        this.boardRoot.position.z = THREE.MathUtils.lerp(
          this.boardRoot.position.z,
          targetZ,
          1 - Math.exp(-10 * dt)
        );
        this.boardRoot.rotation.y = THREE.MathUtils.lerp(
          this.boardRoot.rotation.y,
          0,
          1 - Math.exp(-10 * dt)
        );
      }

      if (this.spatialCard.visible) {
        this.spatialCard.position.x = THREE.MathUtils.lerp(
          this.spatialCard.position.x,
          0.46,
          1 - Math.exp(-10 * dt)
        );
        this.spatialCard.position.y = THREE.MathUtils.lerp(
          this.spatialCard.position.y,
          1.49,
          1 - Math.exp(-10 * dt)
        );
        this.spatialCard.position.z = THREE.MathUtils.lerp(
          this.spatialCard.position.z,
          -1.18,
          1 - Math.exp(-10 * dt)
        );
      }
      this.updateSpatialVisibility();
    }

    this.particles.update(dt);
  }

  dispose(): void {
    this.sharedTileResources.dispose();
    this.frameGeometry.dispose();
    this.frameMaterial.dispose();
    this.trimGeometry.dispose();
    this.trimMaterial.dispose();
    this.barGeometry.dispose();
    this.pinGeometry.dispose();
    this.pinMaterialIdle.dispose();
    this.pinMaterialLit.dispose();
    for (const mat of this.chainBarMaterials) {
      mat.dispose();
    }
    this.particles.dispose();
  }
}

function shouldBurstForSubmit(
  animateSubmission: boolean | undefined,
  submittedRow: number | null | undefined
): submittedRow is number {
  return Boolean(animateSubmission && submittedRow !== null && submittedRow !== undefined);
}
