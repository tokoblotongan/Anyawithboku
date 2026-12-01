import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { buildSolids } from '../src/sim/solids';
import type { Level } from '../src/sim/types';

const levelPath = resolve(process.cwd(), 'public/levels/lv1.json');
const level = JSON.parse(readFileSync(levelPath, 'utf8')) as Level;
const solids = buildSolids(level);

for (const s of solids) {
  console.log(
    `${s.id} | kind=${s.kind} | box={x:${s.box.x}, y:${s.box.y}, w:${s.box.w}, h:${s.box.h}}`,
  );
}
console.log(`TOTAL=${solids.length}`);
