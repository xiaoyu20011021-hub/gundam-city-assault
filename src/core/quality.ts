export type Quality = 'medium' | 'low' | 'auto';

export function parseQuality(value: unknown): Quality {
  return value === 'auto' || value === 'low' ? value : 'medium';
}

const presets = {
  medium: { pixelLimit: 1.5, shadows: 2048 },
  balanced: { pixelLimit: 1, shadows: 1024 },
  low: { pixelLimit: 1, shadows: 0 },
  fast: { pixelLimit: 0.8, shadows: 0 },
  light: { pixelLimit: 0.65, shadows: 0 },
  minimum: { pixelLimit: 0.5, shadows: 0 },
};
const steps = [presets.medium, presets.balanced, presets.fast];
const denseSteps = [presets.balanced, presets.low, presets.fast, presets.light, presets.minimum];

/** Use consecutive visible frames, with a longer recovery than downgrade window. */
export class QualityControl {
  private step = 0;
  private slow = 0;
  private fast = 0;
  private seconds = 0;
  private frames = 0;

  private readonly levels;
  constructor(readonly mode: Quality, private readonly dense = false) {
    this.levels = dense ? denseSteps : steps;
    // Start busy maps without a shadow pass, including their selection screen.
    if (dense) this.step = 1;
  }

  get preset() {
    if (this.mode === 'auto') return this.levels[this.step];
    if (this.dense) return this.mode === 'medium' ? presets.balanced : presets.fast;
    return presets[this.mode];
  }

  resetWindow(): void { this.slow = this.fast = this.seconds = this.frames = 0; }

  sample(dt: number): boolean {
    if (this.mode !== 'auto' || dt <= 0) return false;
    this.frames++;
    this.seconds += dt;
    if (this.seconds < 1) return false;
    const fps = this.frames / this.seconds;
    this.frames = this.seconds = 0;
    // Reserve half resolution for devices that still cannot sustain 30 fps.
    const threshold = this.preset === presets.light ? 30 : 45;
    this.slow = fps < threshold ? this.slow + 1 : 0;
    this.fast = fps >= 57 ? this.fast + 1 : 0;
    if (this.slow >= 2 && this.step < this.levels.length - 1) this.step++;
    else if (this.fast >= 10 && this.step > 0) this.step--;
    else return false;
    this.resetWindow();
    return true;
  }
}
