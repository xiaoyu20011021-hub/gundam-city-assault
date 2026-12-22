import type { RectCollider } from '../content/maps/types';
import { colliderIndex } from './collider-index';
import { segmentCollider } from './collider-shape';
import type { Point3 } from './combat';

// A single convex solid must cover the entire volume, including the edges
// swept by an animated weapon. Separate buildings may leave a gap between them.
export function rigOccluded(eye: Point3, feet: Point3, height: number, walls: RectCollider[]): boolean {
  const dx = feet.x - eye.x, dz = feet.z - eye.z;
  if (dx * dx + dz * dz < 30 * 30) return false;
  const mid = { x: feet.x, y: feet.y + height * .5, z: feet.z };
  const nearby = colliderIndex(walls).query(Math.min(eye.x, feet.x), Math.max(eye.x, feet.x),
    Math.min(eye.z, feet.z), Math.max(eye.z, feet.z));
  const corner = { ...mid };
  for (const wall of nearby) {
    const hit = segmentCollider(eye, mid, wall);
    if (hit === null || hit <= 0) continue;
    let covered = true;
    for (let i = 0; i < 8 && covered; i++) {
      corner.x = feet.x + (i & 1 ? 6 : -6);
      corner.y = feet.y + (i & 2 ? height + 3 : -1);
      corner.z = feet.z + (i & 4 ? 6 : -6);
      covered = segmentCollider(eye, corner, wall) !== null;
    }
    if (covered) return true;
  }
  return false;
}
