import { describe, it, expect } from "vitest";
import { createWorld, stepWorld } from "../../src/sim/world";
import { makeFixtureLevel } from "../fixtures/level";
import { FIXTURE_PARAMS } from "../fixtures/params";
import type { InputFrame, SimEvent } from "../../src/sim/types";

function idle(): InputFrame {
  return {
    moveX: 0, jumpPressed: false, jumpHeld: false,
    crouchHeld: false, runHeld: false, interactPressed: false,
  };
}
function right(): InputFrame { return { ...idle(), moveX: 1, runHeld: true }; }

describe("hazard — jatuh ke ditch memicu respawn water", () => {
  it("berjalan ke kanan dari g1 ke celah → respawn water di spawn", () => {
    const lv = makeFixtureLevel();
    lv.spawn = { x: 30, y: 0 };
    const w0 = createWorld(lv, FIXTURE_PARAMS);
    let w = { ...w0, state: stepWorld(w0, idle()).world.state };
    const seen: SimEvent[] = [];
    for (let i = 0; i < 400; i++) {
      const r = stepWorld(w, right());
      w = r.world;
      seen.push(...r.events);
      const respawn = r.events.find((e) => e.name === "respawn");
      if (respawn) break;
    }
    const respawn = seen.find((e) => e.name === "respawn");
    expect(respawn).toBeDefined();
    expect(respawn!.data?.reason).toBe("water");
    // posisi kembali ke checkpoint/spawn fixture (x=30)
    expect(w.state.player.pos.x).toBeCloseTo(30, 5);
  });
});

describe("hazard — checkpoint memulihkan posisi & flags", () => {
  it("melewati cp1 lalu jatuh → respawn di cp1, flags cp1 dipulihkan", () => {
    const lv = makeFixtureLevel();
    lv.spawn = { x: 25, y: 0 };
    const w0 = createWorld(lv, FIXTURE_PARAMS);
    let w = { ...w0, state: stepWorld(w0, idle()).world.state };
    // lewati cp1 di x=30
    for (let i = 0; i < 200; i++) {
      w = { ...w, state: stepWorld(w, right()).world.state };
      if (w.state.checkpoint.id === "cp1") break;
    }
    expect(w.state.checkpoint.id).toBe("cp1");
    // lanjut jatuh ke ditch di x=40
    let respawned = false;
    for (let i = 0; i < 400; i++) {
      const r = stepWorld(w, right());
      w = r.world;
      if (r.events.some((e) => e.name === "respawn")) { respawned = true; break; }
    }
    expect(respawned).toBe(true);
    expect(w.state.player.pos.x).toBeCloseTo(30, 5);
    expect(w.state.player.flags).toEqual(lv.checkpoints[0].flags);
  });
});