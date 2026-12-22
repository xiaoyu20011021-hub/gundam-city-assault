import { CanvasTexture, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, SRGBColorSpace, type Group } from 'three';
import type { Batch } from './batch';
import { SOUTH_PAD } from './layout';
import type { Materials } from './materials';

const TAU = Math.PI * 2;
const ice = '#89e4f7', amber = '#ffab4d', ivory = '#edf0e7', ink = '#121f29';
type Pen = CanvasRenderingContext2D;

function paint(width: number, height: number, draw: (c: Pen) => void) {
  const canvas = document.createElement('canvas');
  canvas.width = width; canvas.height = height;
  draw(canvas.getContext('2d')!);
  const map = new CanvasTexture(canvas);
  map.colorSpace = SRGBColorSpace; map.anisotropy = 8;
  return map;
}

function polygon(c: Pen, color: string, ...points: number[]) {
  c.fillStyle = color;
  c.beginPath(); c.moveTo(points[0], points[1]);
  for (let i = 2; i < points.length; i += 2) c.lineTo(points[i], points[i + 1]);
  c.closePath(); c.fill('evenodd');
}

// The same cut-corner stencil is used on the deck and the two traffic pylons.
function code(c: Pen, last: 3 | 4 | 7, color: string, x: number, y: number, w: number, h: number) {
  c.save(); c.translate(x - w / 2, y - h / 2); c.scale(w / 17, h / 10);
  polygon(c, color, 0,1.5, 1.5,0, 6.5,0, 8,1.5, 8,8.5, 6.5,10, 1.5,10, 0,8.5,
    0,1.5, 2.3,2.6, 2.3,7.4, 2.9,8, 5.1,8, 5.7,7.4, 5.7,2.6, 5.1,2, 2.9,2, 2.3,2.6);
  c.translate(9, 0);
  if (last === 4) polygon(c, color, 0,6, 3.3,0, 5.7,0, 2.4,6, 5,6, 5,3.3, 7.2,3.3, 7.2,6, 8,6, 8,8, 7.2,8, 7.2,10, 5,10, 5,8, 0,8);
  if (last === 7) polygon(c, color, 0,0, 8,0, 8,2, 4,10, 1.3,10, 5.4,2, 0,2);
  if (last === 3) polygon(c, color, 0,0, 6.5,0, 8,1.5, 8,4, 7,5, 8,6, 8,8.5, 6.5,10, 0,10, 0,8, 5.1,8, 5.7,7.4, 5.7,6.5, 5.2,6, 1.8,6, 1.8,4, 5.2,4, 5.7,3.5, 5.7,2.6, 5.1,2, 0,2);
  c.restore();
}

function deck(c: Pen) {
  // Canvas units match the local building grid, with north at the top.
  c.translate(660, 1020); c.scale(10, 10);
  c.fillStyle = '#212d37'; c.fillRect(-66, -102, 132, 204);
  for (let x = -66; x < 66; x += 11) for (let y = -102; y < 102; y += 12) {
    c.fillStyle = (x / 11 + (y + 102) / 12) % 3 === 0 ? '#64707a' : '#596772';
    c.fillRect(x + .08, y + .08, 10.84, 11.84);
    c.fillStyle = '#394550'; c.fillRect(x + .6, y + .6, 1.5, .25);
  }
  c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillStyle = '#35434e'; c.fillRect(-18, -102, 36, 204);
  for (const side of [-1, 1]) {
    const stripe = side < 0 ? ice : amber;
    c.save(); c.scale(side, 1);
    for (const y of [-42, 27]) {
      c.fillStyle = '#303d46'; c.fillRect(29, y - 6, 37, 12);
      c.fillStyle = stripe; c.fillRect(32, y - 5.4, 34, .45); c.fillRect(32, y + 5, 34, .45);
      for (let x = 43; x < 62; x += 6) polygon(c, stripe, x,-3+y, x+3,y, x,3+y, x-2,3+y, x+1,y, x-2,-3+y);
    }
    c.fillStyle = ink; c.fillRect(12, -102, 4, 204);
    c.fillStyle = ivory; c.fillRect(10.5, -102, .55, 204);
    c.fillStyle = stripe; c.fillRect(17, -102, .65, 204);
    for (let y = -99; y < 100; y += 6) c.fillRect(13.6, y, .8, 3);
    c.restore();
  }
  for (let i = 0; i < 2; i++) {
    c.save(); c.rotate(i * Math.PI);
    for (let y = -95; y < -54; y += 12) polygon(c, ivory, -6,y+4, 0,y, 6,y+4, 6,y+6, 0,y+2, -6,y+6);
    for (let x = -24; x < 25; x += 3) polygon(c, amber, x,-51, x+1.4,-51, x-.4,-48, x-1.8,-48);
    c.restore();
  }
  function band(r: number, width: number, color: string, start = 0, end = TAU) {
    c.strokeStyle = color; c.lineWidth = width;
    c.beginPath(); c.arc(0, 0, r, start, end); c.stroke();
  }
  band(24, 48, ink);
  band(42, 7, '#4b5b68'); band(19, 38, '#42515e');
  band(47, .4, ivory); band(38.4, .7, amber); band(34, .25, '#9daab1');
  band(10, 20, '#263644'); band(16, .24, '#536779'); band(8, .18, '#536779');
  for (let i = 0; i < 16; i++) {
    const a = i * TAU / 16;
    band(42, 4.5, i % 4 === 0 ? '#bd7834' : '#89959e', a + .025, a + .37);
    band(36, 1.25, ivory, a + .012, a + .38);
    band(20, 1.4, i % 4 === 0 ? amber : ivory, a + .025, a + .37);
    c.save(); c.rotate(a);
    c.fillStyle = ink; c.fillRect(20.9, -.08, 13, .16); c.fillRect(8, -.07, 11, .14);
    c.fillStyle = ivory;
    for (let k = 0; k < 6; k++) {
      c.fillRect(30, -.12, k === 0 ? 3.7 : 1.2, k === 0 ? .5 : .24);
      c.rotate(TAU / 96);
    }
    c.restore();
  }
  // Longitudinal stretch keeps the runway number readable from the chase camera.
  polygon(c, '#263644', 10,-15, 12,-17, 26,-17, 30,-13, 30,8, 28,10, 12,10, 10,8);
  code(c, 4, ivory, 20, -6, 16, 18);
  c.fillStyle = ink; c.fillRect(12, 4, 16, 4.5);
  c.font = 'bold 3.6px monospace'; c.fillStyle = amber; c.fillText('SELENE', 20, 6.4);
  for (const z of [-13, 13]) {
    c.save(); c.translate(0, z); if (z > 0) c.rotate(Math.PI);
    polygon(c, amber, -5,2, 0,-3, 5,2, 0,-.4);
    c.restore();
  }
}

function trafficPylon(root: Group, b: Batch, m: Materials, east: boolean) {
  const side = east ? 1 : -1, x = east ? 35 : -34;
  const color = east ? amber : ice, lamp = east ? m.warning : m.teal;
  const map = paint(384, 576, c => {
    c.fillStyle = ink; c.fillRect(0, 0, 384, 576);
    c.fillStyle = color; c.fillRect(0, 0, 384, 88);
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = ink;
    c.font = '900 64px sans-serif'; c.fillText(east ? 'PORT' : 'FOUNDRY', 192, 48, 348);
    code(c, east ? 3 : 7, color, 192, 238, 340, 224);
    c.translate(192, 460); c.scale(side, 1);
    for (const p of [-110, 6]) polygon(c, ivory, p,-65, p+66,-65, p+134,0, p+66,65, p,65, p+68,0);
  });
  const sign = new Mesh(new PlaneGeometry(20, 30), new MeshBasicMaterial({ map, toneMapped: false }));
  sign.position.set(x, 43, 51.6); root.add(sign);
  // Recessed louvres, service rails and lit cowls sit on the existing tower faces.
  b.frame(x, 0, 49, 0, () => {
    b.box(m.dark, 0, 43, .3, 22, 35, 4);
    b.box(m.armor, 0, 14, .2, 18, 18, 3.8);
    for (let y = 8; y <= 21; y += 2) b.box(m.dark, 0, y, 2.15, 15, 1.25, .45);
    for (const s of [-1, 1]) {
      b.box(m.silver, s * 10.6, 43, 2.3, 1, 33, 1.5);
      b.box(m.dark, s * 8.25, 13, 2.1, 1, 18, .8);
      b.box(lamp, s * 8.25, 14, 2.6, .5, 11, .3);
      b.box(m.dark, s * 7, 82, -.7, 2.5, 44, 3.2);
      b.box(lamp, s * 7, 80, 1, 1, 37, .5);
      for (const y of [26, 60]) b.add('box', m.silver, s * 10, y, 1, 2, 9, 3, 0, s * (y === 26 ? -.78 : .78));
    }
    for (const y of [25, 61]) {
      b.box(m.armor, 0, y, .8, 25, 3.5, 5);
      b.box(lamp, 0, y, 3.4, 18, 1, .4);
    }
  });
}

export function addLaunchPlaza(root: Group, b: Batch, m: Materials): void {
  const floor = new Mesh(new PlaneGeometry(132, 204), new MeshStandardMaterial({
    map: paint(1320, 2040, deck), roughness: .86, metalness: .16,
  }));
  floor.name = 'Selene / launch deck 04';
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(SOUTH_PAD.x, .5, SOUTH_PAD.z); floor.receiveShadow = true; root.add(floor);
  b.frame(SOUTH_PAD.x, 0, SOUTH_PAD.z, 0, () => {
    b.box(m.armor, 0, .21, 0, 132, .42, 204);
    for (let i = 0; i < 16; i++) b.frame(0, 0, 0, i * TAU / 16, () => {
      b.box(m.dark, 0, .54, 42, 3.4, .14, 7);
      b.box(m.silver, 0, .63, 42, 2.4, .12, 5.5);
      b.box(i % 4 === 0 ? m.warning : m.teal, 0, .74, 42, 1.4, .16, 4);
      if (i >= 3 && i <= 6) return; // Leave the deck number clear.
      b.box(m.dark, 0, .53, 20, 2.7, .12, 3);
      b.box(m.warm, 0, .62, 20, 1.9, .12, 1);
    });
    for (const side of [-1, 1]) {
      const lamp = side < 0 ? m.teal : m.warning;
      for (const z of [-1, 1]) {
        b.box(m.silver, side * 12.3, .56, z * 74, .5, .16, 55);
        for (let d = 52; d < 102; d += 12) b.box(lamp, side * 14, .61, z * d, 1.5, .24, 4.5);
      }
      for (let z = -96; z <= 96; z += 12) {
        if (Math.abs(z + 42) < 10 || Math.abs(z - 27) < 10) continue;
        b.box(m.dark, side * 58, .52, z, 5, .15, 11);
        b.box(m.armor, side * 58, .6, z, 4, .15, 9);
        b.box(lamp, side * 56.6, .74, z, .7, .2, 6);
      }
    }
  });
  trafficPylon(root, b, m, false);
  trafficPylon(root, b, m, true);
}
