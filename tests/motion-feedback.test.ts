import { expect, it } from 'vitest';
import { PerspectiveCamera, Vector3 } from 'three';
import { getMechaDefinition } from '../src/content/mechas';
import { Actor } from '../src/gameplay/actor';
import { FirstPersonWeapon } from '../src/gameplay/first-person';
import { stepPlayerMovement } from '../src/gameplay/movement';

const player = (id: string) => new Actor('player', getMechaDefinition(id), 'player');
const dt = 1 / 60;
const bounds = { minX: -80, maxX: 80, minZ: -80, maxZ: 80 };

it('gives the rifle a stronger kick than the machine gun, without carrying between slots or shots', () => {
  const actor = player('gundam');
  const view = new FirstPersonWeapon(actor.definition), camera = new PerspectiveCamera();
  const hand = view.scene.getObjectByName('first-person-hand')!;
  function kick() {
    actor.updateVisual(0, true);
    view.update(actor, camera, 0, 0, true);
    const origin = actor.rig.muzzle.getWorldPosition(new Vector3());
    const rest = hand.getWorldPosition(new Vector3());
    actor.kickWeapon(); view.shot();
    actor.tick(dt); actor.updateVisual(0, true); view.update(actor, camera, dt, 0, true);
    const third = actor.rig.muzzle.getWorldPosition(new Vector3()).distanceTo(origin);
    const first = hand.getWorldPosition(new Vector3()).distanceTo(rest);
    actor.tick(0.26); actor.updateVisual(0, true);
    expect(actor.rig.muzzle.getWorldPosition(new Vector3()).distanceTo(origin)).toBeCloseTo(0);
    return { third, first };
  }
  const rifle = kick();
  actor.kickWeapon(); actor.setWeapon('alternate-ranged');
  expect(actor.recoil).toBe(0);
  const machine = kick();
  expect(machine.first).toBeGreaterThan(0); expect(machine.third).toBeGreaterThan(0);
  expect(rifle.first).toBeGreaterThan(machine.first); expect(rifle.third).toBeGreaterThan(machine.third);
  actor.dispose(); view.dispose();
});

it('briefly holds both melee views on contact while hit tests and recovery keep advancing', () => {
  const actor = player('gundam');
  const view = new FirstPersonWeapon(actor.definition), camera = new PerspectiveCamera();
  const hand = view.scene.getObjectByName('first-person-hand')!;
  actor.setWeapon('melee'); actor.swing.start(); actor.tick(actor.swing.windup + dt);
  expect(actor.swing.hit('enemy')).toBe(true); actor.meleeImpact();
  function pose() {
    actor.updateVisual(0, true); view.update(actor, camera, 0, 0, true);
    return [hand.getWorldPosition(new Vector3()), actor.rig.bladeTip.getWorldPosition(new Vector3())];
  }
  const contact = pose();
  actor.tick(0.05); actor.meleeImpact();
  expect(actor.swing.hit('enemy')).toBe(false);
  expect(actor.swing.elapsed).toBeCloseTo(actor.swing.windup + dt + 0.05);
  pose().forEach((p, i) => expect(p.distanceTo(contact[i])).toBeCloseTo(0));
  actor.tick(0.1); expect(actor.visualAttack).toBeCloseTo(actor.swing.progress);
  pose().forEach((p, i) => expect(p.distanceTo(contact[i])).toBeGreaterThan(0.01));
  actor.tick(actor.swing.duration); actor.swing.start(); actor.tick(actor.swing.windup + dt * 3);
  expect(actor.visualAttack).toBe(actor.swing.progress);
  actor.dispose(); view.dispose();
});

it.each(['gundam', 'gm', 'nu-gundam', 'dom'])('%s touches down once, keeping the boots planted and the hit body intact', id => {
  const actor = player(id);
  actor.updateVisual(0, false);
  const joints = actor.rig.joints;
  const foot = joints.leftLeg.getObjectByName('ankle') ?? joints.leftLeg;
  const rest = foot.getWorldPosition(new Vector3()), torso = joints.torso.position.y;
  const body = actor.hitBody();
  actor.position.y = 0.1; actor.velocity.y = -12; actor.grounded = false;
  actor.tick(dt);
  stepPlayerMovement(actor, { x: 0, z: 0, yaw: 0, boost: false, jump: false }, dt, [], bounds);
  expect(actor.motionFeedback()).toBe(1);
  actor.updateVisual(0, false);
  expect(actor.hitBody()).toEqual(body);
  expect(foot.getWorldPosition(new Vector3()).distanceTo(rest)).toBeLessThan(1e-6);
  if (id === 'dom') expect(joints.torso.position.y).toBe(torso);
  else {
    expect(joints.torso.position.y).toBeLessThan(torso - 0.2);
    expect(joints.leftLeg.getObjectByName('knee')!.rotation.x).toBeLessThan(-0.8);
  }
  actor.tick(dt); expect(actor.motionFeedback()).toBe(0);
  actor.tick(0.4); actor.updateVisual(0, false); expect(joints.torso.position.y).toBeCloseTo(torso);
  actor.dispose();
});

it('boost ignition surges once and hard braking emits a single dust cue', () => {
  const actor = player('gundam');
  const flame = actor.rig.root.getObjectByName('boost-flame')!;
  function step(boost: boolean) {
    actor.tick(dt);
    stepPlayerMovement(actor, { x: 0, z: +boost, yaw: 0, boost, jump: false }, dt, [], bounds);
    const dust = actor.motionFeedback(); actor.updateVisual(0, false);
    return dust;
  }
  expect(step(true)).toBe(0); const ignition = flame.scale.z;
  for (let i = 0; i < 30; i++) expect(step(true)).toBe(0);
  expect(ignition).toBeGreaterThan(flame.scale.z * 1.4);
  expect(step(false)).toBeGreaterThan(0); expect(flame.visible).toBe(false);
  for (let i = 0; i < 30; i++) expect(step(false)).toBe(0);
  actor.dispose();
});

it('counters the knee bend in the aiming arm even while moving, banking and taking damage', () => {
  const rig = getMechaDefinition('nu-gundam').createRig();
  const pose = { time: 4.2, speed: 0.9, aiming: true, attack: 0, boosting: false, airborne: false,
    hurt: 0.5, aimPitch: 0.6, flightPitch: 0.1, bank: 0.15 };
  rig.animate(pose);
  const before = rig.muzzle.getWorldPosition(new Vector3());
  for (const compression of [1, 0.9, 0.4, 0]) {
    rig.animate({ ...pose, compression });
    expect(rig.muzzle.getWorldPosition(new Vector3()).distanceTo(before)).toBeLessThan(1e-6);
  }
  rig.dispose();
});
