import { Group, type Material } from 'three';
import { articulatedLeg } from './animation';
import { group, mergeArmor, part, type GeometryResources, type Vec3 } from './geometry';

// Armour is built in hip space. The mirrored limbs share the same baked geometry.
export function buildZetaBody(airframe: Group, torso: Group, r: GeometryResources) {
  const white = r.material(0xf6f5fc), pale = r.material(0xbfc3d4);
  const blue = r.material(0x215bd5), cobalt = r.material(0x13377f);
  const red = r.material(0xe82936), crimson = r.material(0xa41629), gold = r.material(0xffbe20);
  const navy = r.material(0x222642), graphite = r.material(0x37394f), steel = r.material(0x696d81);
  const black = r.material(0x101322), hot = r.material(0xbdedff, 0x56bfff, 2.8);
  const half = Math.PI / 2;
  type Profile = readonly (readonly [number, number])[];
  function plate(g: Group, m: Material, profile: Profile, depth: number, at: Vec3,
    rotation: Vec3 = [0, 0, 0], bevel = 0.018) {
    part(g, r.plate(profile, depth, bevel), m, at, rotation);
  }
  function block(g: Group, m: Material, size: Vec3, at: Vec3, rotation: Vec3 = [0, 0, 0]) {
    const [x, y, z] = size;
    const corners: Profile = [[-x/2, -y/2], [x/2, -y/2], [x/2, y/2], [-x/2, y/2]];
    plate(g, m, corners, z, at, rotation, Math.min(0.016, x/7, y/7, z/7));
  }
  // Gold intake lips, recessed throat, and a lower vane. All three share the same tangent.
  function intake(g: Group, at: Vec3, roll: number, w: number, h: number) {
    block(g, black, [w + 0.05, h + 0.04, 0.1], at, [0, 0, roll]);
    block(g, gold, [w, h, 0.09], [at[0], at[1], at[2] - 0.045], [0, 0, roll]);
    block(g, black, [w * 0.79, h * 0.5, 0.02], [at[0], at[1], at[2] - 0.1], [0, 0, roll]);
    block(g, gold, [w * 0.78, h * 0.09, 0.02],
      [at[0] + Math.sin(roll) * h * 0.14, at[1] - Math.cos(roll) * h * 0.14, at[2] - 0.116], [0, 0, roll]);
  }

  const body = group(torso, 'zeta-core');
  part(body, r.armor([[-0.35, 0.72, 0.43, 0], [0.46, 0.83, 0.49, 0], [0.62, 0.65, 0.43, 0]]), graphite);
  part(body, r.armor([[0.55, 0.71, 0.5, 0], [0.81, 0.65, 0.46, 0], [1.13, 0.81, 0.54, 0]]), red);
  part(body, r.armor([[0.81, 0.67, 0.48, 0], [0.85, 0.68, 0.49, 0]]), crimson);
  part(body, r.armor([[0.95, 0.81, 0.56, 0], [1.29, 1.03, 0.67, 0], [1.71, 0.87, 0.48, 0.04]], 0.35), cobalt);
  part(body, r.cylinder(0.36, 0.41, 0.3), graphite, [0, 1.71, 0]);
  // Stepped central hatch and the deep, faceted blue breastplate.
  plate(body, white, [[-0.5, 1.17], [0.5, 1.17], [0.28, 0.54], [-0.28, 0.54]], 0.22, [0, 0, -0.54]);
  part(body, r.armor([[0.74, 0.17, 0.11, -0.74], [1.3, 0.31, 0.21, -0.8], [1.64, 0.4, 0.12, -0.58]]), black);
  part(body, r.armor([[0.77, 0.15, 0.08, -0.81], [1.23, 0.25, 0.17, -0.87], [1.4, 0.21, 0.16, -0.8]]), cobalt);
  part(body, r.armor([[1.36, 0.28, 0.17, -0.86], [1.47, 0.34, 0.17, -0.8], [1.79, 0.41, 0.16, -0.57]]), blue);
  part(body, r.armor([[-0.54, 0.12, 0.13, -0.84], [0.53, 0.26, 0.14, -0.65], [0.68, 0.22, 0.18, -0.59]]), white);
  plate(body, cobalt, [[-0.11, -0.24], [0.11, -0.24], [0.17, 0.22], [-0.17, 0.22]], 0.1, [0, 0.33, -0.87], [0.14, 0, 0]);
  block(body, blue, [0.27, 0.1, 0.03], [0, 0.5, -0.931]);
  for (const s of [-1, 1]) {
    part(body, r.armor([[0.98, 0.24, 0.38, -0.14], [1.3, 0.34, 0.53, -0.29],
      [1.42, 0.34, 0.53, -0.32], [1.73, 0.24, 0.4, -0.14]], 0.32), blue, [s * 0.65, 0, 0], [0, 0, s * 0.09]);
    block(body, cobalt, [0.11, 0.1, 0.35], [s * 0.72, 1.73, -0.41], [0.62, 0, 0]);
    intake(body, [s * 0.59, 1.19, -0.82], s * 0.155, 0.51, 0.245);
    // Split skirt plates with diagonal hems, latch tabs and rear service covers.
    plate(body, white, [[s * 0.24, 0.57], [s * 0.7, 0.57], [s * 0.91, -0.03], [s * 0.28, -0.48]], 0.19,
      [0, 0.015, -0.68], [0.25, 0, 0]);
    block(body, pale, [0.1, 0.08, 0.025], [s * 0.632, 0.46, -0.69], [0.25, 0, -s * 0.17]);
    block(body, pale, [0.028, 0.16, 0.03], [s * 0.4, -0.13, -0.83], [0.25, 0, s * 0.06]);
    plate(body, white, [[s * 0.78, 0.66], [s * 0.93, 0.64], [s * 1.29, -0.17], [s * 1.19, -0.28], [s * 0.88, 0.1]],
      0.85, [0, 0, 0.025]);
    plate(body, white, [[s * 0.08, 0.47], [s * 0.78, 0.48], [s * 0.92, -0.15], [s * 0.17, -0.46]], 0.19,
      [0, 0, 0.64], [-0.2, 0, 0]);
    block(body, pale, [0.025, 0.32, 0.027], [s * 0.32, -0.08, 0.77], [-0.2, 0, 0]);
  }
  mergeArmor(body, r);

  const armArmor = new Group();
  armArmor.name = 'zeta-arm-armor';
  part(armArmor, r.cylinder(0.26, 0.26, 0.65), graphite, [-0.31, 0, 0], [0, 0, half]);
  // Peaked blue caps with a separate white cheek plate on either side.
  const cap: Profile = [[-0.47, 0.03], [-0.37, 0.49], [0.16, 0.63], [0.49, 0.26], [0.28, -0.2], [-0.31, -0.25]];
  plate(armArmor, cobalt, cap, 0.86, [0, -0.08, 0]);
  plate(armArmor, blue, cap, 0.91, [0, 0, 0]);
  const cheek: Profile = [[-0.38, -0.14], [-0.34, 0.26], [0.08, 0.36], [0.23, 0.12],
    [0.36, 0.15], [0.24, -0.21], [-0.15, -0.4]];
  for (const s of [-1, 1]) {
    plate(armArmor, white, cheek, 0.18, [0, 0, s * 0.47]);
    if (s === -1) intake(armArmor, [0.04, -0.12, -0.58], 0.46, 0.35, 0.16);
    else {
      block(armArmor, gold, [0.37, 0.17, 0.06], [0.04, -0.12, 0.59], [0, 0, 0.46]);
      block(armArmor, black, [0.29, 0.08, 0.012], [0.04, -0.12, 0.63], [0, 0, 0.46]);
    }
  }
  part(armArmor, r.armor([[-0.53, 0.21, 0.23, 0], [-0.23, 0.28, 0.28, 0]]), white);
  part(armArmor, r.cylinder(0.21, 0.21, 0.5), graphite, [0, -0.65, 0], [0, 0, half]);
  part(armArmor, r.cylinder(0.13, 0.13, 0.045), steel, [0.255, -0.65, 0], [0, 0, half]);
  part(armArmor, r.armor([[-1.36, 0.29, 0.31, -0.14], [-1.26, 0.37, 0.38, -0.12],
    [-0.81, 0.32, 0.32, -0.025], [-0.67, 0.26, 0.22, 0]], 0.43), white);
  block(armArmor, pale, [0.38, 0.26, 0.05], [0, -1.09, -0.46], [0.31, 0, 0]);
  block(armArmor, graphite, [0.045, 0.25, 0.09], [0.34, -1, -0.14], [0.2, 0, 0]);
  block(armArmor, black, [0.43, 0.21, 0.46], [0, -1.39, -0.16]);
  part(armArmor, r.armor([[-1.94, 0.18, 0.19, -0.22], [-1.85, 0.26, 0.28, -0.22], [-1.46, 0.24, 0.25, -0.19]], 0.55), black);
  plate(armArmor, white, [[0, -1.48], [0.22, -1.45], [0.32, -1.75], [0.26, -1.85], [0.04, -1.78]], 0.47, [0, 0, -0.22]);
  for (let i = 0; i < 3; i++) {
    block(armArmor, graphite, [0.32, 0.09, 0.18], [-0.01, -1.67 - 0.117 * i, -0.44 + 0.046 * i], [0, 0, -0.13]);
  }
  block(armArmor, graphite, [0.13, 0.22, 0.2], [-0.19, -1.62, -0.47], [0, 0, -0.5]);
  mergeArmor(armArmor, r);
  const arms = [-1, 1].map(s => {
    const arm = group(torso, s < 0 ? 'left-arm' : 'right-arm', [s * 1.49, 1.56, 0]);
    const shell = armArmor.clone();
    shell.scale.x = s;
    arm.add(shell);
    return arm;
  });

  const hip = group(airframe, 'right-leg', [0.79, 0, 0]);
  const leg = articulatedLeg(hip);
  const { thigh, shin, boot } = leg;
  part(thigh, r.armor([[-0.64, 0.28, 0.32, 0], [-0.11, 0.34, 0.39, 0]]), graphite);
  block(thigh, white, [0.47, 0.36, 0.68], [0, -0.39, 0]);
  part(shin, r.cylinder(0.245, 0.245, 0.6), graphite, [0, -0.63, 0], [0, 0, half]);
  // Splayed calf pods, the forward knee inset and the hinge visible behind the greave.
  part(shin, r.armor([[-1.68, 0.41, 0.39, -0.03], [-1.43, 0.57, 0.57, 0], [-1.06, 0.52, 0.58, 0.04],
    [-0.56, 0.33, 0.39, 0.07]], 0.42), white, [0.15, 0, 0]);
  part(shin, r.armor([[-1.29, 0.2, 0.17, -0.48], [-0.61, 0.28, 0.23, -0.39], [-0.3, 0.21, 0.23, -0.31]]),
    white, [-0.025, 0, 0], [0, 0, 0.1]);
  block(shin, navy, [0.235, 0.44, 0.055], [0.07, -0.87, -0.65], [0.045, 0, 0.1]);
  block(shin, graphite, [0.37, 0.58, 0.21], [0.09, -1.33, 0.495], [0, 0, 0.12]);
  block(shin, steel, [0.29, 0.055, 0.03], [0.09, -1.31, 0.62]);
  plate(shin, white, [[0.21, -0.53], [0.43, -0.72], [0.75, -1.13], [0.75, -1.46], [0.56, -1.61],
    [0.29, -1.31]], 0.8, [0, 0, 0.03]);
  for (const s of [-1, 1]) {
    block(shin, gold, [0.16, 0.35, 0.04], [0.64, -1.27, 0.43 * s + 0.03], [0, 0, 0.14]);
    block(shin, black, [0.077, 0.28, 0.024], [0.64, -1.27, 0.47 * s + 0.03], [0, 0, 0.14]);
  }
  // The sole sits exactly 2.2 units below the hip. The wide toe and heel are separate castings.
  const foot = group(boot, 'zeta-foot', [0.19, -2.2, 0]);
  foot.rotation.y = -0.17;
  part(foot, r.armor([[0.035, 0.55, 0.61, -0.56], [0.055, 0.61, 0.65, -0.56], [0.31, 0.54, 0.59, -0.5],
    [0.49, 0.45, 0.4, -0.33]], 0.37), red);
  part(foot, r.armor([[0.035, 0.48, 0.31, 0.4], [0.06, 0.54, 0.33, 0.4], [0.43, 0.42, 0.29, 0.38]], 0.32), crimson);
  part(foot, r.armor([[0.31, 0.5, 0.54, -0.54], [0.56, 0.41, 0.48, -0.46], [0.83, 0.33, 0.39, -0.27]], 0.36), white);
  block(foot, pale, [0.52, 0.08, 0.46], [0, 0.65, -0.704], [-0.59, 0, 0]);
  part(foot, r.armor([[0.38, 0.37, 0.33, 0.33], [0.7, 0.3, 0.25, 0.3]]), pale);
  part(foot, r.cylinder(0.19, 0.19, 0.93), navy, [0, 0.47, 0.09], [0, 0, half]);
  part(foot, r.cylinder(0.128, 0.128, 0.06), steel, [0.47, 0.47, 0.09], [0, 0, half]);
  // Twin heat shields and a ribbed exhaust visible as the toes pivot aft.
  part(foot, r.armor([[0, 0.41, 0.49, -0.54], [0.048, 0.46, 0.53, -0.54]], 0.49), navy);
  part(foot, r.armor([[0, 0.38, 0.2, 0.4], [0.06, 0.42, 0.22, 0.4]], 0.29), graphite);
  for (let i = 0; i < 3; i++) block(foot, steel, [0.58, 0.037, 0.076], [0, 0.024, -0.81 + i * 0.24]);
  mergeArmor(thigh, r); mergeArmor(shin, r); mergeArmor(foot, r);
  const left = hip.clone();
  left.name = 'left-leg'; left.position.x = -0.79; left.scale.x = -1;
  airframe.add(left);
  const mirrored = (joint: Group) => left.getObjectByName(joint.name) as Group;
  const leftLeg = { hip: left, knee: mirrored(leg.knee), ankle: mirrored(leg.ankle),
    thigh: mirrored(thigh), shin: mirrored(shin), boot: mirrored(boot) };
  const legs = [leftLeg, leg];

  const shield = group(arms[0], 'zeta-shield', [-0.59, -1.02, -0.42]);
  shield.rotation.y = 1.03;
  block(shield, graphite, [0.36, 0.62, 0.32], [0, 0, 0.2]);
  part(shield, r.armor([[-1.54, 0.045, 0.053, -0.11], [-0.85, 0.268, 0.127, -0.06],
    [0.28, 0.49, 0.19, 0], [0.73, 0.36, 0.17, 0], [1.37, 0.105, 0.08, 0]], 0.44), red);
  plate(shield, crimson, [[-0.39, 0.25], [-0.28, 0.61], [0.28, 0.61], [0.39, 0.25], [0.18, -0.74],
    [0, -1.03], [-0.18, -0.74]], 0.055, [0, 0, -0.18]);
  plate(shield, navy, [[-0.3, 0.1], [-0.14, 0.32], [0.14, 0.32], [0.3, 0.1], [0.18, -0.71],
    [0, -0.92], [-0.18, -0.71]], 0.11, [0, 0, -0.219]);
  plate(shield, white, [[-0.062, 0], [-0.027, 0.85], [0.027, 0.85], [0.062, 0], [0, -0.9]],
    0.035, [0, 0, -0.298], [0, 0, 0], 0.007);
  mergeArmor(shield, r);

  const fairing = group(torso, 'zeta-nose-fairing', [0, 1.45, 0.12]);
  part(fairing, r.armor([[0, 0.85, 0.61, -0.12], [0.46, 0.72, 0.53, 0], [1.49, 0.36, 0.23, 0.21],
    [2.3, 0.1, 0.055, 0.3]], 0.42), cobalt);
  part(fairing, r.armor([[-0.84, 0.3, 0.32, 0.67], [0.11, 0.45, 0.39, 0.61], [0.77, 0.23, 0.19, 0.62]]), navy);
  for (const s of [-1, 1]) {
    plate(fairing, white, [[0, 0], [s * 0.92, 0.15], [s * 0.31, 1.72]], 0.24, [0, 0, 0.08]);
  }
  mergeArmor(fairing, r);
  fairing.scale.setScalar(0.001);

  const pack = group(torso, 'zeta-backpack', [0, 1.26, 0.88]);
  block(pack, graphite, [1.92, 1.24, 0.56], [0, 0, 0]);
  const thrusters: Group[] = [], engines: Group[] = [];
  for (const s of [-1, 1]) {
    part(pack, r.armor([[-0.46, 0.29, 0.28, 0.32], [0.12, 0.264, 0.29, 0.27], [0.79, 0.17, 0.23, 0.19]]),
      navy, [s * 0.61, 0, 0]);
    block(pack, graphite, [0.46, 0.19, 0.23], [s * 0.61, 0.06, 0.52]);
    block(pack, steel, [0.19, 0.058, 0.08], [s * 0.61, 0.23, 0.545]);
    block(pack, black, [0.69, 0.36, 0.41], [s * 0.95, -0.22, 0.04]);
    part(pack, r.cylinder(0.195, 0.24, 0.32), graphite, [s * 0.61, -0.46, 0.38]);
    const bell = group(pack, 'zeta-engine', [s * 0.61, -0.58, 0.39]);
    engines.push(bell);
    bell.rotation.x = -0.46;
    part(bell, r.cylinder(0.22, 0.336, 0.46, 16), steel, [0, -0.23, 0]);
    const nozzle = group(bell, 'zeta-nozzle', [0, -0.46, 0]);
    nozzle.rotation.x = half;
    part(nozzle, r.torus(0.31, 0.039), steel);
    part(nozzle, r.cylinder(0.28, 0.295, 0.05, 16), black, [0, 0, 0.015], [half, 0, 0]);
    part(nozzle, r.torus(0.173, 0.015), graphite, [0, 0, 0.04]);
    const flame = group(nozzle, 'boost-flame', [0, 0, 0.05]);
    part(flame, r.cylinder(0.005, 0.245, 1.54), hot, [0, 0, 0.77], [half, 0, 0]);
    flame.visible = false;
    mergeArmor(nozzle, r);
    thrusters.push(flame);
  }
  mergeArmor(pack, r);
  const tail = group(torso, 'zeta-stabilizer', [0, 1.16, 1.48]);
  part(tail, r.armor([[-1.84, 0.055, 0.14, 0.11], [0.53, 0.195, 0.24, 0.07], [1.7, 0.13, 0.14, -0.07]]), navy);
  part(tail, r.armor([[-1.83, 0.047, 0.06, 0.23], [0.57, 0.14, 0.08, 0.31], [1.63, 0.099, 0.07, 0.08]]), red);
  mergeArmor(tail, r);

  // Two overlapping binders on each hinge open to different sweep angles.
  const blade = new Group();
  plate(blade, red, [[0, 0.02], [0.32, 3.32], [0.69, 3.04], [0.89, 2.42], [1.14, 2.24],
    [1.33, 1.64], [0.7, 0]], 0.18, [0, 0, 0]);
  plate(blade, navy, [[-0.35, 0.36], [-0.2, 1.46], [0.31, 3.28], [0.58, 3.02], [0.74, 2.31],
    [0.98, 2.16], [1.16, 1.61], [0.59, 0.12]], 0.24, [0, 0, 0]);
  for (const s of [-1, 1]) {
    plate(blade, graphite, [[0.07, 2.56], [0.73, 2.24], [1.09, 1.64], [0.81, 0.84], [0.28, 1.02]],
      0.036, [0, 0, s * 0.13]);
    block(blade, navy, [0.094, 0.53, 0.04], [0.7, 1.55, s * 0.17], [0, 0, -0.33]);
  }
  mergeArmor(blade, r);
  const wings = [-1, 1].map(s => {
    const wing = group(torso, s < 0 ? 'zeta-wing-left' : 'zeta-wing-right', [s * 1.02, 0.17, 1.05]);
    wing.scale.x = s;
    wing.add(blade.clone());
    const flap = group(wing, 'zeta-inner-wing', [0, 0, -0.22]);
    plate(flap, black, [[-0.18, 0], [-0.56, 1.46], [0.21, 2.77], [0.65, 1.23], [0.41, 0.12]],
      0.11, [0, 0, 0]);
    plate(flap, red, [[-0.53, 1.48], [0.18, 2.72], [0.05, 2.24], [-0.42, 1.41]], 0.143, [0, 0, 0]);
    mergeArmor(flap, r);
    return { wing, flap, s };
  });
  return { arms, legs, shield, pack, wings, tail, thrusters, engines, fairing };
}
