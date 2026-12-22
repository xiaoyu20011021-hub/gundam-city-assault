import { expect, it } from 'vitest';
import { BoxGeometry, Group, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, PerspectiveCamera, Vector3 } from 'three';
import { SELENE_COLLIDERS as walls, seleneDefinition as map } from '../src/content/maps/selene';
import { staticVisibility } from '../src/content/maps/selene/visibility';
import { MECHA_DEFINITIONS } from '../src/content/mechas';
import { QualityControl } from '../src/core/quality';
import { rigOccluded } from '../src/gameplay/occlusion';
import { Actor } from '../src/gameplay/actor';
import { stepEnemy } from '../src/gameplay/ai';
import { firstSegmentHit } from '../src/gameplay/combat';
import { findPath, flightClearance, pointBlocked } from '../src/gameplay/navigation';
import { moveBody } from '../src/gameplay/spatial';

it('opens the south pad to lateral boosts and faces both types of first contact', () => {
  const { bounds, enemySpawns, playerSpawn } = map;
  const distance = (p: typeof playerSpawn) => Math.hypot(p.x - playerSpawn.x, p.z - playerSpawn.z);
  const closest = [...enemySpawns].sort((a, b) => distance(a) - distance(b))[0];
  for (const enemy of [enemySpawns[0], closest]) {
    expect(enemy.z).toBeLessThan(playerSpawn.z);
    expect(enemy.x).toBe(playerSpawn.x);
    expect(distance(enemy)).toBeGreaterThan(40);
    expect(distance(enemy)).toBeLessThan(105);
    expect(firstSegmentHit({ ...playerSpawn, y: 3.6 }, { ...enemy, y: 3.6 }, walls, [])).toBeNull();
  }
  for (const x of [-21, 21]) {
    const moved = moveBody({ ...playerSpawn, y: 0 }, { x, y: 0, z: 0 }, 1.65, 6.7, walls, bounds);
    expect(moved.position.x).toBeCloseTo(x);
    expect(moved.blocked.x).toBe(false);
  }
});

it('reopens the east apron where the final Dom previously failed to find a path', () => {
  const start = { x: 66.4, z: 0 }, corner = { x: 52.77, z: -17.52 };
  const route = findPath(start, corner, walls, map.bounds, MECHA_DEFINITIONS.dom.radius);
  expect(route.at(-1)).toEqual(corner);
  expect(firstSegmentHit({ ...start, y: 3.6 }, { ...corner, y: 3.6 }, walls, [])).toBeNull();
});

it('lets the Dom reach a firing position when only the pilot fits in the last corner', () => {
  const dom = new Actor('dom', MECHA_DEFINITIONS.dom, 'enemy');
  const pilot = new Actor('pilot', MECHA_DEFINITIONS.gundam, 'player');
  try {
    dom.position.set(69, 0, 0);
    pilot.position.set(79.25, 0, -18.25);
    expect(pointBlocked(pilot.position, walls, pilot.definition.radius)).toBe(false);
    expect(pointBlocked(pilot.position, walls, dom.definition.radius)).toBe(true);
    const path = findPath(dom.position, pilot.position, walls, map.bounds, dom.definition.radius);
    expect(path.length).toBeGreaterThan(0);
    for (const p of path) expect(pointBlocked(p, walls, dom.definition.radius)).toBe(false);
    expect(firstSegmentHit({ ...path.at(-1)!, y: 3.6 }, { ...pilot.position, y: 3.6 }, walls, [])).toBeNull();
    let fired = false;
    for (let i = 0; i < 300 && !fired; i++) {
      fired = stepEnemy(dom, pilot, 1 / 60, i / 60, walls, map.bounds).fire;
      expect(pointBlocked(dom.position, walls, dom.definition.radius)).toBe(false);
    }
    expect(fired).toBe(true);
  } finally { dom.dispose(); pilot.dispose(); }
});

it('checks raised structures and neighbouring cells when looking ahead in flight', () => {
  const bridge = { minX: 16, maxX: 18, minZ: -5, maxZ: 0, minY: 20, height: 30 };
  expect(flightClearance({ x: 15, z: 2 }, 0, -1, 1.2, [bridge])).toBe(32);
  expect(flightClearance({ x: 11, z: 2 }, 0, -1, 1.2, [bridge])).toBe(0);
});

it('starts dense scenes without shadows and retains manual modes when switching maps', () => {
  const adaptive = new QualityControl('auto', true);
  expect(adaptive.preset).toEqual({ shadows: 0, pixelLimit: 1 });
  for (let i = 0; i < 100; i++) adaptive.sample(1 / 20);
  expect(adaptive.preset.pixelLimit).toBeLessThan(.8);
  expect(new QualityControl('low', true).preset.shadows).toBe(0);
  expect(new QualityControl('medium', true).preset.shadows).toBe(1024);
  expect(new QualityControl('medium').preset.shadows).toBe(2048);
});

it('restores the right instances after turning around, travelling, and changing detail', () => {
  const mesh = new InstancedMesh(new BoxGeometry(), new MeshBasicMaterial(), 4);
  const root = new Group(); root.add(mesh);
  const camera = new PerspectiveCamera(58, 16 / 9, .15, 8000);
  const depths = [-12, 10, -23, -119];
  depths.forEach((z, i) => mesh.setMatrixAt(i, new Matrix4().makeTranslation(0, 0, z)));
  root.updateMatrixWorld(true);
  const select = staticVisibility([root]);
  const selected = (economy = true) => {
    select(camera, economy);
    return Array.from({ length: mesh.count }, (_, i) => mesh.instanceMatrix.array[i * 16 + 14]);
  };
  try {
    expect(selected()).toEqual([-12, -23]);
    const version = mesh.instanceMatrix.version;
    expect(selected()).toEqual([-12, -23]);
    expect(mesh.instanceMatrix.version).toBe(version);
    camera.lookAt(0, 0, 1);
    expect(selected()).toEqual([10]);
    camera.lookAt(0, 0, -1);
    expect(selected()).toEqual([-12, -23]);
    expect(selected(false)).toContain(-119);
    camera.position.z = -100;
    expect(selected()).toEqual([-119]);
    camera.position.z = -150;
    expect(selected()).toEqual([]);
    expect(mesh.visible).toBe(false);
    camera.position.z = 0;
    expect(selected()).toEqual([-12, -23]);
    expect(mesh.visible).toBe(true);
  } finally { mesh.geometry.dispose(); mesh.material.dispose(); mesh.dispose(); }
});

it('routes to the street beside a rooftop target without entering the tower', () => {
  const building = { minX: -6, maxX: 6, minZ: -6, maxZ: 6, height: 20 };
  const from = { x: 0, z: 40 }, goal = { x: 0, z: 0 };
  const path = findPath(from, { ...goal, y: 28 }, [building], map.bounds, 1.1);
  expect(path.length).toBeGreaterThan(0);
  for (const p of path) expect(pointBlocked(p, [building], 1.1)).toBe(false);
  const end = path.at(-1)!;
  expect(Math.hypot(end.x, end.z)).toBeLessThanOrEqual(10);
  expect(findPath(from, goal, [building], map.bounds, 1.1)).toEqual([]);
  expect(findPath(goal, from, [building], map.bounds, 1.1)).toEqual([]);
});

it('saves the last resolution cut for sustained severe slowdown, then recovers', () => {
  const control = new QualityControl('auto', true);
  for (let i = 0; i < 35 * 8; i++) control.sample(1 / 35);
  expect(control.preset.pixelLimit).toBe(.65);
  for (let i = 0; i < 20 * 3; i++) control.sample(1 / 20);
  expect(control.preset.pixelLimit).toBe(.5);
  for (let i = 0; i < 60 * 10; i++) control.sample(1 / 60);
  expect(control.preset.pixelLimit).toBe(.65);
});

it('keeps partial silhouettes and visible targets, even with cover on both sides', () => {
  const eye = { x: 0, y: 5, z: 70 }, target = { x: 0, y: 0, z: 0 };
  const tower = { minX: -12, maxX: 12, minZ: 35, maxZ: 40, height: 40 };
  expect(rigOccluded(eye, target, 6, [tower])).toBe(true);
  expect(rigOccluded(eye, target, 6, [{ ...tower, height: 6 }])).toBe(false);
  expect(rigOccluded(eye, target, 6, [{ ...tower, minX: 1 }, { ...tower, maxX: .1 }])).toBe(false);
  expect(rigOccluded(eye, { ...target, x: 40 }, 6, [tower])).toBe(false);
  expect(rigOccluded(eye, target, 6, walls)).toBe(false);
  const spawnView = { x: 2.75, y: 5.55, z: 74.42 };
  expect(rigOccluded(spawnView, { ...target, x: 69 }, 6, walls)).toBe(true);
});

it('reduces battle tessellation while keeping the original weapon mounts', () => {
  for (const id of ['zaku', 'char-zaku', 'dom'] as const) {
    const full = MECHA_DEFINITIONS[id].createRig();
    const compact = MECHA_DEFINITIONS[id].createRig(true);
    const vertices = (root: Group) => {
      let count = 0;
      root.traverse(child => {
        if (child instanceof Mesh) count += child.geometry.index?.count ?? child.geometry.attributes.position.count;
      });
      return count;
    };
    try {
      expect(vertices(compact.root)).toBeLessThan(vertices(full.root) * .75);
      for (const mount of ['muzzle', 'bladeTip'] as const) {
        expect(compact[mount].getWorldPosition(new Vector3())).toEqual(full[mount].getWorldPosition(new Vector3()));
      }
    } finally { compact.dispose(); full.dispose(); }
  }
});
