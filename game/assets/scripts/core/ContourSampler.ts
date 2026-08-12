import type { ContourDef, Stardust, Vec2 } from './types';

function dist(a: Vec2, b: Vec2): number {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  return Math.hypot(dx, dy);
}

function mulberry32(seed: number): () => number {
  return () => {
    let t = (seed += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function sampleContour(def: ContourDef, seed = 1): Stardust[] {
  const path = def.path;
  if (path.length < 2) throw new Error('path too short');

  const segLens: number[] = [];
  let total = 0;
  for (let i = 0; i < path.length - 1; i++) {
    const len = dist(path[i], path[i + 1]);
    segLens.push(len);
    total += len;
  }
  if (total <= 0) throw new Error('path length zero');

  const rand = mulberry32(seed);
  const jitter = 0.012;
  const out: Stardust[] = [];
  const n = def.targetCount;

  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n;
    let along = t * total;
    let s = 0;
    let p: Vec2 = path[0];
    for (let k = 0; k < segLens.length; k++) {
      if (along <= segLens[k]) {
        const u = segLens[k] === 0 ? 0 : along / segLens[k];
        const a = path[k];
        const b = path[k + 1];
        p = { x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u };
        break;
      }
      along -= segLens[k];
      s++;
      p = path[Math.min(s, path.length - 1)];
    }
    out.push({
      id: i,
      collected: false,
      position: {
        x: p.x + (rand() - 0.5) * 2 * jitter,
        y: p.y + (rand() - 0.5) * 2 * jitter,
      },
    });
  }
  return out;
}