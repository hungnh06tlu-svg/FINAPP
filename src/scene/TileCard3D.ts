import * as THREE from 'three';
import * as xb from 'xrblocks';
import type {TileLogicStatus} from '../game/engine';

export const TILE_WIDTH = 0.132;
export const TILE_HEIGHT = 0.146;
export const TILE_DEPTH = 0.02;
const CORNER_RADIUS = 0.016;

export interface TileVisualState {
  letter: string;
  status: TileLogicStatus;
  isAnchor: boolean;
  isActiveRow: boolean;
  isActiveCursor: boolean;
  isHintSlot: boolean;
  goalMatch: boolean;
  isLocked: boolean;
}

interface TilePalette {
  slabColor: number;
  slabEmissive: number;
  slabEmissiveIntensity: number;
  faceBg: string;
  faceBorder: string;
  letterColor: string;
  badgeColor: string;
  badgeText: string;
}

const PALETTES: Record<TileLogicStatus, TilePalette> = {
  empty: {
    slabColor: 0x1e2538,
    slabEmissive: 0x0b1020,
    slabEmissiveIntensity: 0.25,
    faceBg: '#171d2e',
    faceBorder: '#2f3b59',
    letterColor: '#94a3b8',
    badgeColor: '#64748b',
    badgeText: '',
  },
  editing: {
    slabColor: 0x2a3552,
    slabEmissive: 0x1d4ed8,
    slabEmissiveIntensity: 0.18,
    faceBg: '#1f2842',
    faceBorder: '#60a5fa',
    letterColor: '#f8fafc',
    badgeColor: '#93c5fd',
    badgeText: '',
  },
  'anchor-start': {
    slabColor: 0x8a5a14,
    slabEmissive: 0xf59e0b,
    slabEmissiveIntensity: 0.28,
    faceBg: '#2b200e',
    faceBorder: '#f59e0b',
    letterColor: '#fef3c7',
    badgeColor: '#fbbf24',
    badgeText: 'START',
  },
  'anchor-goal': {
    slabColor: 0x115e49,
    slabEmissive: 0x10b981,
    slabEmissiveIntensity: 0.3,
    faceBg: '#0c261f',
    faceBorder: '#34d399',
    letterColor: '#ecfdf5',
    badgeColor: '#34d399',
    badgeText: 'GOAL',
  },
  exact: {
    slabColor: 0x15803d,
    slabEmissive: 0x22c55e,
    slabEmissiveIntensity: 0.26,
    faceBg: '#113a23',
    faceBorder: '#4ade80',
    letterColor: '#f0fdf4',
    badgeColor: '#4ade80',
    badgeText: '',
  },
  present: {
    slabColor: 0xb45309,
    slabEmissive: 0xf59e0b,
    slabEmissiveIntensity: 0.24,
    faceBg: '#3b260b',
    faceBorder: '#fbbf24',
    letterColor: '#fffbeb',
    badgeColor: '#fbbf24',
    badgeText: '',
  },
  absent: {
    slabColor: 0x334155,
    slabEmissive: 0x0f172a,
    slabEmissiveIntensity: 0.15,
    faceBg: '#232c3d',
    faceBorder: '#475569',
    letterColor: '#cbd5e1',
    badgeColor: '#94a3b8',
    badgeText: '',
  },
  'hint-letter': {
    slabColor: 0x0284c7,
    slabEmissive: 0x38bdf8,
    slabEmissiveIntensity: 0.34,
    faceBg: '#0c2d42',
    faceBorder: '#38bdf8',
    letterColor: '#e0f2fe',
    badgeColor: '#38bdf8',
    badgeText: 'KEY',
  },
  'hint-solved': {
    slabColor: 0x6d28d9,
    slabEmissive: 0xa855f7,
    slabEmissiveIntensity: 0.3,
    faceBg: '#261447',
    faceBorder: '#c084fc',
    letterColor: '#faf5ff',
    badgeColor: '#c084fc',
    badgeText: 'STEP',
  },
};

function createRoundedRectShape(w: number, h: number, r: number): THREE.Shape {
  const hw = w / 2;
  const hh = h / 2;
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
  return shape;
}

export interface SharedTileResources {
  slabGeometry: THREE.ExtrudeGeometry;
  faceGeometry: THREE.PlaneGeometry;
  cursorRingGeometry: THREE.ShapeGeometry;
  backMaterial: THREE.MeshStandardMaterial;
  dispose: () => void;
}

export function createSharedTileResources(): SharedTileResources {
  const slabShape = createRoundedRectShape(
    TILE_WIDTH - 0.006,
    TILE_HEIGHT - 0.006,
    CORNER_RADIUS
  );
  const slabGeometry = new THREE.ExtrudeGeometry(slabShape, {
    depth: TILE_DEPTH - 0.006,
    bevelEnabled: true,
    bevelThickness: 0.003,
    bevelSize: 0.003,
    bevelSegments: 2,
    curveSegments: 6,
  });
  slabGeometry.center();

  const faceGeometry = new THREE.PlaneGeometry(
    TILE_WIDTH * 0.89,
    TILE_HEIGHT * 0.89
  );

  // Thin crisp frame ring for active cursor / hint slot pulse
  const outer = createRoundedRectShape(
    TILE_WIDTH + 0.013,
    TILE_HEIGHT + 0.013,
    CORNER_RADIUS + 0.005
  );
  const inner = createRoundedRectShape(
    TILE_WIDTH - 0.002,
    TILE_HEIGHT - 0.002,
    CORNER_RADIUS
  );
  outer.holes.push(inner);
  const cursorRingGeometry = new THREE.ShapeGeometry(outer, 6);

  const backMaterial = new THREE.MeshStandardMaterial({
    color: 0x161c2c,
    roughness: 0.4,
    metalness: 0.45,
  });

  return {
    slabGeometry,
    faceGeometry,
    cursorRingGeometry,
    backMaterial,
    dispose: () => {
      slabGeometry.dispose();
      faceGeometry.dispose();
      cursorRingGeometry.dispose();
      backMaterial.dispose();
    },
  };
}

export class TileCard3D extends xb.Script {
  readonly rowIndex: number;
  readonly colIndex: number;
  readonly isAnchor: boolean;
  private onTileSelect?: (rowIndex: number, colIndex: number) => void;

  private cardGroup = new THREE.Group();
  private slabMaterial: THREE.MeshStandardMaterial;
  private slabMesh: THREE.Mesh;
  private frontMaterial: THREE.MeshBasicMaterial;
  private frontMesh: THREE.Mesh;
  private backMesh: THREE.Mesh;
  private cursorRingMaterial: THREE.MeshBasicMaterial;
  private cursorRingMesh: THREE.Mesh;

  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D | null;
  private texture: THREE.CanvasTexture;

  private currentState: TileVisualState;
  private displayedState: TileVisualState;
  private pendingState: TileVisualState | null = null;
  private lastSignature = '';

  // Animation state
  private flipActive = false;
  private flipDelay = 0;
  private flipElapsed = 0;
  private flipSwapped = false;
  private readonly flipDuration = 0.44;

  private shakeElapsed = 0;
  private shakeActive = false;
  private readonly shakeDuration = 0.36;

  private popScale = 1;
  private popVelocity = 0;
  private hovered = false;
  private zOffset = 0;
  private pulseClock = 0;

  constructor(
    rowIndex: number,
    colIndex: number,
    isAnchor: boolean,
    shared: SharedTileResources,
    onTileSelect?: (rowIndex: number, colIndex: number) => void
  ) {
    super();
    this.rowIndex = rowIndex;
    this.colIndex = colIndex;
    this.isAnchor = isAnchor;
    this.onTileSelect = onTileSelect;
    this.name = `Tile_${rowIndex}_${colIndex}`;
    this.xb = {
      pointerEvents: isAnchor ? 'none' : 'auto',
    };

    const initialStatus: TileLogicStatus = isAnchor
      ? rowIndex === 0
        ? 'anchor-start'
        : 'anchor-goal'
      : 'empty';
    this.currentState = {
      letter: '',
      status: initialStatus,
      isAnchor,
      isActiveRow: false,
      isActiveCursor: false,
      isHintSlot: false,
      goalMatch: false,
      isLocked: isAnchor,
    };
    this.displayedState = {...this.currentState};

    this.add(this.cardGroup);

    this.slabMaterial = new THREE.MeshStandardMaterial({
      color: PALETTES[initialStatus].slabColor,
      emissive: PALETTES[initialStatus].slabEmissive,
      emissiveIntensity: PALETTES[initialStatus].slabEmissiveIntensity,
      roughness: 0.34,
      metalness: 0.22,
    });
    this.slabMesh = new THREE.Mesh(shared.slabGeometry, this.slabMaterial);
    this.cardGroup.add(this.slabMesh);

    this.canvas = document.createElement('canvas');
    this.canvas.width = 256;
    this.canvas.height = 288;
    this.ctx = this.canvas.getContext('2d');
    this.texture = new THREE.CanvasTexture(this.canvas);
    this.texture.colorSpace = THREE.SRGBColorSpace;
    this.texture.minFilter = THREE.LinearFilter;
    this.texture.magFilter = THREE.LinearFilter;

    this.frontMaterial = new THREE.MeshBasicMaterial({
      map: this.texture,
      transparent: true,
    });
    this.frontMesh = new THREE.Mesh(shared.faceGeometry, this.frontMaterial);
    this.frontMesh.position.z = TILE_DEPTH / 2 + 0.0014;
    this.frontMesh.xb = {pointerEvents: 'none'};
    this.cardGroup.add(this.frontMesh);

    this.backMesh = new THREE.Mesh(shared.faceGeometry, shared.backMaterial);
    this.backMesh.position.z = -(TILE_DEPTH / 2 + 0.0014);
    this.backMesh.rotation.y = Math.PI;
    this.backMesh.xb = {pointerEvents: 'none'};
    this.cardGroup.add(this.backMesh);

    this.cursorRingMaterial = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
    });
    this.cursorRingMesh = new THREE.Mesh(
      shared.cursorRingGeometry,
      this.cursorRingMaterial
    );
    this.cursorRingMesh.position.z = TILE_DEPTH / 2 + 0.0019;
    this.cursorRingMesh.visible = false;
    this.cursorRingMesh.xb = {pointerEvents: 'none'};
    this.cardGroup.add(this.cursorRingMesh);

    this.redrawTexture(this.displayedState);
  }

  applyState(next: TileVisualState, flipDelaySec: number | null = null): void {
    const prevLetter = this.currentState.letter;
    this.currentState = {...next};

    if (flipDelaySec !== null) {
      this.pendingState = {...next};
      this.flipActive = true;
      this.flipDelay = Math.max(0, flipDelaySec);
      this.flipElapsed = 0;
      this.flipSwapped = false;
      return;
    }

    if (!this.flipActive) {
      this.displayedState = {...next};
      this.redrawTexture(this.displayedState);
      this.syncSlabColors(this.displayedState);
      if (next.letter && next.letter !== prevLetter && !next.isAnchor) {
        this.triggerPop();
      }
    } else {
      this.pendingState = {...next};
    }
  }

  triggerPop(): void {
    this.popScale = 1.13;
    this.popVelocity = 0;
  }

  triggerShake(): void {
    this.shakeActive = true;
    this.shakeElapsed = 0;
  }

  private syncSlabColors(st: TileVisualState): void {
    const palette = PALETTES[st.status];
    this.slabMaterial.color.setHex(palette.slabColor);
    this.slabMaterial.emissive.setHex(palette.slabEmissive);
    const boost = st.isActiveCursor
      ? 0.14
      : st.isActiveRow && st.status === 'empty'
        ? 0.08
        : 0;
    this.slabMaterial.emissiveIntensity = palette.slabEmissiveIntensity + boost;
  }

  private redrawTexture(st: TileVisualState): void {
    const sig = [
      st.letter,
      st.status,
      st.isAnchor ? 1 : 0,
      st.isActiveRow ? 1 : 0,
      st.isActiveCursor ? 1 : 0,
      st.isHintSlot ? 1 : 0,
      st.goalMatch ? 1 : 0,
      st.isLocked ? 1 : 0,
    ].join('|');
    if (sig === this.lastSignature) return;
    this.lastSignature = sig;

    const ctx = this.ctx;
    if (!ctx) return;

    const w = this.canvas.width;
    const h = this.canvas.height;
    const palette = PALETTES[st.status];

    ctx.clearRect(0, 0, w, h);

    // Rounded tile face plate
    const pad = 10;
    const radius = 26;
    ctx.beginPath();
    ctx.roundRect(pad, pad, w - pad * 2, h - pad * 2, radius);
    ctx.fillStyle = st.isActiveRow && st.status === 'empty' ? '#1c243a' : palette.faceBg;
    ctx.fill();

    // Border stroke
    ctx.lineWidth = st.isActiveCursor ? 7 : st.isHintSlot ? 6 : 4;
    ctx.strokeStyle = st.isActiveCursor
      ? '#7dd3fc'
      : st.isHintSlot
        ? '#38bdf8'
        : st.isActiveRow && st.status === 'empty'
          ? '#475569'
          : palette.faceBorder;
    ctx.stroke();

    // Subtle top sheen
    const sheen = ctx.createLinearGradient(0, pad, 0, h * 0.45);
    sheen.addColorStop(0, 'rgba(255, 255, 255, 0.12)');
    sheen.addColorStop(1, 'rgba(255, 255, 255, 0.0)');
    ctx.fillStyle = sheen;
    ctx.beginPath();
    ctx.roundRect(pad + 3, pad + 3, w - (pad + 3) * 2, h * 0.42, radius - 4);
    ctx.fill();

    // Top micro badge (START / GOAL / KEY / STEP or Tier 1 slot indicator)
    const badgeLabel =
      palette.badgeText || (st.isHintSlot && !st.letter ? 'MUTATES' : '');
    if (badgeLabel) {
      ctx.font = '800 24px "Google Sans", "Segoe UI", Roboto, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillStyle = palette.badgeColor;
      ctx.fillText(badgeLabel, w / 2, 22);
    }

    // Goal-match subtle emerald pip in top-right corner for bridge tiles
    if (!st.isAnchor && st.goalMatch && st.letter) {
      ctx.beginPath();
      ctx.arc(w - 30, 32, 8, 0, Math.PI * 2);
      ctx.fillStyle = '#34d399';
      ctx.fill();
    }

    // Center Glyph
    if (st.letter) {
      ctx.font = '800 144px "Google Sans", "Segoe UI", Roboto, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
      ctx.fillText(st.letter, w / 2, h / 2 + 12);
      ctx.fillStyle = palette.letterColor;
      ctx.fillText(st.letter, w / 2, h / 2 + 8);
    } else if (st.isActiveCursor) {
      // Blink-ready bar indicator for empty focused cell
      ctx.fillStyle = 'rgba(125, 211, 252, 0.55)';
      ctx.beginPath();
      ctx.roundRect(w / 2 - 34, h / 2 + 44, 68, 8, 4);
      ctx.fill();
    } else if (st.isHintSlot) {
      ctx.font = '700 44px "Google Sans", "Segoe UI", Roboto, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(56, 189, 248, 0.65)';
      ctx.fillText('?', w / 2, h / 2 + 6);
    }

    this.texture.needsUpdate = true;
  }

  onObjectHoverEnter(): void {
    if (this.isAnchor) return;
    this.hovered = true;
  }

  onObjectHoverExit(): void {
    this.hovered = false;
  }

  onObjectSelectStart(event: xb.SelectEvent): void {
    if (this.isAnchor) return;
    event.stopGlobalPropagation();
    event.stopPropagation();
    this.triggerPop();
    this.onTileSelect?.(this.rowIndex, this.colIndex);
  }

  update(): void {
    const dt = Math.min(xb.getDeltaTime(), 0.05);
    this.pulseClock += dt;

    // 1. 3D Flip Animation
    if (this.flipActive) {
      if (this.flipDelay > 0) {
        this.flipDelay -= dt;
      } else {
        this.flipElapsed += dt;
        const rawT = Math.min(1, this.flipElapsed / this.flipDuration);
        if (rawT < 0.5) {
          const halfT = rawT * 2;
          const eased = halfT * halfT;
          this.cardGroup.rotation.x = eased * (Math.PI / 2);
        } else {
          if (!this.flipSwapped) {
            this.flipSwapped = true;
            if (this.pendingState) {
              this.displayedState = {...this.pendingState};
              this.pendingState = null;
            } else {
              this.displayedState = {...this.currentState};
            }
            this.redrawTexture(this.displayedState);
            this.syncSlabColors(this.displayedState);
            this.popScale = 1.1;
          }
          const halfT = (rawT - 0.5) * 2;
          const eased = 1 - Math.pow(1 - halfT, 2);
          this.cardGroup.rotation.x = -(Math.PI / 2) * (1 - eased);
        }

        if (rawT >= 1) {
          this.flipActive = false;
          this.cardGroup.rotation.x = 0;
        }
      }
    } else {
      this.cardGroup.rotation.x = THREE.MathUtils.lerp(
        this.cardGroup.rotation.x,
        0,
        1 - Math.exp(-16 * dt)
      );
    }

    // 2. Shake animation on invalid submission
    if (this.shakeActive) {
      this.shakeElapsed += dt;
      if (this.shakeElapsed >= this.shakeDuration) {
        this.shakeActive = false;
        this.cardGroup.position.x = 0;
      } else {
        const progress = this.shakeElapsed / this.shakeDuration;
        const decay = 1 - progress;
        this.cardGroup.position.x =
          Math.sin(progress * Math.PI * 6) * 0.015 * decay;
      }
    } else {
      this.cardGroup.position.x = 0;
    }

    // 3. Pop scale settle
    const targetScale = this.hovered && !this.isAnchor ? 1.04 : 1.0;
    this.popScale = THREE.MathUtils.lerp(
      this.popScale,
      targetScale,
      1 - Math.exp(-18 * dt)
    );
    this.cardGroup.scale.setScalar(this.popScale);

    // 4. Hover / active cursor z-lift
    const targetZ = this.hovered
      ? 0.022
      : this.displayedState.isActiveCursor
        ? 0.015
        : this.displayedState.isActiveRow
          ? 0.006
          : 0;
    this.zOffset = THREE.MathUtils.lerp(
      this.zOffset,
      targetZ,
      1 - Math.exp(-14 * dt)
    );
    this.cardGroup.position.z = this.zOffset;

    // 5. Cursor / Tier 1 Hint pulse ring
    if (this.displayedState.isActiveCursor || this.displayedState.isHintSlot) {
      this.cursorRingMesh.visible = true;
      const pulse = 0.58 + 0.38 * Math.sin(this.pulseClock * 5.2);
      this.cursorRingMaterial.opacity = pulse;
      this.cursorRingMaterial.color.setHex(
        this.displayedState.isHintSlot ? 0x38bdf8 : 0x93c5fd
      );
    } else {
      this.cursorRingMesh.visible = false;
    }
  }

  dispose(): void {
    this.slabMaterial.dispose();
    this.frontMaterial.dispose();
    this.cursorRingMaterial.dispose();
    this.texture.dispose();
  }
}
