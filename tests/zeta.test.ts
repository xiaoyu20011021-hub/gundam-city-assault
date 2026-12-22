import { expect, it, vi } from 'vitest';
import { Box3, Mesh, PerspectiveCamera, Vector3 } from 'three';
import { SELENE_COLLIDERS, seleneDefinition } from '../src/content/maps/selene';
import { getMechaDefinition } from '../src/content/mechas';
import { isPlayableMecha } from '../src/content/mechas/playable';
import { Actor } from '../src/gameplay/actor';
import { FirstPersonWeapon } from '../src/gameplay/first-person';
import { GameUI } from '../src/ui/ui';
import { stepPlayerMovement } from '../src/gameplay/movement';
import { exportZetaGLB } from '../src/content/mechas/zeta-export';

const zeta = getMechaDefinition('zeta');
const dt = 1 / 60;
const pose = { time: 0, speed: 0, aiming: false, attack: 0, boosting: false, airborne: false, hurt: 0 };
const size = (actor: Actor) => new Box3().setFromObject(actor.rig.root, true).getSize(new Vector3());

it('matches the reference proportions, with independent shield, wings, and a low draw budget', () => {
  const actor = new Actor('zeta', zeta, 'player');
  const { root, joints } = actor.rig;
  try {
    actor.updateVisual(0, false);
    const bounds = new Box3().setFromObject(root, true);
    expect(bounds.min.y).toBeCloseTo(0, 2);
    expect(bounds.max.y).toBeCloseTo(zeta.height, 1);
    const head = new Box3().setFromObject(joints.head, true).getSize(new Vector3());
    expect(head.y / size(actor).y).toBeCloseTo(.4, 1);
    expect(head.x).toBeGreaterThan(3.5);
    expect(joints.leftArm.getObjectByName('zeta-shield')).toBeDefined();
    expect(root.getObjectByName('zeta-wing-left')).toBeDefined();
    expect(root.getObjectByName('zeta-wing-right')).toBeDefined();
    let draws = 0, triangles = 0;
    root.traverseVisible(o => {
      if (!(o instanceof Mesh)) return;
      draws++;
      triangles += (o.geometry.index?.count ?? o.geometry.attributes.position.count) / 3;
    });
    expect(draws).toBeLessThanOrEqual(36);
    expect(triangles).toBeLessThan(15500);
  } finally { actor.dispose(); }
});

it('can launch from the south pad, change modes in the air and land in the original pose', () => {
  const actor = new Actor('zeta', zeta, 'player');
  const { playerSpawn, bounds } = seleneDefinition;
  actor.position.set(playerSpawn.x, 0, playerSpawn.z);
  const advance = (ticks: number, toggle = false) => {
    for (let i = 0; i < ticks; i++) {
      actor.tick(dt);
      stepPlayerMovement(actor, { x: 0, z: 0, yaw: 0, boost: false, jump: false, toggleFlight: i === 0 && toggle },
        dt, SELENE_COLLIDERS, bounds);
      actor.updateVisual(0, false);
    }
  };
  try {
    advance(1);
    const before = size(actor);
    advance(15, true);
    expect(actor.flightBlend).toBeGreaterThan(0);
    expect(actor.flightBlend).toBeLessThan(1);
    advance(45);
    expect(actor.flying).toBe(true);
    expect(actor.flightBlend).toBe(1);
    expect(actor.rig.joints.head.visible).toBe(false);
    expect(size(actor).x).toBeGreaterThan(1.5 * before.x);
    expect(size(actor).y).toBeLessThan(.65 * before.y);
    actor.setWeapon('melee'); advance(40);
    expect(actor.rig.joints.head.visible).toBe(true);
    expect(actor.rig.root.getObjectByName('melee-weapon')!.visible).toBe(true);
    expect(actor.flying).toBe(true);
    actor.setWeapon('ranged'); advance(40);
    expect(actor.flightBlend).toBe(1);
    advance(120, true);
    expect(actor.grounded).toBe(true);
    expect(actor.flightBlend).toBe(0);
    expect(size(actor).distanceTo(before)).toBeCloseTo(0, 3);
  } finally { actor.dispose(); }
});

it('holds aim at all wing angles and shares the same equipment with the cockpit view', () => {
  const actor = new Actor('zeta', zeta, 'player'), cockpit = new FirstPersonWeapon(zeta);
  try {
    for (const flightBlend of [0, .42, 1, .7, 0]) {
      actor.rig.animate({ ...pose, flightBlend, bank: .14, flightPitch: -.17, aimPitch: -.55 });
      const direction = actor.rig.muzzle.getWorldDirection(new Vector3());
      expect(direction.y).toBeCloseTo(Math.sin(.55), 4);
      expect(direction.z).toBeCloseTo(-Math.cos(.55), 4);
    }
    cockpit.update(actor, new PerspectiveCamera(), dt, 0, false);
    expect(cockpit.scene.getObjectByName('zeta-long-rifle')).toBeDefined();
    expect(actor.activeRangedState.fire()).toBe(true);
    actor.setWeapon('alternate-ranged');
    expect(actor.slot).toBe('ranged');
    actor.setWeapon('melee');
    cockpit.update(actor, new PerspectiveCamera(), dt, 0, false);
    expect(cockpit.scene.getObjectByName('melee-weapon')!.visible).toBe(true);
  } finally { cockpit.dispose(); actor.dispose(); }
});

it('offers Zeta in the pilot selector and exposes its hangar controls', () => {
  expect(isPlayableMecha('zeta')).toBe(true);
  const ui = Object.assign(Object.create(GameUI.prototype), {
    pilot: 'zeta', battleMode: 'duel', sortieMode: 'standard', aiMode: 'classic', map: seleneDefinition,
    root: { dataset: {} }, hud: { hidden: true }, overlay: { innerHTML: '' },
  });
  ui.show('menu'); expect(ui.overlay.innerHTML).toContain('value="zeta" selected');
  ui.show('gallery');
  expect(ui.overlay.innerHTML.match(/data-action="inspect-/g)).toHaveLength(7);
  for (const key of ['inspect-zeta', 'preview-flight', 'export-zeta']) expect(ui.overlay.innerHTML).toContain('data-action="' + key + '"');
});

it('exports a separate self-contained GLB for each loadout, with valid animated nodes', async () => {
  class Reader {
    result?: ArrayBuffer;
    onloadend?: () => void;
    async readAsArrayBuffer(blob: Blob) { this.result = await blob.arrayBuffer(); this.onloadend?.(); }
  }
  vi.stubGlobal('FileReader', Reader);
  try {
    for (const loadout of ['ranged', 'melee', 'unarmed'] as const) {
      const saber = loadout === 'melee';
      const glb = await exportZetaGLB(loadout);
      const header = new DataView(glb);
      expect(header.getUint32(0, true)).toBe(0x46546c67);
      expect(header.getUint32(8, true)).toBe(glb.byteLength);
      const json = JSON.parse(new TextDecoder().decode(new Uint8Array(glb, 20, header.getUint32(12, true))));
      expect(json.buffers[0].uri).toBeUndefined();
      const names = json.nodes.map((node: { name: string }) => node.name);
      expect(names.includes('ranged-weapon')).toBe(loadout === 'ranged');
      expect(names.includes('melee-weapon')).toBe(saber);
      expect(json.animations[0].name).toBe(saber ? 'Beam Saber' : 'Wave Rider');
      expect(json.animations[0].channels.length).toBeGreaterThanOrEqual(saber ? 2 : 20);
      for (const channel of json.animations[0].channels) expect(json.nodes[channel.target.node]).toBeDefined();
    }
  } finally { vi.unstubAllGlobals(); }
});
