import { Object3D } from 'three';
import { GeometryResources, group, mergeArmor, part, rod } from '../mechas/geometry';
import type { WeaponModels } from './models';

// All weapon coordinates are relative to the right grip. The first-person
// display reuses this factory and places the grips in camera space.
export function createZetaWeapons(parent: Object3D, r: GeometryResources): WeaponModels {
  const navy = r.material(0x1d2841), graphite = r.material(0x343d55), steel = r.material(0x7f8ba4);
  const blue = r.material(0x214cae), white = r.material(0xe8edff);
  const sensor = r.material(0x62ffe1, 0x1cdeb9, 1.35), blade = r.material(0xffdee7, 0xff409a, 2.8);
  const ranged = group(parent, 'ranged-weapon', [0, -1.55, -.22]);
  const receiver = group(ranged, 'zeta-long-rifle');
  const axis = [Math.PI / 2, 0, 0] as const;
  // The narrow rifle rails need planar chamfers, not rounded surfaces.
  const rail = (w: number, h: number, d: number) => r.armor([
    [-h / 2, w / 2, d / 2, 0], [h / 2, w / 2, d / 2, 0],
  ], .16);
  // Chamfered receiver, sliding upper rail and recessed scope window.
  part(receiver, r.armor([[-.22, .21, .62, -.36], [.14, .21, .76, -.4], [.27, .15, .61, -.37]], .22), graphite, [0, .18, 0]);
  part(receiver, rail(.23, .49, .26), navy, [0, -.1, -.02], [-.14, 0, 0]);
  part(receiver, rail(.34, .37, .45), navy, [0, -.08, -.76], [-.23, 0, 0]);
  part(receiver, rail(.3, .15, 1.55), navy, [0, .38, -.9]);
  part(receiver, rail(.23, .16, .53), blue, [0, .52, -.52]);
  for (const side of [-1, 1]) {
    part(receiver, rail(.18, .095, .026), sensor, [0, .52, -.52 + side * .268]);
    part(receiver, rail(.035, .17, .52), steel, [side * .214, .23, -.55]);
    for (let j = 0; j < 3; j++) {
      part(receiver, rail(.045, .14, .065), navy, [side * .225, .23, -.4 - j * .14], [.22, 0, 0]);
    }
  }
  part(receiver, rail(.32, .3, .85), graphite, [0, .18, -1.42]);
  part(receiver, rail(.29, .12, .75), blue, [0, .34, -1.44]);
  part(receiver, r.cylinder(.115, .115, 1.18), steel, [0, .18, -2.32], axis);
  part(receiver, r.cylinder(.162, .143, .23), navy, [0, .18, -1.94], axis);
  part(receiver, r.cylinder(.155, .135, .43), graphite, [0, .18, -2.8], axis);
  part(receiver, r.cylinder(.1, .1, .02), sensor, [0, .18, -3.02], axis);
  mergeArmor(receiver, r);
  const muzzle = new Object3D();
  muzzle.name = 'muzzle'; muzzle.position.set(0, .18, -3.05); muzzle.rotation.y = Math.PI;
  ranged.add(muzzle);

  const melee = group(parent, 'melee-weapon', [0, -1.55, -.22]);
  const saber = group(melee, 'zeta-beam-saber');
  rod(saber, r, [0, -.28, .06], [0, .32, -.08], .105, white);
  rod(saber, r, [0, .2, -.05], [0, .33, -.085], .14, navy);
  rod(saber, r, [0, .33, -.085], [0, .41, -.11], .11, steel);
  rod(saber, r, [0, .41, -.11], [0, 2.63, -.8], .102, blade, .022);
  mergeArmor(saber, r);
  const bladeTip = new Object3D();
  bladeTip.name = 'blade-tip'; bladeTip.position.set(0, 2.63, -.8); bladeTip.rotation.y = Math.PI;
  melee.add(bladeTip); melee.visible = false;
  return { ranged, melee, muzzle, bladeTip };
}
