import type { MapDefinition, RectCollider } from './types';
import { generateBlocks, SELENE_SCALE, SOUTH_PAD } from './selene/layout';
import { buildingColliders, landmarkColliders } from './selene/collisions';
import { cityDefinition } from './city';

export { SELENE_SCALE } from './selene/layout';
export const SELENE_COLLIDERS: RectCollider[] = [
  ...generateBlocks(87).flatMap(buildingColliders), ...landmarkColliders(),
  ...buildingColliders({ x: 130, z: 85, width: 69, depth: 60, height: 230, style: 3 }),
].filter(c => c.maxX >= -145 && c.minX <= 145 && c.maxZ >= -145 && c.minZ <= 145);

export const seleneDefinition: MapDefinition = {
  id: 'selene', name: 'SELENE · 冯·布朗月面都市', subtitle: 'VON BRAUN / CENTRAL DISTRICT',
  // Align the central axes with the existing five-metre navigation grid.
  bounds: { minX: -140, maxX: 140, minZ: -140, maxZ: 140 },
  playerSpawn: { x: SOUTH_PAD.x * SELENE_SCALE, z: SOUTH_PAD.z * SELENE_SCALE },
  enemySpawns: [
    // Nearest contact is straight down the avenue in both campaign and duel.
    { x: 0, z: 0 }, { x: -69, z: 0 }, { x: 69, z: 0 }, { x: 0, z: -69 },
    { x: -92, z: -46 }, { x: 92, z: -46 }, { x: -92, z: 69 }, { x: 92, z: 69 },
    { x: -115, z: 0 }, { x: 115, z: 0 }, { x: 0, z: -115 }, { x: 0, z: 128 },
  ],
  waves: cityDefinition.waves.map(w => ({ ...w, enemies: [...w.enemies] })),
  environment: { far: 8000, exposure: 1, ambient: 1.65, dense: true },
  async createWorld(onProgress) {
    onProgress?.('正在载入 SELENE 月面都市…');
    const { createSeleneWorld } = await import('./selene/world');
    return createSeleneWorld(onProgress);
  },
};
