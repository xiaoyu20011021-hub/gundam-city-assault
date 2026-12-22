import { afterEach, expect, it, vi } from 'vitest';
import { Vector3 } from 'three';
import { ThreatDisplay, bearing } from '../src/ui/threats';
import { ProjectileSystem } from '../src/gameplay/projectiles';
import { Actor } from '../src/gameplay/actor';
import { getMechaDefinition } from '../src/content/mechas';
import { WEAPON_DEFINITIONS } from '../src/content/weapons';

afterEach(() => vi.unstubAllGlobals());

const origin = new Vector3();
it('points toward the source instead of the escape route when the pilot turns', () => {
  const right = new Vector3(10, 0, 0);
  expect(bearing(origin, 0, right)).toBeCloseTo(Math.PI / 2);
  expect(bearing(origin, -Math.PI / 2, right)).toBeCloseTo(0);
  expect(Math.cos(bearing(origin, Math.PI / 2, right))).toBeCloseTo(-1);
});

it('alerts once for concurrent launchers, shows only offscreen charges or real locks and clears after restart', () => {
  const fakeNode = () => ({ hidden: false, style: { setProperty() {} }, classList: { toggle: vi.fn() }, setAttribute() {} });
  const nodes: ReturnType<typeof fakeNode>[] = [];
  vi.stubGlobal('document', { createElement: fakeNode });
  const display = new ThreatDisplay({ append: (n: ReturnType<typeof fakeNode>) => nodes.push(n) } as unknown as HTMLElement);
  const left = { position: new Vector3(-12, 0, 0), charge: 0.2, tracking: false };
  const front = { position: new Vector3(0, 0, -10), charge: 0.7, tracking: false, visible: true };
  expect(display.update(origin, 0, [front])).toBe(true);
  expect(nodes[0].hidden).toBe(true);
  expect(display.update(origin, 0, [left, front])).toBe(false);
  expect(nodes[0].hidden).toBe(false);
  expect(nodes[1].hidden).toBe(true);
  const rocket = { ...front, tracking: true, visible: false };
  expect(display.update(origin, 0, [rocket, left])).toBe(false);
  expect(nodes[0].classList.toggle).toHaveBeenLastCalledWith('tracking', true);
  expect(nodes[1].hidden).toBe(false);
  expect(display.update(origin, 0, [])).toBe(false);
  expect(nodes.every(n => n.hidden)).toBe(true);
  expect(display.update(origin, 0, [left])).toBe(true);
  display.damage(left.position, origin);
  display.animate(0.1, 0);
  expect(nodes[2].hidden).toBe(false);
  display.animate(0.5, 0);
  expect(nodes[2].hidden).toBe(true);
  display.clear();
  expect(nodes.every(n => n.hidden)).toBe(true);
  expect(display.update(origin, 0, [left])).toBe(true);
});

it('clears tracking immediately after cover, guidance timeout, contact or reset', () => {
  const player = new Actor('player', getMechaDefinition('gundam'), 'player');
  const shots = new ProjectileSystem();
  const launch = (distance: number) => {
    shots.fire({ id: 'enemy', team: 'enemy' }, new Vector3(0, 3, -distance), new Vector3(0, 0, 1), WEAPON_DEFINITIONS['giant-bazooka']);
    shots.update(1 / 60, [player], [], () => {});
    expect(shots.trackingPositions(player.id)).toHaveLength(1);
    expect(shots.trackingPositions('funnel')).toHaveLength(0);
  };
  launch(50);
  shots.update(1 / 60, [player], [{ minX: -5, maxX: 5, minZ: -10, maxZ: -9, height: 15 }], () => {});
  expect(shots.trackingPositions(player.id)).toHaveLength(0);
  expect(shots.activeCount).toBe(1);
  shots.clear(); launch(90);
  shots.update(1.5, [player], [], () => {});
  expect(shots.activeCount).toBe(1);
  expect(shots.trackingPositions(player.id)).toHaveLength(0);
  shots.clear(); launch(10);
  shots.update(.4, [player], [], () => {});
  expect(shots.trackingPositions(player.id)).toHaveLength(0);
  launch(20); shots.clear();
  expect(shots.trackingPositions(player.id)).toHaveLength(0);
  player.dispose(); shots.dispose();
});
