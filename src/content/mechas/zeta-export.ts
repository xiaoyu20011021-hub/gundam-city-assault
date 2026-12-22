import { AnimationClip, Mesh, MeshStandardMaterial, QuaternionKeyframeTrack, VectorKeyframeTrack, type KeyframeTrack, type Object3D } from 'three';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import { createZetaRig } from './zeta';

export type ZetaLoadout = 'ranged' | 'melee' | 'unarmed';

// Bake the procedural joint motion on a separate rig. No live scene, camera,
// map, or gameplay state is touched, even when the pilot leaves the hangar.
export async function exportZetaGLB(loadout: ZetaLoadout = 'ranged'): Promise<ArrayBuffer> {
  const rig = createZetaRig();
  try {
    rig.root.name = 'MSZ-006';
    const saber = loadout === 'melee';
    rig.setWeapon(saber ? 'melee' : 'ranged');
    if (loadout === 'unarmed') rig.root.getObjectByName('ranged-weapon')!.visible = false;
    const pose = (progress: number) => rig.animate({
      time: 0, speed: 0, aiming: false, attack: saber ? progress : 0,
      boosting: false, airborne: false, hurt: 0, flightBlend: saber ? 0 : progress,
    });
    pose(0);
    const nodes: Object3D[] = [];
    rig.root.traverseVisible(node => {
      nodes.push(node);
      // Omit an unnecessary emissive-strength extension on unlit paint.
      if (node instanceof Mesh && node.material instanceof MeshStandardMaterial
        && node.material.emissive.getHex() === 0) node.material.emissiveIntensity = 1;
    });
    const samples = nodes.map(node => ({ node, position: [] as number[], quaternion: [] as number[], scale: [] as number[] }));
    const times: number[] = [];
    const duration = saber ? .78 : 1.1;
    for (let i = 0; i <= 32; i++) {
      pose(i / 32);
      times.push(i * duration / 32);
      for (const sample of samples) {
        const { node, position, quaternion, scale } = sample;
        node.position.toArray(position, position.length);
        node.quaternion.toArray(quaternion, quaternion.length);
        if (node.visible) node.scale.toArray(scale, scale.length);
        else scale.push(.001, .001, .001);
      }
    }
    pose(0);
    const tracks: KeyframeTrack[] = [];
    for (const sample of samples) {
      for (const key of ['position', 'quaternion', 'scale'] as const) {
        const values = sample[key], stride = key === 'quaternion' ? 4 : 3;
        if (!values.some((value, i) => Math.abs(value - values[i % stride]) > 1e-6)) continue;
        const Track = key === 'quaternion' ? QuaternionKeyframeTrack : VectorKeyframeTrack;
        tracks.push(new Track(sample.node.uuid + '.' + key, times, values));
      }
    }
    const clip = new AnimationClip(saber ? 'Beam Saber' : 'Wave Rider', duration, tracks);
    const result = await new GLTFExporter().parseAsync(rig.root, { binary: true, animations: [clip] });
    if (!(result instanceof ArrayBuffer)) throw new Error('GLB export failed');
    return result;
  } finally { rig.dispose(); }
}
