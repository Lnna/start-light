import type { Stardust, Vec2 } from './types';

export function tryAdsorb(
  stardust: Stardust[],
  strokePoint: Vec2,
  radius: number,
): number[] {
  const hit: number[] = [];
  const r2 = radius * radius;
  for (const d of stardust) {
    if (d.collected) continue;
    const dx = d.position.x - strokePoint.x;
    const dy = d.position.y - strokePoint.y;
    if (dx * dx + dy * dy <= r2) {
      d.collected = true;
      hit.push(d.id);
    }
  }
  return hit;
}