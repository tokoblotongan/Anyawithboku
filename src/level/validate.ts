import type { Level } from './types';

function collectNonFiniteErrors(value: unknown, path: string, errors: string[]): void {
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) {
      errors.push(`Angka tidak hingga (non-finite) di ${path}: ${String(value)}`);
    }
    return;
  }
  if (Array.isArray(value)) {
    for (let i = 0; i < value.length; i += 1) {
      collectNonFiniteErrors(value[i], `${path}[${i}]`, errors);
    }
    return;
  }
  if (value !== null && typeof value === 'object') {
    const entries = Object.entries(value as Record<string, unknown>);
    for (const [key, child] of entries) {
      collectNonFiniteErrors(child, `${path}.${key}`, errors);
    }
  }
}

function checkUniqueIds(
  items: { id: string }[],
  arrayName: string,
  errors: string[],
): Set<string> {
  const seen = new Set<string>();
  for (let i = 0; i < items.length; i += 1) {
    const id = items[i].id;
    if (!id) {
      errors.push(`${arrayName}[${i}] memiliki id kosong`);
      continue;
    }
    if (seen.has(id)) {
      errors.push(`Duplikat id "${id}" di ${arrayName}`);
    }
    seen.add(id);
  }
  return seen;
}

export function validateLevel(level: Level): string[] {
  const errors: string[] = [];

  collectNonFiniteErrors(level, 'level', errors);

  const { bounds } = level;
  if (bounds.minX >= bounds.maxX) {
    errors.push(`bounds tidak valid: minX (${bounds.minX}) >= maxX (${bounds.maxX})`);
  }

  checkUniqueIds(level.segments, 'segments', errors);
  const platformIds = checkUniqueIds(level.platforms, 'platforms', errors);
  checkUniqueIds(level.hazards, 'hazards', errors);
  const propIds = checkUniqueIds(level.props, 'props', errors);
  checkUniqueIds(level.searchlights, 'searchlights', errors);
  checkUniqueIds(level.sentries, 'sentries', errors);
  checkUniqueIds(level.companions, 'companions', errors);
  checkUniqueIds(level.checkpoints, 'checkpoints', errors);
  checkUniqueIds(level.triggers, 'triggers', errors);
  checkUniqueIds(level.events, 'events', errors);

  for (const pid of propIds) {
    if (platformIds.has(pid)) {
      errors.push(`Konflik id lintas prop/platform: "${pid}"`);
    }
  }

  for (const plat of level.platforms) {
    if (plat.w <= 0 || plat.h <= 0) {
      errors.push(`platform "${plat.id}" memiliki ukuran tidak positif (${plat.w}x${plat.h})`);
    }
    if (plat.x < bounds.minX || plat.x + plat.w > bounds.maxX || plat.y < bounds.killY) {
      errors.push(
        `platform "${plat.id}" di luar bounds [${bounds.minX}..${bounds.maxX}, y>=${bounds.killY}]: x=${plat.x}, w=${plat.w}, y=${plat.y}`,
      );
    }
  }

  for (const prop of level.props) {
    if (prop.w <= 0 || prop.h <= 0) {
      errors.push(`prop "${prop.id}" memiliki ukuran tidak positif (${prop.w}x${prop.h})`);
    }
    if (prop.x < bounds.minX || prop.x + prop.w > bounds.maxX || prop.y < bounds.killY) {
      errors.push(
        `prop "${prop.id}" di luar bounds [${bounds.minX}..${bounds.maxX}, y>=${bounds.killY}]: x=${prop.x}, w=${prop.w}, y=${prop.y}`,
      );
    }
  }

  if (level.segments.length === 0) {
    errors.push('segments kosong; harus mencakup 0 sampai 180');
  } else {
    if (level.segments[0].x0 !== 0) {
      errors.push(`segments[0].x0 (${level.segments[0].x0}) harus 0`);
    }
    for (let i = 0; i < level.segments.length; i += 1) {
      const seg = level.segments[i];
      if (seg.x1 <= seg.x0) {
        errors.push(`segment "${seg.id}" memiliki x1 (${seg.x1}) <= x0 (${seg.x0})`);
      }
      if (i > 0) {
        const prev = level.segments[i - 1];
        if (seg.x0 !== prev.x1) {
          errors.push(`celah/tumpang tindih segment antara "${prev.id}" (x1=${prev.x1}) dan "${seg.id}" (x0=${seg.x0})`);
        }
      }
    }
    const last = level.segments[level.segments.length - 1];
    if (last.x1 !== 180) {
      errors.push(`segments terakhir "${last.id}".x1 (${last.x1}) harus 180`);
    }
  }

  for (const cp of level.checkpoints) {
    if (cp.x < bounds.minX || cp.x > bounds.maxX || cp.y < bounds.killY) {
      errors.push(
        `checkpoint "${cp.id}" di luar bounds [${bounds.minX}..${bounds.maxX}, y>=${bounds.killY}]: (${cp.x}, ${cp.y})`,
      );
    }
  }

  for (const ev of level.events) {
    if (ev.on.startsWith('interact:')) {
      const targetPropId = ev.on.slice('interact:'.length);
      if (!propIds.has(targetPropId)) {
        errors.push(`event "${ev.id}" merujuk prop interact yang tidak ada: "${targetPropId}"`);
      }
    }
  }

  for (const comp of level.companions) {
    if (!propIds.has(comp.cageProp)) {
      errors.push(`companion "${comp.id}" merujuk cageProp yang tidak ada: "${comp.cageProp}"`);
    }
  }

  return errors;
}
