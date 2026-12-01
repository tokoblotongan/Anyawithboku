import { describe, it, expect } from "vitest";
import { sweepBox, overlaps, headroom } from "../../src/sim/collision";
import type { Box, Solid } from "../../src/sim/types";
import { FIXTURE_PARAMS, FIXTURE_DT } from "../fixtures/params";

const floor: Solid = {
  id: "floor", kind: "static",
  box: { x: -10, y: -1, w: 20, h: 1 },
};
const wallRight: Solid = {
  id: "wall", kind: "static",
  box: { x: 2, y: 0, w: 0.2, h: 3 },
};
const ceiling: Solid = {
  id: "ceil", kind: "static",
  box: { x: -10, y: 2, w: 20, h: 0.2 },
};

describe("collision — mendarat di tanah", () => {
  it("mendarat di tanah, hitDirY = -1", () => {
    const box: Box = { x: -0.25, y: 1.0, w: 0.5, h: 1.0 };
    const dy = -FIXTURE_PARAMS.maxFallSpeed * FIXTURE_DT;
    const r = sweepBox(box, 0, dy, [floor]);
    expect(r.hitY).toBe(true);
    expect(r.hitDirY).toBe(-1);
    expect(r.pos.y).toBeCloseTo(0, 5);
  });
});

describe("collision — berhenti di dinding", () => {
  it("tidak melewati dinding di kanan", () => {
    const box: Box = { x: 1.0, y: 0, w: 0.5, h: 1.0 };
    const dx = FIXTURE_PARAMS.runSpeed * FIXTURE_DT * 20;
    const r = sweepBox(box, dx, 0, [wallRight]);
    expect(r.hitX).toBe(true);
    expect(r.pos.x + 0.5).toBeLessThanOrEqual(2 + 1e-6);
  });
});

describe("collision — benjol langit-langit", () => {
  it("hitDirY = +1 saat naik mengenai langit-langit", () => {
    const box: Box = { x: -0.25, y: 1.0, w: 0.5, h: 0.5 };
    const dy = 1.5;
    const r = sweepBox(box, 0, dy, [ceiling]);
    expect(r.hitY).toBe(true);
    expect(r.hitDirY).toBe(1);
    expect(r.pos.y + 0.5).toBeLessThanOrEqual(2 + 1e-6);
  });
});

describe("collision — anti-tunneling papan 0,2 m", () => {
  it("papan tipis 0,2 m tidak ditembus pada maxFallSpeed*dt", () => {
    const plank: Solid = {
      id: "plank", kind: "static",
      box: { x: -1, y: 0, w: 2, h: 0.2 },
    };
    const box: Box = { x: -0.25, y: 0.5, w: 0.5, h: 0.5 };
    const dy = -FIXTURE_PARAMS.maxFallSpeed * FIXTURE_DT;
    const r = sweepBox(box, 0, dy, [plank]);
    expect(r.hitY).toBe(true);
    expect(r.hitDirY).toBe(-1);
    expect(r.pos.y).toBeGreaterThanOrEqual(0.2 - 1e-6);
  });
});

describe("overlaps — ketat", () => {
  it("menyentuh tepi tidak dianggap tumpang-tindih", () => {
    const a: Box = { x: 0, y: 0, w: 1, h: 1 };
    const b: Box = { x: 1, y: 0, w: 1, h: 1 };
    expect(overlaps(a, b)).toBe(false);
  });
  it("tumpang-tindih interior dianggap benar", () => {
    const a: Box = { x: 0, y: 0, w: 1, h: 1 };
    const b: Box = { x: 0.5, y: 0.5, w: 1, h: 1 };
    expect(overlaps(a, b)).toBe(true);
  });
});

describe("headroom — jarak bebas", () => {
  it("mengembalikan jarak bebas sampai langit-langit", () => {
    const box: Box = { x: -0.25, y: 0.5, w: 0.5, h: 0.5 };
    const free = headroom(box, [ceiling], 3);
    expect(free).toBeGreaterThan(0.9);
    expect(free).toBeLessThanOrEqual(1.0 + 1e-6);
  });
});