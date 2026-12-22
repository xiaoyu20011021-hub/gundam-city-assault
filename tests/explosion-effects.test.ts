import { expect, it } from 'vitest';
import { InstancedMesh, Matrix4, Mesh, PerspectiveCamera, Vector3 } from 'three';
import { Actor } from '../src/gameplay/actor';
import { getMechaDefinition } from '../src/content/mechas';
import { FirstPersonWeapon } from '../src/gameplay/first-person';
import { Effects } from '../src/gameplay/effects';

it('expands and fades blast layers, bounds repeated explosions, and clears them on restart', () => {
  const effects = new Effects();
  const capacity = effects.root.children.length;
  effects.explosion(new Vector3(5, 2, 7), 7);
  const blast = effects.root.getObjectByName('rocket-explosion')!;
  const [core, fire, ring] = blast.children as Mesh[];
  expect(blast.visible).toBe(true); expect(blast.position.toArray()).toEqual([5, 2, 7]);
  const radius = ring.scale.x;
  effects.update(.3);
  expect(ring.scale.x).toBeGreaterThan(radius);
  expect((core.material as { opacity: number }).opacity).toBe(0);
  expect((fire.material as { opacity: number }).opacity).toBeGreaterThan(0);
  effects.update(.6); expect(blast.visible).toBe(false);
  for (let i = 0; i < 100; i++) effects.explosion(new Vector3(), 7);
  expect(effects.root.children).toHaveLength(capacity);
  effects.clear(); expect(effects.root.children.filter(node => node.name === 'rocket-explosion').every(node => !node.visible)).toBe(true);
  let released = 0;
  core.geometry.addEventListener('dispose', () => released++);
  ring.geometry.addEventListener('dispose', () => released++);
  effects.dispose(); expect(released).toBe(2);
});

it('stages kill effects in the existing pools, and cancels pending secondary bursts on restart', () => {
  const effects = new Effects(), point = new Vector3(1, 2, 3);
  const particles = effects.root.children[0] as InstancedMesh;
  const initial = effects.root.children.length;
  effects.defeat(point, false); effects.update(0.04);
  const blast = effects.root.getObjectByName('rocket-explosion')!;
  expect(blast.visible).toBe(false); expect(particles.count).toBe(12);
  effects.update(0.05); expect(blast.visible).toBe(true);
  const after = particles.count; expect(after).toBeGreaterThan(12);
  effects.update(0.05); expect(particles.count).toBe(after);
  effects.clear(); effects.defeat(point, true); effects.update(0.1);
  expect(particles.count).toBe(12);
  effects.clear(); effects.update(0.2); expect(particles.count).toBe(0);
  for (let i = 0; i < 100; i++) { effects.defeat(point, false); effects.groundDust(point, 1); }
  effects.update(0.12);
  expect(effects.root.children.length).toBe(initial);
  expect(particles.count).toBeLessThanOrEqual(particles.instanceMatrix.count);
  effects.update(3); expect(particles.count).toBe(0);
  effects.dispose();
});

it('ejects brass from the receiver, to the right of the reticle in both views', () => {
  const actor = new Actor('player', getMechaDefinition('gundam'), 'player');
  actor.position.set(12, 4, 9); actor.yaw = 1.2;
  actor.setWeapon('alternate-ranged'); actor.updateVisual(1, true);
  const camera = new PerspectiveCamera(50, 1.6, 0.15, 1500);
  camera.position.set(10, 9, 7); camera.rotation.set(0.3, 1.1, 0);
  const view = new FirstPersonWeapon(false); view.update(actor, camera, 0, 1, true);
  const effects = new Effects();
  const mesh = effects.root.children[0] as InstancedMesh;
  function particle(dt: number) {
    effects.update(dt);
    const matrix = new Matrix4(); mesh.getMatrixAt(0, matrix);
    return new Vector3().setFromMatrixPosition(matrix);
  }
  effects.ejectCasing(actor.rig.muzzle);
  const gun = actor.rig.muzzle.parent!;
  const port = gun.worldToLocal(particle(0));
  expect(port.x).toBeGreaterThan(0.2); expect(port.z).toBeGreaterThan(-0.8);
  expect(gun.worldToLocal(particle(0.06)).x).toBeGreaterThan(port.x);
  effects.clear(); effects.ejectCasing(view.muzzle, camera);
  const start = particle(0).project(camera);
  expect(start.x).toBeGreaterThan(0.25); expect(start.x).toBeLessThan(1);
  expect(particle(0.05).project(camera).x).toBeGreaterThan(start.x);
  effects.update(0.5); expect(mesh.count).toBe(0);
  effects.dispose(); view.dispose(); actor.dispose();
});

it('keeps dust and smoke translucent and shares one particle budget with sparks', () => {
  const effects = new Effects();
  const haze = effects.root.getObjectByName('smoke-and-dust') as InstancedMesh;
  const sparks = effects.root.children[0] as InstancedMesh;
  for (let i = 0; i < 10; i++) {
    effects.groundDust(new Vector3(), 1);
    effects.explosion(new Vector3(), 7);
  }
  effects.update(.02);
  expect(haze.count).toBeGreaterThan(0);
  expect((haze.material as { opacity: number }).opacity).toBeLessThan(0.25);
  expect(haze.count + sparks.count).toBeLessThanOrEqual(320);
  effects.clear(); expect(haze.count).toBe(0);
  effects.dispose();
});
