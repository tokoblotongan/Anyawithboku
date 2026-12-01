import type { Box, Solid } from "./types";

export type SweepResult = {
  pos: { x: number; y: number };
  hitX: boolean;
  hitY: boolean;
  hitDirY: -1 | 0 | 1;
};

const SUBSTEP_M = 0.05;

export function overlaps(a: Box, b: Box): boolean {
  return (
    a.x < b.x + b.w && a.x + a.w > b.x &&
    a.y < b.y + b.h && a.y + a.h > b.y
  );
}

function hitsAny(box: Box, solids: readonly Solid[]): boolean {
  for (const s of solids) if (overlaps(box, s.box)) return true;
  return false;
}

function moveAxis(
  box: Box, delta: number, axis: "x" | "y", solids: readonly Solid[],
): { moved: number; hit: boolean } {
  if (delta === 0) return { moved: 0, hit: false };
  const sign = delta > 0 ? 1 : -1;
  const total = Math.abs(delta);
  let moved = 0;
  while (moved < total) {
    const step = Math.min(SUBSTEP_M, total - moved);
    const cand: Box = { ...box, [axis]: box[axis] + sign * step } as Box;
    if (hitsAny(cand, solids)) return { moved, hit: true };
    box[axis] = cand[axis] as number;
    moved += step;
  }
  return { moved, hit: false };
}

export function sweepBox(
  box: Box, dx: number, dy: number, solids: readonly Solid[],
): SweepResult {
  const work: Box = { ...box };
  const xRes = moveAxis(work, dx, "x", solids);
  const yRes = moveAxis(work, dy, "y", solids);
  let hitDirY: -1 | 0 | 1 = 0;
  if (yRes.hit) hitDirY = dy < 0 ? -1 : 1;
  return { pos: { x: work.x, y: work.y }, hitX: xRes.hit, hitY: yRes.hit, hitDirY };
}

export function headroom(box: Box, solids: readonly Solid[], maxUp: number): number {
  const probe: Box = { ...box };
  let free = 0;
  while (free < maxUp) {
    const step = Math.min(SUBSTEP_M, maxUp - free);
    probe.y += step;
    if (hitsAny(probe, solids)) return free;
    free += step;
  }
  return free;
}