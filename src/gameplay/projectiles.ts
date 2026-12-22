import { AdditiveBlending, Color, DynamicDrawUsage, Group, InstancedMesh, Matrix4, MeshBasicMaterial, Quaternion, SphereGeometry, Vector3 } from 'three';
import type { WeaponDefinition } from '../content/weapons';
import type { RectCollider } from '../content/maps/types';
import type { Actor } from './actor';
import { blastHits, firstSegmentHit, type HitBody, type Point3 } from './combat';
import type { DamageableTarget } from './damageable';
import { guideRocket, type RocketGuidance } from './rocket-guidance';

export interface ProjectileSnapshot { id: number; position: Point3; velocity: Point3; life: number; ownerId: string; team: string; damage: number; sourceUnitId?: string }
interface Projectile extends Omit<ProjectileSnapshot, 'position' | 'velocity'> { active: boolean; position: Vector3; velocity: Vector3; color: Color; beam: boolean; blastRadius: number; trailTime: number; guidance?: RocketGuidance }
export class ProjectileSystem {
  readonly root = new Group();
  private readonly geometry = new SphereGeometry(1, 6, 4);
  private readonly material = new MeshBasicMaterial({ toneMapped: false });
  private mesh: InstancedMesh;
  private readonly halo: InstancedMesh;
  private readonly glow = new MeshBasicMaterial({ transparent: true, opacity: 0.28, blending: AdditiveBlending, depthWrite: false, toneMapped: false });
  private readonly tail = new Vector3();
  private pool: Projectile[] = Array.from({ length: 160 }, () => ({ id: 0, active: false, position: new Vector3(), velocity: new Vector3(), life: 0, ownerId: '', team: '', damage: 0, color: new Color(), beam: false, blastRadius: 0, trailTime: 0 }));
  private nextShotId = 1;
  private matrix = new Matrix4();
  private quaternion = new Quaternion();
  private scale = new Vector3();
  private direction = new Vector3();
  private forward = new Vector3(0, 0, -1);
  constructor() {
    this.mesh = new InstancedMesh(this.geometry, this.material, this.pool.length);
    this.mesh.frustumCulled = false; this.mesh.instanceMatrix.setUsage(DynamicDrawUsage); this.mesh.count = 0;
    this.halo = new InstancedMesh(this.geometry, this.glow, this.pool.length);
    this.halo.name = 'beam-glow';
    this.halo.frustumCulled = false;
    this.halo.instanceMatrix.setUsage(DynamicDrawUsage);
    this.halo.count = 0;
    this.root.add(this.mesh, this.halo);
  }
  fire(owner: Pick<Actor, 'id' | 'team'>, origin: Vector3, direction: Vector3, weapon: WeaponDefinition, sourceUnitId?: string): boolean {
    const p = this.pool.find(p => !p.active);
    if (!p) return false;
    p.id = this.nextShotId++; p.active = true; p.position.copy(origin); p.velocity.copy(direction).normalize().multiplyScalar(weapon.speed);
    p.life = weapon.range / weapon.speed; p.ownerId = owner.id; p.team = owner.team; p.damage = weapon.damage;
    p.sourceUnitId = sourceUnitId;
    p.blastRadius = weapon.blastRadius ?? 0; p.trailTime = 0;
    p.guidance = weapon.homing ? { config: weapon.homing, remaining: weapon.homing.duration, acquired: false } : undefined;
    p.color.setHex(weapon.color); p.beam = weapon.visual === 'beam' || weapon.id === 'beam-rifle' || weapon.id === 'beam-spray-gun';
    return true;
  }
  update(dt: number, actors: Actor[], walls: RectCollider[], onHit: (position: Vector3, damage: number, target?: Actor, blastRadius?: number, from?: Point3) => void,
    additionalTargets: readonly DamageableTarget[] = [], onRemoteHit?: (position: Vector3, damage: number, target: DamageableTarget) => void,
    onTrail?: (position: Vector3) => void): void {
    const bodyTeams = new Map<string, Actor>();
    for (const actor of actors) if (!actor.dead) bodyTeams.set(actor.id, actor);
    const end = new Vector3();
    // All shots on one team share hostile collision shapes for this simulation
    // step. Invalidate on impact because a kill can remove a pilot or their units.
    const byTeam = new Map<string, HitBody[]>();
    let index = 0, beams = 0;
    for (const p of this.pool) {
      if (!p.active) continue;
      const travelTime = Math.min(dt, p.life);
      let bodies = byTeam.get(p.team);
      if (!bodies) {
        bodies = [];
        for (const actor of bodyTeams.values()) if (!actor.dead && actor.team !== p.team) bodies.push(actor.hitBody());
        for (const unit of additionalTargets) if (unit.team !== p.team && unit.isAlive()) bodies.push(unit.hitBody());
        byTeam.set(p.team, bodies);
      }
      if (p.guidance) guideRocket(p.position, p.velocity, p.guidance, travelTime, bodies, walls);
      end.copy(p.position).addScaledVector(p.velocity, travelTime);
      let hit = firstSegmentHit(p.position, end, walls, bodies);
      if (p.blastRadius && end.y <= 0 && p.velocity.y < 0) {
        const t = Math.max(0, p.position.y / (p.position.y - end.y));
        if (!hit || t < hit.t) hit = { type: 'wall', t, point: p.position.clone().lerp(end, t) };
      }
      p.life -= dt;
      if (hit) {
        byTeam.clear();
        p.active = false;
        const position = new Vector3(hit.point.x, hit.point.y, hit.point.z);
        if (p.blastRadius) {
          position.addScaledVector(this.direction.copy(p.velocity).normalize(), -0.06);
          onHit(position, 0, undefined, p.blastRadius);
          for (const splash of blastHits(position, p.blastRadius, p.damage, bodies, walls, hit.id)) {
            const remote = additionalTargets.find(target => target.id === splash.id);
            if (remote) onRemoteHit?.(position, splash.damage, remote);
            else {
              const target = bodyTeams.get(splash.id)!;
              onHit(target.position.clone().add(new Vector3(0, 2.5, 0)), splash.damage, target, undefined, position);
            }
          }
          continue;
        }
        const remote = additionalTargets.find(t => t.id === hit.id);
        if (remote) onRemoteHit?.(position, p.damage, remote);
        else onHit(position, p.damage, hit.id ? bodyTeams.get(hit.id) : undefined, undefined, p.position);
        continue;
      }
      if (p.life <= 0) { p.active = false; continue; }
      p.position.copy(end);
      if (p.blastRadius) {
        p.trailTime -= dt;
        if (p.trailTime <= 0) { onTrail?.(p.position.clone()); p.trailTime = 0.065; }
      }
      this.quaternion.setFromUnitVectors(this.forward, this.direction.copy(p.velocity).normalize());
      const radius = p.blastRadius ? 0.28 : p.beam ? 0.12 : 0.085;
      this.scale.set(radius, radius, p.blastRadius ? 1.05 : p.beam ? 2.4 : 0.75);
      this.matrix.compose(p.position, this.quaternion, this.scale);
      this.mesh.setMatrixAt(index, this.matrix); this.mesh.setColorAt(index, p.color); index++;
      if (p.beam) {
        // Stretch the glow back along the real flight path, never past the leading tip.
        this.tail.copy(p.position).addScaledVector(this.direction, -1.5);
        this.scale.set(0.24, 0.24, 3.9);
        this.matrix.compose(this.tail, this.quaternion, this.scale);
        this.halo.setMatrixAt(beams, this.matrix); this.halo.setColorAt(beams, p.color); beams++;
      }
    }
    this.halo.count = beams;
    if (beams) {
      this.halo.instanceMatrix.needsUpdate = true;
      if (this.halo.instanceColor) this.halo.instanceColor.needsUpdate = true;
    }
    this.mesh.count = index;
    if (!index) return;
    this.mesh.instanceMatrix.needsUpdate = true;
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
  }
  clear(): void { for (const p of this.pool) p.active = false; this.mesh.count = this.halo.count = 0; }
  trackingPositions(targetId: string): Point3[] {
    const positions: Point3[] = [];
    for (const p of this.pool) {
      if (p.active && p.guidance?.targetId === targetId && p.guidance.remaining > 0) {
        positions.push({ x: p.position.x, y: p.position.y, z: p.position.z });
      }
    }
    return positions;
  }
  snapshot(): ProjectileSnapshot[] {
    return this.pool.filter(p => p.active).map(p => ({ id: p.id, ownerId: p.ownerId, sourceUnitId: p.sourceUnitId, team: p.team, damage: p.damage, life: p.life,
      position: { x: p.position.x, y: p.position.y, z: p.position.z }, velocity: { x: p.velocity.x, y: p.velocity.y, z: p.velocity.z } }));
  }
  get activeCount(): number { return this.pool.filter(p => p.active).length; }
  dispose(): void { this.glow.dispose(); this.halo.dispose(); this.geometry.dispose(); this.material.dispose(); this.mesh.dispose(); this.root.removeFromParent(); }
}
