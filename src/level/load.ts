import type { Level } from './types';
import { validateLevel } from './validate';

export type LoadedLevelResult = {
  level: Level;
  errors: string[];
};

export async function loadLevel(url = '/levels/lv1.json'): Promise<LoadedLevelResult> {
  const response = await fetch(url);
  if (!response.ok) {
    const msg = `Gagal memuat level dari ${url}: HTTP ${response.status} ${response.statusText}`;
    console.error(msg);
    throw new Error(msg);
  }

  const level = (await response.json()) as Level;
  const errors = validateLevel(level);
  if (errors.length > 0) {
    console.error(`Validasi level "${level.id}" gagal (${errors.length} galat):`, errors);
    throw new LevelValidationError(errors);
  }

  return { level, errors };
}

export class LevelValidationError extends Error {
  readonly errors: string[];

  constructor(errors: string[]) {
    super(`Validasi level gagal dengan ${errors.length} galat`);
    this.name = 'LevelValidationError';
    this.errors = errors;
  }
}
