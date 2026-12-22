import { expect, it } from 'vitest';
import { parseQuality, QualityControl } from '../src/core/quality';

function feed(control: QualityControl, fps: number, seconds: number) {
  let changes = 0;
  for (let i = 0; i < fps * seconds; i++) if (control.sample(1 / fps)) changes++;
  return changes;
}

it('leaves fixed modes alone and reads older settings without opting in to adaptive quality', () => {
  expect(parseQuality(undefined)).toBe('medium');
  expect(parseQuality('unknown')).toBe('medium');
  expect(parseQuality('auto')).toBe('auto');
  for (const choice of ['medium', 'low'] as const) {
    const control = new QualityControl(choice);
    const before = control.preset;
    expect(feed(control, 15, 12) + feed(control, 120, 12)).toBe(0);
    expect(control.preset).toEqual(before);
  }
});

it('reduces shadows before resolution and delays recovery to avoid rapid oscillation', () => {
  const control = new QualityControl('auto');
  expect(feed(control, 20, 1)).toBe(0);
  control.resetWindow();
  expect(feed(control, 20, 1)).toBe(0);
  expect(feed(control, 20, 1)).toBe(1);
  expect(control.preset).toEqual({ shadows: 1024, pixelLimit: 1 });
  expect(feed(control, 20, 2)).toBe(1);
  expect(control.preset).toEqual({ shadows: 0, pixelLimit: 0.8 });
  expect(feed(control, 60, 9)).toBe(0);
  expect(feed(control, 50, 3)).toBe(0);
  expect(feed(control, 60, 10)).toBe(1);
  expect(control.preset.shadows).toBe(1024);
  expect(feed(control, 60, 10)).toBe(1);
  expect(control.preset.shadows).toBe(2048);
});
