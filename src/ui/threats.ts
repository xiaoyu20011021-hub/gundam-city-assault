import type { Point3 } from '../gameplay/combat';
import './threats.css';

export interface Threat {
  position: Point3;
  // A visible launcher already has a countdown over the model.
  visible?: boolean;
  charge: number;
  tracking: boolean;
}

/** Heading relative to the pilot. Forward is up, clockwise points right. */
export function bearing(player: Point3, yaw: number, source: Point3): number {
  const dx = source.x - player.x, dz = source.z - player.z;
  return Math.atan2(dx, -dz) + yaw;
}

export class ThreatDisplay {
  private readonly arrows: HTMLElement[];
  private readonly hit: HTMLElement;
  private warning = false;
  private hitBearing?: number;
  private fadeTime = 0;

  constructor(hud: HTMLElement) {
    this.arrows = [0, 1].map(() => {
      const node = document.createElement('div');
      node.className = 'rocket-bearing';
      node.hidden = true;
      node.setAttribute('aria-hidden', 'true');
      hud.append(node);
      return node;
    });
    this.hit = document.createElement('div');
    this.hit.className = 'incoming-hit';
    this.hit.hidden = true;
    hud.append(this.hit);
  }

  damage(source: Point3, player: Point3): void {
    // Freeze the world bearing at impact. Moving past the hit point must not
    // make the indicator flip to the other side of the reticle.
    this.hitBearing = bearing(player, 0, source);
    this.fadeTime = 0.55;
  }

  animate(dt: number, yaw: number): void {
    if (this.hitBearing === undefined) return;
    this.fadeTime -= dt;
    this.hit.hidden = this.fadeTime <= 0;
    if (this.hit.hidden) { this.hitBearing = undefined; return; }
    this.hit.style.transform = `rotate(${this.hitBearing + yaw}rad)`;
    this.hit.style.opacity = String(Math.min(1, this.fadeTime * 4));
  }

  /** Play a single warning per continuous group, including the transition to tracking. */
  update(position: Point3, yaw: number, threats: Threat[]): boolean {
    const alert = !this.warning && threats.length > 0;
    this.warning = threats.length > 0;
    const directions = threats.filter(t => !t.visible).slice(0, this.arrows.length);
    this.arrows.forEach((node, i) => {
      const threat = directions[i];
      node.hidden = !threat;
      if (!threat) return;
      const angle = bearing(position, yaw, threat.position);
      const x = Math.sin(angle), y = -Math.cos(angle);
      // Inset the second warning when two launchers share the same bearing.
      const near = i > 0 && Math.cos(angle - bearing(position, yaw, directions[0].position)) > 0.96;
      const radius = near ? 0.78 : 1;
      node.style.left = `calc(50% + ${x * radius * 29}vw)`;
      node.style.top = `calc(50% + ${y * radius * 25}vh)`;
      node.style.transform = `translate(-50%, -50%) rotate(${angle}rad)`;
      node.style.setProperty('--charge', `${threat.charge * 100}%`);
      node.classList.toggle('tracking', threat.tracking);
    });
    return alert;
  }

  clear(): void {
    this.hitBearing = undefined;
    this.hit.hidden = true;
    this.warning = false;
    for (const node of this.arrows) node.hidden = true;
  }
}
