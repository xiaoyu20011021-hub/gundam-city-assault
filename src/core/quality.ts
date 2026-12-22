export type Quality = 'medium' | 'low' | 'auto';

export function parseQuality(value: unknown): Quality {
  return value === 'auto' || value === 'low' ? value : 'medium';
}

const presets = {
  medium: { pixelLimit: 1.5, shadows: 2048 },
  balanced: { pixelLimit: 1, shadows: 1024 },
  low: { pixelLimit: 1, shadows: 0 },
  fast: { pixelLimit: 0.8, shadows: 0 },
};
const steps = [presets.medium, presets.balanced, presets.fast];

/** Use consecutive active-play samples, with a longer recovery than downgrade window. */
export class QualityControl {
  private step = 0;
  private slow = 0;
  private fast = 0;
  private seconds = 0;
  private frames = 0;

  constructor(readonly mode: Quality) {}

  get preset() { return this.mode === 'auto' ? steps[this.step] : presets[this.mode]; }

  resetWindow(): void { this.slow = this.fast = this.seconds = this.frames = 0; }

  sample(dt: number): boolean {
    if (this.mode !== 'auto' || dt <= 0) return false;
    this.frames++;
    this.seconds += dt;
    if (this.seconds < 1) return false;
    const fps = this.frames / this.seconds;
    this.frames = this.seconds = 0;
    this.slow = fps < 45 ? this.slow + 1 : 0;
    this.fast = fps >= 57 ? this.fast + 1 : 0;
    if (this.slow >= 2 && this.step < steps.length - 1) this.step++;
    else if (this.fast >= 10 && this.step > 0) this.step--;
    else return false;
    this.resetWindow();
    return true;
  }
}
