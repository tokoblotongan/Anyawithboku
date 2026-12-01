import { describe, it, expect } from "vitest";
import { createWorld, stepWorld } from "../../src/sim/world";
import { makeFixtureLevel, makeHeadroomLevel } from "../fixtures/level";
import { FIXTURE_PARAMS } from "../fixtures/params";
import type { InputFrame, SimState } from "../../src/sim/types";

function idle(): InputFrame {
  return {
    moveX: 0, jumpPressed: false, jumpHeld: false,
    crouchHeld: false, runHeld: false, interactPressed: false,
  };
}

function right(overrides: Partial<InputFrame> = {}): InputFrame {
  return {
    moveX: 1, jumpPressed: false, jumpHeld: false,
    crouchHeld: false, runHeld: false, interactPressed: false,
    ...overrides,
  };
}

function run(state: SimState, input: InputFrame, steps: number,
             params = FIXTURE_PARAMS) {
  let s = state;
  for (let i = 0; i < steps; i++) {
    s = stepWorld(
      { level: lvRef, params, solids: [], state: s },
      input,
    ).world.state;
  }
  return s;
}

let lvRef = makeFixtureLevel();

describe("posture — crawl di bawah fence_gap", () => {
  it("crouchHeld=true memungkinkan melewati fence1 (clearance 0.6)", () => {
    const lv = makeFixtureLevel();
    lvRef = lv;
    lv.spawn = { x: 14, y: 0 };
    const w = createWorld(lv, FIXTURE_PARAMS);
    let s = w.state;
    const ctx = { ...w };
    // dorong ke kanan dengan crouchHeld
    for (let i = 0; i < 240; i++) {
      s = stepWorld({ ...ctx, state: s }, right({ crouchHeld: true })).world.state;
    }
    expect(s.player.stance).toBe("crawl");
    expect(s.player.pos.x).toBeGreaterThan(18.5);
  });

  it("tanpa crouchHeld, stand tidak bisa melewati fence1", () => {
    const lv = makeFixtureLevel();
    lvRef = lv;
    lv.spawn = { x: 14, y: 0 };
    const w = createWorld(lv, FIXTURE_PARAMS);
    let s = w.state;
    const ctx = { ...w };
    for (let i = 0; i < 240; i++) {
      s = stepWorld({ ...ctx, state: s }, right()).world.state;
    }
    expect(s.player.stance).toBe("stand");
    expect(s.player.pos.x).toBeLessThanOrEqual(16 + 1e-6);
  });
});

describe("posture — crawl di bawah truck", () => {
  it("clearance 0.55 memungkinkan crawl melewati truck1", () => {
    const lv = makeFixtureLevel();
    lvRef = lv;
    lv.spawn = { x: 68, y: 0 };
    const w = createWorld(lv, FIXTURE_PARAMS);
    let s = w.state;
    const ctx = { ...w };
    for (let i = 0; i < 600; i++) {
      s = stepWorld({ ...ctx, state: s }, right({ crouchHeld: true })).world.state;
    }
    expect(s.player.stance).toBe("crawl");
    expect(s.player.pos.x).toBeGreaterThan(78.5);
  });
});

describe("posture — kembali berdiri hanya bila headroom cukup", () => {
  it("setelah keluar dari bawah roof_under, lepas crouchHeld → stand", () => {
    const lv = makeHeadroomLevel();
    lvRef = lv;
    const w = createWorld(lv, FIXTURE_PARAMS);
    let s = w.state;
    const ctx = { ...w };
    // crawl ke kanan melewati roof_under (x 8..10)
    for (let i = 0; i < 400; i++) {
      s = stepWorld({ ...ctx, state: s }, right({ crouchHeld: true })).world.state;
      if (s.player.pos.x > 10.5) break;
    }
    expect(s.player.pos.x).toBeGreaterThan(10.0);
    // lepas crouchHeld, diam beberapa langkah
    for (let i = 0; i < 30; i++) {
      s = stepWorld({ ...ctx, state: s }, idle()).world.state;
    }
    expect(s.player.stance).toBe("stand");
  });

  it("di bawah roof_under, lepas crouchHeld tidak bisa stand", () => {
    const lv = makeFixtureLevel();
    lvRef = lv;
    lv.spawn = { x: 6, y: 0 }; // di bawah roof_low (y 0.55..0.75)
    const w = createWorld(lv, FIXTURE_PARAMS);
    let s = w.state;
    const ctx = { ...w };
    // masuk crawl dulu
    for (let i = 0; i < 60; i++) {
      s = stepWorld({ ...ctx, state: s }, right({ crouchHeld: true })).world.state;
    }
    // diam tanpa crouch
    for (let i = 0; i < 30; i++) {
      s = stepWorld({ ...ctx, state: s }, idle()).world.state;
    }
    expect(s.player.stance).not.toBe("stand");
  });
});