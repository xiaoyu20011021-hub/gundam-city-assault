import { AdditiveBlending, Color, DynamicDrawUsage, Group, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, type Object3D, type PerspectiveCamera, Quaternion, SphereGeometry, TorusGeometry, Vector3 } from 'three';

interface Particle { position: Vector3; velocity: Vector3; life: number; duration: number; size: number; color: Color; kind: 'spark' | 'smoke' | 'dust' | 'shard' | 'casing' }
export class Effects {
  readonly root = new Group();
  private readonly mesh: InstancedMesh;
  private readonly haze: InstancedMesh;
  private readonly hazeMaterial = new MeshBasicMaterial({ transparent: true, opacity: 0.19, depthWrite: false });
  private readonly geometry = new SphereGeometry(1, 6, 4);
  private readonly material = new MeshBasicMaterial({ transparent: true, opacity: 0.8, depthWrite: false });
  private readonly particles: Particle[] = Array.from({ length: 320 }, () => ({ position: new Vector3(), velocity: new Vector3(), life: 0, duration: 1, size: 1, color: new Color(), kind: 'spark' }));
  private matrix = new Matrix4();
  private scale = new Vector3();
  private rotation = new Quaternion();
  private readonly tint = new Color();
  private readonly spinAxis = new Vector3(1, 0.6, 0.3).normalize();
  private cursor = 0;
  private readonly blastGeometry = new SphereGeometry(1, 16, 12);
  private readonly ringGeometry = new TorusGeometry(1, 0.035, 6, 48);
  private readonly blasts = Array.from({ length: 12 }, () => {
    const root = new Group(); root.name = 'rocket-explosion'; root.visible = false;
    const material = (color: number) => new MeshBasicMaterial({ color, transparent: true, depthWrite: false, toneMapped: false, blending: AdditiveBlending });
    const core = new Mesh(this.blastGeometry, material(0xffefb0));
    const fire = new Mesh(this.blastGeometry, material(0xff6b20));
    const ring = new Mesh(this.ringGeometry, material(0xffc276));
    ring.rotation.x = Math.PI / 2;
    root.add(core, fire, ring);
    return { root, core, fire, ring, life: 0, radius: 7 };
  });
  private blastCursor = 0;
  constructor() {
    this.mesh = new InstancedMesh(this.geometry, this.material, this.particles.length);
    this.mesh.instanceMatrix.setUsage(DynamicDrawUsage); this.mesh.frustumCulled = false;
    // Thin smoke keeps the player visible when two incoming rockets hit together.
    this.haze = new InstancedMesh(this.geometry, this.hazeMaterial, this.particles.length);
    this.haze.name = 'smoke-and-dust';
    this.haze.instanceMatrix.setUsage(DynamicDrawUsage); this.haze.frustumCulled = false;
    this.root.add(this.mesh, this.haze, ...this.blasts.map(blast => blast.root)); this.update(0);
  }
  private startBlast(position: Vector3, radius: number, delay = 0): void {
    const blast = this.blasts[this.blastCursor++ % this.blasts.length];
    blast.root.position.copy(position); blast.radius = radius; blast.life = 0.8 + delay;
    blast.root.visible = delay === 0;
    if (blast.root.visible) this.updateBlast(blast);
  }
  explosion(position: Vector3, radius: number): void {
    this.startBlast(position, radius);
    this.burst(position, 0xffbb51, 38, 1.5);
    this.burst(position, 0x625860, 18, 0.65, true);
    this.burst(position, 0x9b8170, 10, 1, true);
  }
  /** The first arc of sparks precedes the main flash, flying plates and smoke. */
  defeat(position: Vector3, elite: boolean): void {
    this.burst(position, 0xbdfaff, 12, 1.25);
    this.startBlast(position, elite ? 5.5 : 4, elite ? 0.14 : 0.075);
  }
  private scatterDebris(position: Vector3): void {
    this.burst(position, 0xffb771, 22, 1.45);
    this.burst(position, 0x566470, 14, 0.48, true);
    for (let i = 0; i < 8; i++) {
      const p = this.particles[this.cursor++ % this.particles.length];
      const angle = i * Math.PI / 4 + Math.random() * 0.4;
      const speed = 4 + Math.random() * 4;
      p.position.copy(position);
      p.velocity.set(Math.cos(angle) * speed, 3 + Math.random() * 5, Math.sin(angle) * speed);
      p.kind = 'shard'; p.life = p.duration = 0.75 + Math.random() * 0.25;
      p.size = 0.22 + Math.random() * 0.17;
      p.color.setHex(i % 2 ? 0x6c7984 : 0x384454);
    }
  }
  ejectCasing(muzzle: Object3D, camera?: PerspectiveCamera): void {
    const gun = muzzle.parent;
    if (!gun) return;
    // Ejection port on the right side of the receiver. The view model's
    // local scene needs one extra transform to reach the shared world pool.
    const p = this.particles[this.cursor++ % this.particles.length];
    gun.localToWorld(p.position.set(0.25, 0.19, -0.38));
    gun.localToWorld(p.velocity.set(4.25, 3.4, -1.15)).sub(p.position);
    if (camera) {
      camera.updateMatrixWorld(true);
      p.position.applyMatrix4(camera.matrixWorld);
      p.velocity.applyQuaternion(camera.quaternion);
    }
    p.kind = 'casing'; p.life = p.duration = camera ? 0.32 : 0.7;
    p.size = camera ? 0.036 : 0.08; p.color.setHex(0xffc05e);
  }
  groundDust(position: Vector3, strength: number): void {
    if (strength <= 0) return;
    const count = Math.round(5 + 9 * Math.min(1, strength));
    for (let i = 0; i < count; i++) {
      const p = this.particles[this.cursor++ % this.particles.length];
      const angle = (i + Math.random() * 0.6) * 2 * Math.PI / count;
      const x = Math.cos(angle), z = Math.sin(angle), speed = 2 + 4 * strength;
      p.position.set(position.x + x * 0.8, position.y + 0.09, position.z + z * 0.8);
      p.velocity.set(x * speed, 0.4 + Math.random() * 0.75, z * speed);
      p.kind = 'dust'; p.life = p.duration = 0.35 + Math.random() * 0.32;
      p.size = 0.32 + Math.random() * 0.33; p.color.setHex(0xa7acb5);
    }
  }
  private updateBlast(blast: typeof this.blasts[number]): void {
    const age = 0.8 - blast.life, t = age / 0.8;
    blast.root.visible = blast.life > 0;
    blast.core.scale.setScalar(blast.radius * (0.12 + Math.min(age / 0.12, 1) * 0.3));
    blast.core.material.opacity = Math.max(0, 1 - age / 0.24);
    blast.fire.scale.setScalar(blast.radius * (0.18 + (1 - Math.exp(-age * 9)) * 0.48));
    blast.fire.material.opacity = Math.max(0, 0.75 * (1 - age / 0.6));
    blast.fire.position.y = age * 1.1;
    blast.ring.scale.setScalar(blast.radius * (0.1 + t * 1.35));
    blast.ring.material.opacity = Math.max(0, 0.85 * (1 - t));
    blast.ring.position.y = 0.06;
  }
  burst(position: Vector3, color: number, count = 12, intensity = 1, smoke = false): void {
    for (let i = 0; i < count; i++) {
      const p = this.particles[this.cursor++ % this.particles.length];
      p.position.copy(position);
      p.velocity.set((Math.random() - 0.5) * 13 * intensity, Math.random() * 11 * intensity, (Math.random() - 0.5) * 13 * intensity);
      p.life = p.duration = (smoke ? 1.6 : 0.35) + Math.random() * (smoke ? 1 : 0.4);
      p.size = (smoke ? 0.6 : 0.08) + Math.random() * (smoke ? 0.8 : 0.25); p.color.setHex(color); p.kind = smoke ? 'smoke' : 'spark';
    }
  }
  trail(position: Vector3, color: number): void {
    const p = this.particles[this.cursor++ % this.particles.length];
    p.position.copy(position); p.velocity.set(0, 0, 0); p.life = p.duration = 0.19;
    p.size = 0.12; p.color.setHex(color); p.kind = 'spark';
  }
  update(dt: number): void {
    for (const blast of this.blasts) {
      if (blast.life <= 0) continue;
      const previousLife = blast.life;
      blast.life = Math.max(0, blast.life - dt);
      if (blast.life > 0.8) continue;
      if (previousLife > 0.8 && blast.life > 0) this.scatterDebris(blast.root.position);
      this.updateBlast(blast);
    }
    let index = 0, hazeCount = 0;
    for (const p of this.particles) {
      p.life = Math.max(0, p.life - dt);
      if (p.life <= 0) continue;
      p.position.addScaledVector(p.velocity, dt);
      const smoke = p.kind === 'smoke';
      if (!smoke && p.kind !== 'dust') p.velocity.y -= 18 * dt;
      else p.velocity.multiplyScalar(Math.exp(-dt * 1.5));
      const ratio = p.life / p.duration;
      this.rotation.identity();
      if (p.kind === 'casing') {
        this.rotation.setFromAxisAngle(this.spinAxis, ratio * 16);
        this.scale.set(1.85, 0.7, 0.7).multiplyScalar(p.size * Math.min(1, ratio * 4));
      } else if (p.kind === 'shard') {
        this.rotation.setFromAxisAngle(this.spinAxis, p.size * 50 + ratio * 12);
        this.scale.set(1.6, 0.4, 0.9).multiplyScalar(p.size * Math.min(1, ratio * 4));
      } else if (p.kind === 'dust') {
        this.scale.set(1, 0.45, 1).multiplyScalar(p.size * Math.sqrt(ratio));
      } else this.scale.setScalar(p.size * (smoke ? 1 + (1 - ratio) * 2 : ratio));
      this.matrix.compose(p.position, this.rotation, this.scale);
      const haze = smoke || p.kind === 'dust';
      const mesh = haze ? this.haze : this.mesh;
      const slot = haze ? hazeCount++ : index++;
      mesh.setMatrixAt(slot, this.matrix);
      mesh.setColorAt(slot, this.tint.copy(p.color).multiplyScalar(smoke ? ratio : p.kind === 'spark' ? 1.5 : 1));
    }
    this.upload(this.mesh, index);
    this.upload(this.haze, hazeCount);
  }
  private upload(mesh: InstancedMesh, count: number): void {
    mesh.count = count;
    if (!count) return;
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }
  clear(): void {
    for (const p of this.particles) p.life = 0;
    for (const blast of this.blasts) { blast.life = 0; blast.root.visible = false; }
    this.mesh.count = this.haze.count = 0;
  }
  dispose(): void {
    this.clear(); this.blastGeometry.dispose(); this.ringGeometry.dispose();
    for (const blast of this.blasts) for (const mesh of [blast.core, blast.fire, blast.ring]) mesh.material.dispose();
    this.haze.dispose(); this.hazeMaterial.dispose();
    this.geometry.dispose(); this.material.dispose(); this.mesh.dispose(); this.root.removeFromParent();
  }
}
