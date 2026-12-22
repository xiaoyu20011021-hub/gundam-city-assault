import { expect, it, vi } from 'vitest';
import { GameUI, type HudState } from '../src/ui/ui';
import { cityDefinition } from '../src/content/maps/city';

function element() {
  return { hidden: false, textContent: '', style: { width: '', opacity: '' }, classList: { toggle: vi.fn() } };
}
function makeUI() {
  const nodes = new Map<string, ReturnType<typeof element>>();
  function el(id: string) {
    if (!nodes.has(id)) nodes.set(id, element());
    return nodes.get(id)!;
  }
  const ui: GameUI = Object.assign(Object.create(GameUI.prototype), {
    el, screen: 'playing', floating: [], markerPool: [], defeatTime: 0, hitTime: 0, flashTime: 0,
    remoteNoticeTime: 0, bannerTime: 0,
  });
  return { ui, el };
}

it('shows heat near the reticle only for energy weapons and prioritizes rocket warnings over tips', () => {
  const { ui, el } = makeUI();
  const beam = { health: 300, maxHealth: 320, altitude: 5, heat: 81, elapsed: 5, slot: 'ranged', melee: false,
    intermission: 0, rocketWarning: true, overheated: false } as HudState;
  ui.update(beam);
  expect(el('quick-controls').hidden).toBe(true);
  expect(el('toast').textContent).toContain('火箭警报');
  expect(el('aim-heat').hidden).toBe(false);
  expect(el('aim-heat').classList.toggle).toHaveBeenCalledWith('hot', true);
  expect(el('aim-heat-fill').style.width).toBe('81%');
  ui.update({ ...beam, rocketWarning: false, overheated: true });
  expect(el('quick-controls').hidden).toBe(false);
  expect(el('toast').textContent).toBe('');
  expect(el('aim-heat').classList.toggle).toHaveBeenCalledWith('overheated', true);
  for (const override of [{ magazine: 45 }, { melee: true }, { heat: 0 }]) {
    ui.update({ ...beam, ...override });
    expect(el('aim-heat').hidden).toBe(true);
  }
});

it('shows a longer kill confirmation than an ordinary hit and clears both on restart', () => {
  const { ui, el } = makeUI();
  ui.damaged(-10, 0, 12); ui.animate(0.05);
  expect(el('hitmarker').style.opacity).toBe('1');
  expect(el('defeat-marker').hidden).toBe(true);
  ui.defeated(); ui.animate(0.2);
  expect(el('hitmarker').style.opacity).toBe('0');
  expect(el('defeat-marker').hidden).toBe(false);
  ui.animate(0.4); expect(el('defeat-marker').hidden).toBe(true);
  ui.defeated(); ui.animate(0.01); ui.clear();
  expect(el('defeat-marker').hidden).toBe(true);
});

it('uses unclamped 3D radar range and distinguishes high, low and level contacts', () => {
  const { ui, el } = makeUI();
  const ctx = {
    clearRect() {}, beginPath() {}, closePath() {}, stroke() {}, fill() {}, save() {}, translate() {}, rotate() {}, restore() {},
    moveTo: vi.fn(), lineTo: vi.fn(), arc: vi.fn(),
  };
  Object.assign(ui, { radar: { getContext: () => ctx } });
  ui.drawRadar({ x: 0, z: 0, yaw: 0 }, [
    { x: 120, z: 0, dy: 50, elite: false },
    { x: -120, z: 0, dy: -50, elite: false },
    { x: 0, z: -150, dy: 5, elite: false },
  ]);
  expect(el('radar-range').textContent).toBe('最近 130 m');
  expect(ctx.moveTo).toHaveBeenCalledWith(146, 74);
  expect(ctx.moveTo).toHaveBeenCalledWith(10, 82);
  expect(ctx.arc).toHaveBeenCalledWith(78, 10, 3, 0, Math.PI * 2);
});

it('shows the selected camera distance on pause without changing the launch menu', () => {
  const overlay = { hidden: false, innerHTML: '', querySelector: () => null };
  const ui: GameUI = Object.assign(Object.create(GameUI.prototype), {
    pilot: 'gundam', sortieMode: 'standard', aiMode: 'classic', map: cityDefinition,
    root: { dataset: {} }, hud: { hidden: true }, overlay,
  });
  ui.setWideCamera(true); ui.show('menu');
  expect(overlay.innerHTML).not.toContain('wide-camera');
  ui.show('paused'); expect(overlay.innerHTML).toContain('value="wide" selected');
  ui.setWideCamera(false); ui.show('paused'); expect(overlay.innerHTML).toContain('value="standard" selected');
});

it('reuses the marker slot across targets and removes stale aim countdowns and ranges', () => {
  const node = { ...element(), className: '' }, caption = element(), fill = element();
  const ui: GameUI = Object.assign(Object.create(GameUI.prototype), { markerPool: [{ node, caption, fill }] });
  const enemy = { id: 'dom', x: 25, y: 30, health: 0.4, name: '大魔', elite: false, distance: 24.8 };
  ui.markers([enemy]);
  expect(caption.textContent).toBe('大魔 · 25m');
  expect(fill.style.width).toBe('40%');
  ui.markers([{ ...enemy, charging: true, aimRemaining: 0.23 }]);
  expect(caption.textContent).toBe('大魔 · 瞄准 0.3s');
  ui.markers([]); expect(node.hidden).toBe(true);
  ui.markers([{ ...enemy, id: 'funnel', name: 'FIN 01', remote: true, distance: undefined }]);
  expect(caption.textContent).toBe('FIN 01');
  expect(node.className).toBe('enemy-marker remote-marker');
  expect(node.hidden).toBe(false);
});
