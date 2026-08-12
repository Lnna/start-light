import type { ContourDef } from '../core/types';
import feather from '../../contents/contours/feather.json';

const ALL: ContourDef[] = [feather as ContourDef];

export const ContourCatalog = {
  listIds(): string[] {
    return ALL.map((c) => c.id);
  },
  get(id: string): ContourDef {
    const c = ALL.find((x) => x.id === id);
    if (!c) throw new Error(`contour not found: ${id}`);
    return c;
  },
  pickRandom(excludeId?: string): ContourDef {
    const pool = excludeId ? ALL.filter((c) => c.id !== excludeId) : ALL.slice();
    const list = pool.length > 0 ? pool : ALL;
    return list[Math.floor(Math.random() * list.length)];
  },
};