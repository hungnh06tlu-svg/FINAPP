import * as THREE from 'three';

const POOL_SIZE = 96;

interface ParticleSlot {
  active: boolean;
  age: number;
  lifetime: number;
  position: THREE.Vector3;
  velocity: THREE.Vector3;
  rotation: THREE.Euler;
  spin: THREE.Vector3;
  baseScale: number;
  color: THREE.Color;
}

export class ParticleBurst3D extends THREE.Group {
  private mesh: THREE.InstancedMesh;
  private geometry: THREE.OctahedronGeometry;
  private material: THREE.MeshBasicMaterial;
  private slots: ParticleSlot[] = [];
  private cursor = 0;

  // Scratch objects reused per frame (zero GC in update)
  private dummyMatrix = new THREE.Matrix4();
  private dummyQuat = new THREE.Quaternion();
  private dummyScale = new THREE.Vector3();

  constructor() {
    super();
    this.name = 'ParticleBurst3D';
    this.geometry = new THREE.OctahedronGeometry(0.014, 0);
    this.material = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.92,
      depthWrite: false,
    });
    this.mesh = new THREE.InstancedMesh(this.geometry, this.material, POOL_SIZE);
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.frustumCulled = false;

    const zeroMatrix = new THREE.Matrix4().makeScale(0, 0, 0);
    const defaultColor = new THREE.Color(0xffffff);
    for (let i = 0; i < POOL_SIZE; i++) {
      this.mesh.setMatrixAt(i, zeroMatrix);
      this.mesh.setColorAt(i, defaultColor);
      this.slots.push({
        active: false,
        age: 0,
        lifetime: 1,
        position: new THREE.Vector3(),
        velocity: new THREE.Vector3(),
        rotation: new THREE.Euler(),
        spin: new THREE.Vector3(),
        baseScale: 1,
        color: new THREE.Color(0xffffff),
      });
    }
    this.mesh.instanceMatrix.needsUpdate = true;
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
    this.add(this.mesh);
  }

  emitBurst(
    origin: THREE.Vector3,
    count: number,
    palette: readonly number[],
    speedScale = 1
  ): void {
    let colorDirty = false;
    for (let i = 0; i < count; i++) {
      const slot = this.slots[this.cursor];
      this.cursor = (this.cursor + 1) % POOL_SIZE;

      slot.active = true;
      slot.age = 0;
      slot.lifetime = 0.65 + Math.random() * 0.55;
      slot.position.copy(origin);
      slot.position.x += (Math.random() - 0.5) * 0.16;
      slot.position.y += (Math.random() - 0.5) * 0.06;
      slot.position.z += 0.02 + Math.random() * 0.03;

      const angle = Math.random() * Math.PI * 2;
      const radial = (0.35 + Math.random() * 0.7) * speedScale;
      slot.velocity.set(
        Math.cos(angle) * radial,
        (0.45 + Math.random() * 0.85) * speedScale,
        (0.2 + Math.random() * 0.45) * speedScale
      );
      slot.rotation.set(
        Math.random() * Math.PI,
        Math.random() * Math.PI,
        Math.random() * Math.PI
      );
      slot.spin.set(
        (Math.random() - 0.5) * 9,
        (Math.random() - 0.5) * 9,
        (Math.random() - 0.5) * 9
      );
      slot.baseScale = 0.7 + Math.random() * 0.85;
      const hex = palette[i % palette.length];
      slot.color.setHex(hex);
      this.mesh.setColorAt(
        (this.cursor + POOL_SIZE - 1) % POOL_SIZE,
        slot.color
      );
      colorDirty = true;
    }
    if (colorDirty && this.mesh.instanceColor) {
      this.mesh.instanceColor.needsUpdate = true;
    }
  }

  update(dt: number): void {
    let anyDirty = false;
    for (let i = 0; i < POOL_SIZE; i++) {
      const slot = this.slots[i];
      if (!slot.active) continue;

      slot.age += dt;
      if (slot.age >= slot.lifetime) {
        slot.active = false;
        this.dummyScale.setScalar(0);
        this.dummyMatrix.compose(slot.position, this.dummyQuat, this.dummyScale);
        this.mesh.setMatrixAt(i, this.dummyMatrix);
        anyDirty = true;
        continue;
      }

      const t = slot.age / slot.lifetime;
      slot.velocity.y -= 1.65 * dt;
      slot.position.addScaledVector(slot.velocity, dt);
      slot.rotation.x += slot.spin.x * dt;
      slot.rotation.y += slot.spin.y * dt;
      slot.rotation.z += slot.spin.z * dt;

      const s = slot.baseScale * Math.sin(Math.PI * (1 - t * 0.85));
      this.dummyQuat.setFromEuler(slot.rotation);
      this.dummyScale.setScalar(Math.max(0.001, s));
      this.dummyMatrix.compose(slot.position, this.dummyQuat, this.dummyScale);
      this.mesh.setMatrixAt(i, this.dummyMatrix);
      anyDirty = true;
    }

    if (anyDirty) {
      this.mesh.instanceMatrix.needsUpdate = true;
    }
  }

  dispose(): void {
    this.geometry.dispose();
    this.material.dispose();
  }
}
