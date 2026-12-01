import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { buildSolids } from "../../src/sim/solids";
import type { Level, Solid } from "../../src/sim/types";

function loadLv1(): Level {
  const path = resolve(process.cwd(), "public/levels/lv1.json");
  const raw = readFileSync(path, "utf8");
  return JSON.parse(raw) as Level;
}

function find(solids: Solid[], id: string): Solid | undefined {
  return solids.find((s) => s.id === id);
}

describe("lv1 data — solids dari JSON asli", () => {
  const lv = loadLv1();
  const solids = buildSolids(lv);

  it("truck1 padat hanya di atas clearance 0.55", () => {
    const s = find(solids, "truck1");
    expect(s).toBeDefined();
    const truck = lv.props.find((p) => p.id === "truck1")!;
    const c = truck.crawlUnderClearance!;
    expect(s!.box.y).toBeCloseTo(truck.y + c, 6);
    expect(s!.box.h).toBeCloseTo(truck.h - c, 6);
    expect(s!.box.x).toBe(truck.x);
    expect(s!.box.w).toBe(truck.w);
  });

  it("fence1 padat hanya di atas clearance 0.6", () => {
    const s = find(solids, "fence1");
    expect(s).toBeDefined();
    const fence = lv.props.find((p) => p.id === "fence1")!;
    const c = fence.crawlUnderClearance!;
    expect(s!.box.y).toBeCloseTo(fence.y + c, 6);
    expect(s!.box.h).toBeCloseTo(fence.h - c, 6);
  });

  it("tower1, drums1, drums2, logistik1, cage_dog, drain1 tidak menghasilkan solid", () => {
    for (const id of ["tower1", "drums1", "drums2", "logistik1", "cage_dog", "drain1"]) {
      expect(find(solids, id)).toBeUndefined();
    }
  });

  it("platforms padat penuh", () => {
    for (const p of lv.platforms) {
      const s = find(solids, p.id);
      expect(s).toBeDefined();
      expect(s!.box).toEqual({ x: p.x, y: p.y, w: p.w, h: p.h });
      expect(s!.kind).toBe("static");
    }
  });

  it("crate1 padat penuh, door_e dan gate1 kind-nya sesuai", () => {
    const crate = lv.props.find((p) => p.id === "crate1")!;
    const cs = find(solids, "crate1")!;
    expect(cs.box).toEqual({ x: crate.x, y: crate.y, w: crate.w, h: crate.h });
    expect(find(solids, "door_e")!.kind).toBe("door");
    expect(find(solids, "gate1")!.kind).toBe("gate");
  });

  it("jumlah solid (dihitung dari data lv1)", () => {
    // computed: (diisi Gemini setelah menjalankan; jangan dikarang)
    const platformCount = lv.platforms.length;
    const expectedProps = ["crate1", "truck1", "fence1", "door_e", "gate1"];
    const expected = platformCount + expectedProps.length;
    expect(solids.length).toBe(expected);
    // Sanity: semua id expected ada
    for (const id of expectedProps) expect(find(solids, id)).toBeDefined();
  });
});