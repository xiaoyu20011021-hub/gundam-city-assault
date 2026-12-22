import { DynamicDrawUsage, Frustum, InstancedMesh, Matrix4, PerspectiveCamera, Vector3, type Object3D } from 'three';

// Each batch spans an entire district. Keep a compact
// prefix of instances for this camera, without rebuilding geometry or materials.
class StaticBatch {
  private readonly original: Float32Array;
  private readonly centres: Float32Array;
  private readonly included: Uint8Array;
  constructor(private readonly mesh: InstancedMesh) {
    if (!mesh.boundingSphere) mesh.computeBoundingSphere();
    this.original = new Float32Array(mesh.instanceMatrix.array);
    this.included = new Uint8Array(mesh.count).fill(1);
    this.centres = new Float32Array(mesh.count * 5);
    mesh.instanceMatrix.setUsage(DynamicDrawUsage);
    const transform = new Matrix4(), size = new Vector3(), centre = new Vector3();
    if (!mesh.geometry.boundingSphere) mesh.geometry.computeBoundingSphere();
    const bound = mesh.geometry.boundingSphere!;
    for (let i = 0; i < mesh.count; i++) {
      mesh.getMatrixAt(i, transform);
      transform.premultiply(mesh.matrixWorld);
      centre.copy(bound.center).applyMatrix4(transform);
      size.setFromMatrixScale(transform);
      const longest = Math.max(size.x, size.y, size.z);
      const second = size.x + size.y + size.z - longest - Math.min(size.x, size.y, size.z);
      const offset = i * 5;
      centre.toArray(this.centres, offset);
      this.centres[offset + 3] = bound.radius * longest;
      // Long strip lights and road markings read farther away than tiny rivets.
      this.centres[offset + 4] = Math.max(second, longest * .2);
    }
  }

  select(camera: Vector3, frustum: Frustum, economical: boolean): void {
    const mesh = this.mesh, data = this.centres, target = mesh.instanceMatrix.array;
    let count = 0, dirty = false;
    for (let i = 0, j = 0; i < this.included.length; i++, j += 5) {
      const x = data[j], y = data[j + 1], z = data[j + 2], radius = data[j + 3];
      const dx = camera.x - x, dy = camera.y - y, dz = camera.z - z;
      const distance = Math.sqrt(dx * dx + dy * dy + dz * dz);
      const reach = (economical ? 40 : 82) + data[j + 4] * (economical ? 42 : 90);
      let visible = distance <= reach + radius;
      // Retain nearby off-screen casters when the sun is enabled. The guard
      // band covers motion between successive updates to the draw list.
      if (visible && (economical || distance > 105 + radius)) {
        const padding = radius + 2.5 + distance * .075;
        for (const plane of frustum.planes) {
          const n = plane.normal;
          if (x * n.x + y * n.y + z * n.z + plane.constant < -padding) { visible = false; break; }
        }
      }
      if (this.included[i] !== Number(visible)) { dirty = true; this.included[i] = Number(visible); }
      if (!visible) continue;
      if (dirty) {
        for (let c = 0; c < 16; c++) target[count * 16 + c] = this.original[i * 16 + c];
      }
      count++;
    }
    if (dirty && count) {
      mesh.instanceMatrix.clearUpdateRanges();
      mesh.instanceMatrix.addUpdateRange(0, count * 16);
      mesh.instanceMatrix.needsUpdate = true;
    }
    mesh.visible = count > 0;
    mesh.count = count;
  }
}

export function staticVisibility(roots: Object3D[]) {
  const batches: StaticBatch[] = [];
  for (const root of roots) root.traverse(o => {
    if (o instanceof InstancedMesh && o.count > 1 && !o.instanceColor) batches.push(new StaticBatch(o));
  });
  const lastPosition = new Vector3(), lastDirection = new Vector3(), direction = new Vector3();
  const frustum = new Frustum(), transform = new Matrix4();
  let lastEconomy: boolean | undefined, lastFov = 0, lastAspect = 0;
  return (camera: PerspectiveCamera, economical: boolean) => {
    camera.getWorldDirection(direction);
    if (economical === lastEconomy && camera.aspect === lastAspect && Math.abs(camera.fov - lastFov) < 1
      && lastPosition.distanceToSquared(camera.position) < 2.25 && lastDirection.dot(direction) > .9994) return;
    lastEconomy = economical; lastPosition.copy(camera.position); lastDirection.copy(direction);
    lastFov = camera.fov; lastAspect = camera.aspect;
    frustum.setFromProjectionMatrix(transform.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    for (const batch of batches) batch.select(camera.position, frustum, economical);
  };
}
