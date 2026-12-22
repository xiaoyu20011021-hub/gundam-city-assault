import { type Group, type Material, Vector3 } from 'three';
import { ConvexGeometry } from 'three/addons/geometries/ConvexGeometry.js';
import { type GeometryResources, type Vec3, group, mergeArmor, part } from './geometry';

/** SD Zeta helmet. The neck pivot is just under the jaw, facing -Z. */
export function addZetaHead(parent: Group, resources: GeometryResources): void {
  const shell = group(parent, 'zeta-helmet');
  const white = resources.material(0xf6f5fc);
  const pearl = resources.material(0xbfc3d4);
  const iron = resources.material(0x37394f);
  const socket = resources.material(0x0b0d19);
  const red = resources.material(0xe82936, 0x9e0915, 0.26);
  const gold = resources.material(0xffbe20, 0xff8c06, 0.34);
  const eye = resources.material(0x16f9ac, 0x00ff84, 0.95);
  const camera = resources.material(0x00c0ae, 0x00edc5, 0.72);

  // Build solids from the actual corners of the plates, including their ridges.
  // Reflect coordinates before triangulation to keep both sides outward-facing.
  function solid(material: Material, points: Vec3[], side = 1): void {
    const shape = new ConvexGeometry(points.map(([x, y, z]) => new Vector3(side * x, y, z)));
    part(shell, resources.own(shape), material);
  }
  function mirrored(points: Vec3[]): Vec3[] {
    return [...points, ...points.filter(([x]) => x !== 0).map(([x, y, z]): Vec3 => [-x, y, z])];
  }

  // The dark internal frame remains visible under the jaw and behind the optics.
  part(shell, resources.cylinder(.49, .4, .34), iron, [0, .17, .02]);
  part(shell, resources.armor([
    [.1, .53, .48, -.04], [.37, .93, .69, .01],
    [1.17, 1.06, .78, .04], [1.67, .8, .62, .05],
  ], .64), socket);

  // The crown has a curved polygonal outline and a cutaway for the eyes.
  solid(white, mirrored([
    [0, 2.3, -.12], [.34, 2.23, -.46], [.34, 2.22, .39],
    [.65, 2.06, -.47], [.65, 2.05, .51], [.85, 1.86, .04],
    [.97, 1.66, -.39], [.94, 1.7, .47], [.61, 1.8, .83],
    [0, 1.91, .95], [.94, 1.5, .54], [.86, 1.37, -.59],
    [.47, 1.34, -.85], [0, 1.28, -.96], [0, 1.39, .94],
  ]));

  // A continuous crest runs between the two cameras.
  solid(white, mirrored([
    [.213, 2.64, -.05], [.229, 2.618, .398], [.214, 2.52, -.89], [.29, 2.43, -.9],
    [.37, 1.94, -.95], [.27, 1.78, -.94], [.37, 2.13, -.03],
    [.29, 2.11, .81], [.23, 2.23, .79], [.25, 2.02, .94],
    [.18, 1.52, 1.074], [.18, 1.51, .85],
  ]));
  for (const end of [-1, 1]) {
    const front = end === -1;
    const y = front ? 1.97 : 2.0;
    const top = front ? 2.46 : 2.551;
    // Rear glass follows the slope of the crest, inset into a dark frame.
    const z = (level: number) => front ? -.97 + (level - y) * .094 : 1.002 - (level - y) * .9;
    function lens(material: Material, bottom: number, apex: number, width: number, relief: number): void {
      solid(material, mirrored([
        [width, bottom, z(bottom) + end * relief], [width * .75, apex, z(apex) + end * relief],
        [width, bottom, z(bottom) - end * .12], [width * .75, apex, z(apex) - end * .12],
      ]));
    }
    lens(socket, y, top, .212, .015);
    lens(camera, y + .053, top - .068, .14, .033);
  }

  // Folded, unvented Zeta face mask and pointed red chin.
  solid(white, mirrored([
    [0, .79, -1.22], [.4, .625, -1.04], [.55, .72, -.905],
    [.421, .27, -1.0], [.13, .068, -1.189], [0, .23, -1.207],
    [.49, .39, -.68], [0, .12, -.74],
  ]));
  solid(red, mirrored([
    [.029, .29, -1.214], [.132, .106, -1.181], [.106, .008, -1.16],
    [0, .12, -1.266], [0, .008, -1.238], [.122, .12, -.89], [.11, .041, -1.068],
  ]));

  for (const side of [-1, 1]) {
    const panel = (material: Material, points: Vec3[]) => solid(material, points, side);
    // Visor and eyes wrap away from the centre, leaving a narrow black outline.
    function visor(material: Material, profile: [number, number][], offset: number): void {
      const plane = profile.map(([x, y]): Vec3 => [x, y, -1.148 + x * .341 - offset]);
      panel(material, [...plane, ...plane.map(([x, y, z]): Vec3 => [x, y, z + .19])]);
    }
    visor(socket, [[0, .753], [.389, .571], [.696, .782], [.786, 1.275], [0, 1.03]], 0);
    visor(eye, [[.192, .853], [.582, .991], [.559, .833], [.374, .722], [.201, .792]], .024);

    // The projecting brow sets the characteristic downward angle of the eyes.
    panel(white, [
      [0, .827, -1.246], [.884, 1.175, -.886], [.962, 1.453, -.632],
      [.69, 1.844, -.69], [.32, 1.985, -.862], [0, 1.97, -.968],
      [0, 1.324, -1.191], [.491, 1.479, -1.046],
      [.91, 1.168, -.526], [0, .899, -.9], [.368, 1.784, -.442],
    ]);

    // Cheek blade and the lower swept-back side guard.
    panel(white, [
      [.489, .608, -1.088], [.437, .001, -1.066], [.533, .043, -1.056],
      [.662, .61, -1.053], [.748, .81, -.938], [.808, 1.128, -.832],
      [.888, 1.18, -.79], [.978, .897, -.67], [.762, .292, -.669],
      [.55, .124, -.69], [.562, .48, -.44],
    ]);
    panel(pearl, [
      [.684, .154, -.539], [.925, .312, .39], [1.04, .584, .635],
      [1.16, .968, .05], [1.119, .943, -.526], [.894, .235, -.371],
      [.704, .233, -.711], [.615, .38, -.23],
    ]);
    // Recessed trapezoidal vents, visible from both front and side.
    panel(socket, [
      [.72, .223, -.713], [.935, .316, -.606], [1.047, .686, -.558],
      [.815, .586, -.706], [.856, .43, -.34],
    ]);
    panel(iron, [
      [.765, .289, -.716], [.914, .353, -.643], [.995, .615, -.612],
      [.842, .548, -.717], [.87, .428, -.488],
    ]);

    // Ear cowling in three pieces around the dark, forward-facing vulcan port.
    panel(white, [
      [.887, .593, -.762], [1.13, .705, -.754], [1.276, .902, -.735],
      [1.236, 1.389, -.704], [.923, 1.598, -.672], [.862, 1.764, -.219],
      [1.151, 1.56, .435], [1.262, .948, .344], [1.112, .678, .586],
      [.957, .492, .456], [.89, .95, -.334],
    ]);
    panel(socket, [
      [.887, .721, -.78], [1.16, .941, -.771], [1.137, 1.286, -.755],
      [.908, 1.421, -.728], [.955, 1.09, -.568],
    ]);
    panel(white, [
      [1.153, .915, -.789], [1.268, .903, -.75], [1.23, 1.373, -.732],
      [1.131, 1.314, -.775], [1.214, 1.144, -.575],
    ]);
    panel(white, [
      [.85, .598, -.824], [.868, .676, -.832], [1.164, .951, -.799],
      [1.265, .905, -.739], [1.112, .734, -.63], [.895, .633, -.648],
    ]);
    for (const [radius, depth, z, material] of [
      [.112, .125, -.766, iron], [.084, .05, -.831, pearl], [.064, .045, -.852, socket],
    ] as const) {
      part(shell, resources.cylinder(radius, radius, depth), material, [side * 1.003, 1.064, z], [Math.PI / 2, 0, 0]);
    }

    // Two rear panels with a narrow centre seam and a bevel over the nape.
    panel(white, [
      [.012, 1.79, .965], [.661, 1.66, .862], [.968, 1.476, .662],
      [1.11, 1.31, .45], [1.178, .91, .489], [.903, .953, .816],
      [.54, .877, .975], [.012, .859, 1.038], [.012, .596, .915],
      [.632, .619, .807], [.866, .46, .558], [1.021, .67, .39],
      [.012, 1.176, .518], [.46, 1.664, .431],
    ]);
    panel(pearl, [
      [.328, .629, .906], [.812, .66, .71], [.653, .327, .607],
      [.432, .276, .719], [.473, .452, .484],
    ]);

    // Each long blade has a high centre ridge and a separate short vertical fin.
    panel(gold, [
      [.582, 1.689, -.411], [.914, 1.623, -.334], [.719, 2.546, -.233],
      [.737, 1.86, -.531], [.729, 1.781, -.19],
    ]);
    panel(gold, [
      [.095, .833, -1.258], [.085, 1.526, -1.207],
      [.652, 1.657, -1.244], [.637, 1.232, -1.212],
      [1.824, 2.419, -.552], [.675, 1.374, -1.044],
      [.105, 1.187, -.979],
    ]);
  }
  solid(iron, mirrored([
    [.018, 1.609, .969], [.018, .861, 1.028], [.018, .598, .906], [.046, .902, .735],
  ]));

  // Ruby forehead armour locks over the joint between the V-fin blades.
  solid(red, mirrored([
    [.205, 2.009, -1.104], [.351, 1.653, -1.192],
    [.19, .99, -1.313], [.042, .701, -1.413], [.026, .703, -1.303],
    [.17, 1.959, -1.162], [.255, 1.658, -1.317],
    [.111, 1.11, -1.406], [0, .752, -1.46],
    [.203, 1.992, -.927], [.272, 1.586, -.983], [.14, .936, -1.109],
  ]));
  mergeArmor(shell, resources);
}
