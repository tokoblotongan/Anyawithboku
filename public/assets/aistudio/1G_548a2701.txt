import { describe, it, expect } from "vitest";
import { createWorld, stepWorld } from "../../src/sim/world";
import { makeFixtureLevel } from "../fixtures/level";
import { FIXTURE_PARAMS, FIXTURE_DT } from "../fixtures/params";
import type { InputFrame, SimState } from "../../src/sim/types";

function idle(): InputFrame {
  return {
    moveX: 0, jumpPressed: false, jumpHeld: false,
    crouchHeld: false, runHeld: false, interactPressed: false,
  };
}
function jumpOnce(overrides: Partial<InputFrame> = {}): InputFrame {
  return { ...idle(), jumpPressed: true, jumpHeld: true, ...overrides };
}

describe("jump — puncak sesuai jumpApexH (toleransi 2%)", () => {
  it("tinggi maksimum simulasi ≈ level.player.jumpApexH", () => {
    const lv = makeFixtureLevel();
    lv.spawn = { x: 5, y: 0 };
    const w0 = createWorld(lv, FIXTURE_PARAMS);
    // beri satu langkah idle agar grounded
    let w = { ...w0, state: stepWorld(w0, idle()).world.state };
    for (let i = 0; i < 10; i++) w = { ...w, state: stepWorld(w, idle()).world.state };
    const y0 = w.state.player.pos.y;
    // lompat sekali
    w = { ...w, state: stepWorld(w, jumpOnce()).world.state };
    let maxY = w.state.player.pos.y;
    for (let i = 0; i < 240; i++) {
      w = { ...w, state: stepWorld(w, idle()).world.state };
      if (w.state.player.pos.y > maxY) maxY = w.state.player.pos.y;
      if (w.state.player.grounded && i > 5) break;
    }
    const apex = maxY - y0;
    const target = lv.player.jumpApexH;
    expect(Math.abs(apex - target) / target).toBeLessThanOrEqual(0.02);
  });
});

describe("jump — coyote time", () => {
  it("lompat diterima setelah keluar tepi selama coyoteSec", () => {
    const lv = makeFixtureLevel();
    lv.spawn = { x: 45, y: 0 }; // dekat tepi g1 (tepi di x=40+? g1 -10..40)
    const w0 = createWorld(lv, FIXTURE_PARAMS);
    let w = { ...w0, state: stepWorld(w0, idle()).world.state };
    // berjalan ke kiri sampai meninggalkan tepi
    const left: InputFrame = { ...idle(), moveX: -1 };
    let leftGroundAt = -1;
    for (let i = 0; i < 300; i++) {
      w = { ...w, state: stepWorld(w, left).world.state };
      if (w.state.player.grounded) leftGroundAt = i;
      else if (leftGroundAt >= 0 && i - leftGroundAt > 3) break;
    }
    expect(w.state.player.grounded).toBe(false);
    // dalam coyoteSec sejak grounded berakhir
    const coyoteFrames = Math.floor(FIXTURE_PARAMS.coyoteSec / FIXTURE_DT) - 1;
    for (let i = 0; i < coyoteFrames; i++) {
      w = { ...w, state: stepWorld(w, left).world.state };
    }
    const before = w.state.player.vel.y;
    w = { ...w, state: stepWorld(w, jumpOnce({ moveX: -1 })).world.state };
    expect(w.state.player.vel.y).toBeGreaterThan(before);
  });
});

describe("jump — jump buffer", () => {
  it("jumpPressed sebelum mendarat dihormati saat mendarat", () => {
    const lv = makeFixtureLevel();
    lv.spawn = { x: 5, y: 3 }; // mulai di udara, jatuh ke g1
    const w0 = createWorld(lv, FIXTURE_PARAMS);
    let w = w0;
    // jatuh tanpa input sampai mendekati tanah
    for (let i = 0; i < 60; i++) w = { ...w, state: stepWorld(w, idle()).world.state };
    // tekan lompat saat masih di udara, sedikit sebelum mendarat
    let buffered = false;
    for (let i = 0; i < 60; i++) {
      const dist = w.state.player.pos.y;
      if (!w.state.player.grounded && dist < 0.5) {
        w = { ...w, state: stepWorld(w, jumpOnce()).world.state };
        buffered = true;
        break;
      }
      w = { ...w, state: stepWorld(w, idle()).world.state };
    }
    expect(buffered).toBe(true);
    // langkah berikutnya: mendarat, buffer dikonsumsi → lompat
    let landed = false;
    for (let i = 0; i < 8; i++) {
      w = { ...w, state: stepWorld(w, idle()).world.state };
      if (w.state.player.grounded && w.state.player.vel.y > 0) { landed = true; break; }
    }
    expect(landed).toBe(true);
  });
});