import { CanvasTexture, InstancedMesh, Matrix4, MeshBasicMaterial, PlaneGeometry, SRGBColorSpace, Vector3, type Group } from 'three';
import type { Batch } from './batch';
import { EAST_APRON, WEST_YARD } from './layout';
import type { Materials } from './materials';

const quarter = Math.PI / 2;

// Two rooftop cranes share a trussed runway above the split towers beyond the east perimeter.
// Local X spans the street, local +Z faces the approaching player.
function cargoGantry(b: Batch, m: Materials) {
  b.frame(518, 0, 0, -quarter, () => {
    for (const [x, roof, peak, tip] of [[-34, 74, 206, 88], [35, 58, 166, -74]]) {
      const side = Math.sign(x);
      b.box(m.armor, x, roof, 0, 26, 6, 38);
      for (const z of [-12, 12]) {
        b.beam(m.ochre, new Vector3(x + side * 9, roof, z), new Vector3(x, peak, z), 5, 5);
        b.beam(m.silver, new Vector3(x - side * 10, roof, z), new Vector3(x, peak, z), 3, 4);
        for (let i = 0; i < 5; i++) {
          const y = roof + i * 12;
          b.beam(m.armor, new Vector3(x - side * 8, y, z), new Vector3(x + side * 6, y + 12, z), 2);
        }
        b.beam(m.silver, new Vector3(x, peak, z), new Vector3(tip, peak - 53, z), 1.4);
        b.beam(m.silver, new Vector3(x, peak, z), new Vector3(x + side * 39, peak - 53, z), 1.4);
      }
      b.box(m.ochre, x, peak, 0, 8, 5, 30);
      b.box(m.redLight, x, peak + 4, 0, 3, 3, 3);
      const end = x + side * 42, length = Math.abs(end - tip), mid = (end + tip) / 2, y = peak - 53;
      b.box(m.ochre, mid, y, 0, length, 5, 27);
      b.box(m.silver, mid, y + 9, 0, length, 2, 25);
      for (let i = 0; i < 14; i++) {
        const start = end - side * length * i / 14;
        b.beam(m.ochre, new Vector3(start, y + (i % 2) * 9, 12),
          new Vector3(start - side * length / 14, y + (1 - i % 2) * 9, 12), 2.5);
      }
      b.box(m.armor, end - side * 8, y - 6, 0, 19, 14, 29);
      b.box(m.warning, tip, y + 2, 0, 4, 11, 28);
      b.box(m.white, x - side * 10, y - 5, 8, 16, 12, 15);
      b.box(m.glass, x - side * 10, y - 5, 16, 15, 6, 2);
      b.box(m.warm, x - side * 10, y - 5, 17.2, 12, 1.6, 1);
    }
    // Hoist and empty spreader hang above the clear centre lane.
    b.box(m.dark, 0, 109, 0, 21, 8, 28);
    for (const x of [-8, 8]) for (const z of [-8, 8]) {
      b.box(m.silver, x, 81, z, 1, 50, 1);
      b.box(m.ochre, x, 53, z, 4, 10, 4);
      b.box(m.warning, x, 48, z, 3, 2, 3);
    }
    b.box(m.ochre, 0, 56, 0, 24, 5, 21);
    b.box(m.dark, 0, 56, 10.8, 15, 3, 1);
  });
}

// The induction coil is hollow. Individual winding packs and cooling fins outline
// the opening against the crater, with a gap underneath for the industrial road.
function inductionFurnace(b: Batch, m: Materials) {
  b.frame(-514, 0, 0, quarter, () => {
    for (const s of [-1, 1]) {
      b.box(m.dark, s * 47, 7, 0, 31, 14, 42);
      b.beam(m.armor, new Vector3(s * 47, 10, 0), new Vector3(s * 73, 117, 0), 18, 27);
      b.beam(m.silver, new Vector3(s * 38, 10, 0), new Vector3(s * 61, 85, 0), 6, 35);
      b.box(m.white, s * 72, 117, 0, 24, 32, 38);
      b.box(m.teal, s * 72, 117, 19.5, 7, 22, 1.3);
    }
    const count = 32, step = 2 * Math.PI / count;
    for (let i = 0; i < count; i++) {
      const a = i * step;
      const segment = (radius: number, depth: number, size: number, thick: number, width: number, mat: Materials['armor'] | Materials['teal']) =>
        b.add('box', mat, radius * Math.cos(a), 117 + radius * Math.sin(a), depth, size, thick, width, 0, a);
      segment(66, 0, 16, 13.3, 24, m.dark);
      segment(57, 0, 4, 11.5, 27, m.silver);
      segment(54, 5, 2, 9.9, 19, m.teal);
      segment(68, 0, 17, 10.5, 31, i % 4 === 0 ? m.white : m.armor);
      if (i % 4 === 0) {
        segment(80, 0, 10, 8, 21, m.silver);
        segment(84, 0, 3, 5, 23, m.teal);
      } else segment(65, 16, 5, 8, 1.4, m.teal);
    }
  });
}

// Each district uses one instanced enamel sign for all its walls.
function wayfinding(port: boolean, count: number) {
  const canvas = document.createElement('canvas');
  canvas.width = 768; canvas.height = 320;
  const c = canvas.getContext('2d')!, accent = port ? '#ffab4d' : '#89e4f7';
  c.fillStyle = '#121f29'; c.fillRect(0, 0, 768, 320);
  c.fillStyle = accent; c.fillRect(10, 10, 270, 300);
  c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillStyle = '#121f29'; c.font = '900 210px monospace';
  c.fillText(port ? '03' : '07', 145, 174, 243);
  c.fillStyle = accent;
  if (port) {
    c.beginPath(); c.moveTo(523, 26); c.lineTo(624, 150); c.lineTo(523, 114);
    c.lineTo(422, 150); c.closePath(); c.fill();
  } else {
    c.lineWidth = 26; c.beginPath(); c.arc(523, 91, 51, 0, Math.PI * 2); c.stroke();
    c.fillRect(505, 73, 36, 36);
  }
  c.fillStyle = '#eff5f1'; c.font = '900 106px sans-serif';
  c.fillText(port ? 'PORT' : 'FOUNDRY', 523, 246, 434);
  const map = new CanvasTexture(canvas); map.colorSpace = SRGBColorSpace; map.anisotropy = 4;
  const panels = new InstancedMesh(new PlaneGeometry(18, 7.5), new MeshBasicMaterial({ map, toneMapped: false }), count);
  panels.name = port ? 'PORT 03' : 'FOUNDRY 07';
  return panels;
}

type Wall = [x: number, z: number, angle: number, radius: number];

function serviceBays(root: Group, b: Batch, m: Materials, port: boolean, walls: Wall[]) {
  const signs = wayfinding(port, walls.length);
  const accent = port ? m.ochre : m.silver, lamp = port ? m.warning : m.teal;
  walls.forEach(([x, z, angle, radius], i) => {
    const face = radius + 2.1;
    signs.setMatrixAt(i, new Matrix4().makeRotationY(angle).setPosition(
      x + Math.sin(angle) * face, 28, z + Math.cos(angle) * face));
    b.frame(x, 0, z, angle, () => {
      // Sink the backing through the corner chamfers, keeping trim within the plinth.
      b.box(m.dark, 0, 28, radius - 2, 19.6, 44, 6);
      b.box(m.armor, 0, 28, radius + 1.4, 19, 8.8, 1.1);
      for (const s of [-1, 1]) {
        b.box(accent, s * 9.6, 16, radius, 1.8, 20, 4.8);
        b.box(lamp, s * 9.6, 18, radius + 2.6, .65, 11, .5);
        b.beam(accent, new Vector3(s * 9.6, 32, radius), new Vector3(s * 6, 45, radius), 2.1, 4.5);
      }
      if (port) {
        for (const s of [-1, 1]) {
          b.box(m.armor, s * 4.25, 14, radius + 1.3, 8, 15, .75);
          for (let j = 0; j < 4; j++) b.box(m.silver, s * 4.25, 9 + j * 3.4, radius + 1.8, 7.2, .45, .4);
          b.box(m.ochre, s * 3.3, 41, radius + 1.4, 5, 15, 1);
          b.beam(m.warning, new Vector3(0, 45, radius + 2), new Vector3(s * 4.6, 40, radius + 2), 1.5);
        }
        b.box(m.warm, 0, 22.5, radius + 1.7, 14, .9, 1);
        b.box(m.silver, 0, 49, radius, 20, 2, 5);
      } else {
        // A pressure hatch and a bank of heat exchanger plates.
        for (const [diameter, offset, material] of [[16, 1.1, m.silver], [13, 1.6, m.dark], [8, 2, m.armor]] as const)
          b.add('octagon', material, 0, 14.8, radius + offset, diameter, .8, diameter, 0, 0, quarter);
        for (let j = 0; j < 8; j++) {
          const a = j * Math.PI / 4;
          b.add('box', m.teal, 5.1 * Math.cos(a), 14.8 + 5.1 * Math.sin(a), radius + 2.2, 1.3, 2.5, .5, 0, a);
        }
        for (let j = 0; j < 6; j++) {
          const y = 34 + j * 2.8;
          b.box(m.teal, 0, y, radius + 1.1, 10, .85, .5);
          b.box(m.armor, 0, y + 1, radius + 1.5, 11, 1.1, 2.2);
        }
      }
    });
  });
  signs.computeBoundingSphere(); root.add(signs);
}

function yardFloors(b: Batch, m: Materials) {
  // Split freight elevator with recessed tracks, stopping short of the painted avenue.
  b.frame(EAST_APRON.x, 0, EAST_APRON.z - 5, 0, () => {
    b.add('chamfer', m.dark, 0, .06, 0, 48, .2, 40);
    for (const s of [-1, 1]) {
      b.box(m.armor, s * 8.4, .18, 0, 16.3, .12, 33);
      b.box(m.ochre, s * 15.7, .28, 0, 1.5, .1, 33);
      for (let j = -3; j <= 3; j++) {
        b.box(m.silver, s * 8, .29, j * 4.5, 12, .1, .45);
        b.box(m.warning, s * 19.3, .23, j * 4.5, 2.6, .18, .86, s * -.55);
      }
      b.box(m.line, 0, .25, s * 18.1, 29, .2, 1);
    }
  });
  for (const s of [-1, 1]) b.frame(WEST_YARD.x, 0, WEST_YARD.z + s * 40, 0, () => {
    b.add('octagon', m.armor, 0, .06, 0, 43, .2, 43);
    b.add('octagon', m.dark, 0, .2, 0, 38, .13, 38);
    b.add('octagon', m.silver, 0, .29, 0, 19, .1, 19);
    for (let i = 0; i < 16; i++) b.frame(0, 0, 0, i * Math.PI / 8, () => {
      b.box(m.armor, 0, .32, 13, 3.6, .12, 6);
      b.box(m.teal, 0, .32, 16.8, 3.7, .14, .8);
    });
  });
}

export function addDistricts(root: Group, b: Batch, m: Materials): void {
  cargoGantry(b, m);
  inductionFurnace(b, m);
  serviceBays(root, b, m, true, [
    [104, -34, quarter, 14.5], [173, -103, 0, 17],
    [242, -34, -quarter, 14.5], [242, 35, Math.PI, 14],
  ]);
  serviceBays(root, b, m, false, [
    [-172, 35, quarter, 14.5], [-172, -34, -quarter, 14.5],
    [-310, -34, quarter, 14.5], [-241, 104, Math.PI, 17],
  ]);
  yardFloors(b, m);
}
