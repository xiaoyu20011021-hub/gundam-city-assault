import type { RectCollider, SpawnPoint, MapDefinition } from '../content/maps/types';
import { firstSegmentHit } from './combat';
import { overlapsFootprint, segmentCollider } from './collider-shape';
import { colliderIndex } from './collider-index';

type Bounds = MapDefinition['bounds'];
export function pointBlocked(p: SpawnPoint, walls: RectCollider[], radius: number): boolean {
  const nearby = walls.length < 32 ? walls : colliderIndex(walls).query(p.x - radius, p.x + radius, p.z - radius, p.z + radius);
  return nearby.some(w => (w.minY ?? 0) < 7.5 && w.height > 0 && overlapsFootprint(p, radius, w));
}

export function moveWithCollisions(position: SpawnPoint, delta: SpawnPoint, radius: number, walls: RectCollider[], bounds: Bounds): SpawnPoint {
  const p = { ...position };
  // Small substeps prevent a boost crossing thin colliders. Each axis is resolved
  // separately, preserving movement along a wall rather than sticking to it.
  const steps = Math.max(1, Math.ceil(Math.hypot(delta.x, delta.z) / Math.max(0.5, radius * 0.4)));
  for (let i = 0; i < steps; i++) {
    const x = Math.max(bounds.minX + radius, Math.min(bounds.maxX - radius, p.x + delta.x / steps));
    if (!pointBlocked({ x, z: p.z }, walls, radius)) p.x = x;
    const z = Math.max(bounds.minZ + radius, Math.min(bounds.maxZ - radius, p.z + delta.z / steps));
    if (!pointBlocked({ x: p.x, z }, walls, radius)) p.z = z;
  }
  return p;
}

// Ground routes and flying enemies both need a swept footprint. Project the
// base of a raised wall downwards only for this clearance calculation.
function footprintAlong(a: SpawnPoint, b: SpawnPoint, walls: RectCollider[], margin: number): RectCollider[] {
  const start = { x: a.x, y: 0.1, z: a.z }, end = { x: b.x, y: 0.1, z: b.z };
  const nearby = colliderIndex(walls).query(Math.min(a.x, b.x) - margin, Math.max(a.x, b.x) + margin,
    Math.min(a.z, b.z) - margin, Math.max(a.z, b.z) + margin);
  return nearby.filter(w => segmentCollider(start, end, {
    ...w, minY: 0, minX: w.minX - margin, maxX: w.maxX + margin, minZ: w.minZ - margin, maxZ: w.maxZ + margin,
  }) !== null);
}

export function flightClearance(position: SpawnPoint, mx: number, mz: number, radius: number, walls: RectCollider[]): number {
  const lookAhead = 7 / Math.max(0.01, Math.hypot(mx, mz));
  const end = { x: position.x + mx * lookAhead, z: position.z + mz * lookAhead };
  let altitude = 0;
  for (const wall of footprintAlong(position, end, walls, radius + 0.4)) altitude = Math.max(altitude, wall.height + 2);
  return altitude;
}

export function findPath(start: SpawnPoint, goal: SpawnPoint & { y?: number }, walls: RectCollider[], bounds: Bounds, radius = 1.8, cellSize = 5): SpawnPoint[] {
  const cols = Math.ceil((bounds.maxX - bounds.minX) / cellSize), rows = Math.ceil((bounds.maxZ - bounds.minZ) / cellSize);
  const toCell = (p: SpawnPoint) => ({ x: Math.max(0, Math.min(cols - 1, Math.round((p.x - bounds.minX) / cellSize))), z: Math.max(0, Math.min(rows - 1, Math.round((p.z - bounds.minZ) / cellSize))) });
  const fromCell = (x: number, z: number): SpawnPoint => ({ x: bounds.minX + x * cellSize, z: bounds.minZ + z * cellSize });
  const key = (x: number, z: number) => z * cols + x;
  const connectorClear = (a: SpawnPoint, b: SpawnPoint) =>
    !footprintAlong(a, b, walls, radius).some(w => (w.minY ?? 0) < 7.5);
  const nearestCell = (point: SpawnPoint, reachable = connectorClear): { x: number; z: number } | null => {
    const rounded = toCell(point);
    if (!pointBlocked(fromCell(rounded.x, rounded.z), walls, radius + cellSize * 0.25) && reachable(point, fromCell(rounded.x, rounded.z))) return rounded;
    let closest: { x: number; z: number } | null = null, distance = Infinity;
    // Search outward from the rounded cell. Most blocked corners resolve on
    // the first ring, without scanning the entire city for each new route.
    for (let ring = 1; ring < Math.max(cols, rows); ring++) {
      for (let z = Math.max(0, rounded.z - ring); z <= Math.min(rows - 1, rounded.z + ring); z++) {
        for (let x = Math.max(0, rounded.x - ring); x <= Math.min(cols - 1, rounded.x + ring); x++) {
          if (Math.max(Math.abs(x - rounded.x), Math.abs(z - rounded.z)) !== ring) continue;
          const candidate = fromCell(x, z), squared = (candidate.x - point.x) ** 2 + (candidate.z - point.z) ** 2;
          if (squared >= distance || pointBlocked(candidate, walls, radius + cellSize * 0.25) || !reachable(point, candidate)) continue;
          closest = { x, z }; distance = squared;
        }
      }
      if (distance <= ((ring + 0.5) * cellSize) ** 2) break;
    }
    return closest;
  };
  // A connector starting inside an expanded obstacle is blocked at t=0 in
  // every direction. This can happen when a flying actor lands on a roof.
  if (!connectorClear(start, start)) return [];
  const s = nearestCell(start);
  if (!s) return [];
  // A light suit can hug a corner too closely for a Dom. In that case stop
  // at a clear firing position rather than requiring both bodies to fit there.
  const standOff = pointBlocked(goal, walls, radius);
  const aim = { x: goal.x, y: 3.6, z: goal.z };
  // No ground-level shot can reach a point inside a tower. For an airborne
  // target, approach the nearest street instead of testing every cell for LOS.
  const inside = standOff && firstSegmentHit(aim, aim, walls, []) !== null;
  if (inside && (goal.y ?? 0) <= 0) return [];
  const g = nearestCell(goal, standOff ? (_, b) => inside || !firstSegmentHit(
    aim, { x: b.x, y: 3.6, z: b.z }, walls, [],
  ) : connectorClear);
  if (!g) return [];
  const startKey = key(s.x, s.z), goalKey = key(g.x, g.z);
  const open: number[] = [startKey], costs = new Map<number, number>([[startKey, 0]]), parent = new Map<number, number>();
  const closed = new Set<number>();
  const score = (k: number) => (costs.get(k) ?? Infinity) + Math.abs(k % cols - g.x) + Math.abs(Math.floor(k / cols) - g.z);
  let found = false;
  while (open.length && closed.size < cols * rows) {
    let best = 0;
    for (let i = 1; i < open.length; i++) if (score(open[i]) < score(open[best])) best = i;
    const current = open.splice(best, 1)[0];
    if (current === goalKey) { found = true; break; }
    if (closed.has(current)) continue;
    closed.add(current);
    const cx = current % cols, cz = Math.floor(current / cols);
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = cx + dx, nz = cz + dz;
      if (nx < 0 || nz < 0 || nx >= cols || nz >= rows) continue;
      const next = key(nx, nz);
      if (closed.has(next) || pointBlocked(fromCell(nx, nz), walls, radius + cellSize * 0.25)) continue;
      const cost = (costs.get(current) ?? 0) + 1;
      if (cost >= (costs.get(next) ?? Infinity)) continue;
      parent.set(next, current); costs.set(next, cost); open.push(next);
    }
  }
  if (!found) return [];
  const route: SpawnPoint[] = [];
  let cursor = goalKey;
  while (cursor !== startKey) {
    route.unshift(fromCell(cursor % cols, Math.floor(cursor / cols)));
    cursor = parent.get(cursor)!;
  }
  const startCenter = fromCell(s.x, s.z);
  if (Math.hypot(startCenter.x - start.x, startCenter.z - start.z) > 0.2) route.unshift(startCenter);
  // Only finish at the requested position if the last connector has clearance.
  if (!standOff && connectorClear(fromCell(g.x, g.z), goal)) route.push({ ...goal });
  return route;
}
