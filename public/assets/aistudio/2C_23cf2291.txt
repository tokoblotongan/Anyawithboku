import type { Level, Solid, Box } from "./types";

const NON_SOLID_KINDS = new Set([
  "sign_post", "footprints", "broken_cages", "drums",
  "crate_stack", "cage", "tower", "drain", "gate_panel",
]);

function propToSolid(prop: Level["props"][number]): Solid | null {
  if (NON_SOLID_KINDS.has(prop.kind)) return null;

  if (prop.kind === "truck" || prop.kind === "fence_gap") {
    const c = prop.crawlUnderClearance;
    if (c === undefined) return null;
    const h = prop.h - c;
    if (h <= 0) return null;
    const box: Box = { x: prop.x, y: prop.y + c, w: prop.w, h };
    return { id: prop.id, box, kind: "static" };
  }
  if (prop.kind === "crate") {
    return { id: prop.id, box: { x: prop.x, y: prop.y, w: prop.w, h: prop.h }, kind: "static" };
  }
  if (prop.kind === "door") {
    return { id: prop.id, box: { x: prop.x, y: prop.y, w: prop.w, h: prop.h }, kind: "door" };
  }
  if (prop.kind === "gate") {
    return { id: prop.id, box: { x: prop.x, y: prop.y, w: prop.w, h: prop.h }, kind: "gate" };
  }
  return null;
}

export function buildSolids(level: Level): Solid[] {
  const out: Solid[] = [];
  for (const p of level.platforms) {
    out.push({ id: p.id, box: { x: p.x, y: p.y, w: p.w, h: p.h }, kind: "static" });
  }
  for (const prop of level.props) {
    const s = propToSolid(prop);
    if (s) out.push(s);
  }
  return out;
}

export function isSolidActive(solid: Solid, openIds: ReadonlySet<string>): boolean {
  return !openIds.has(solid.id);
}