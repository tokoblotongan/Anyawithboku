import { describe, it, expect } from "vitest";
import { createWorld, stepWorld } from "../../src/sim/world";
import { makeFixtureLevel } from "../fixtures/level";
import { FIXTURE_PARAMS } from "../fixtures/params";
import type { InputFrame, SimState } from "../../src/sim/types";

function scriptedInputs(): InputFrame[] {
  const out: InputFrame[] = [];
  for (let i = 0; i < 300; i++) {
    out.push({
      moveX: (i % 7 === 0 ? 0 : i % 3 === 0 ? -1 : 1),
      jumpPressed: i % 37 === 0,
      jumpHeld: i % 37 < 8,
      crouchHeld: i > 100 && i < 140,
      runHeld: i % 2 === 0,
      interactPressed: i % 53 === 0,
    });
  }
  return out;
}

function runScript(inputs: InputFrame[]): SimState {
  const lv = makeFixtureLevel();
  lv.spawn = { x: 2, y: 0 };
  let w = createWorld(lv, FIXTURE_PARAMS);
  for (const inp of inputs) w = stepWorld(w, inp).world;
  return w.state;
}

describe("determinism — dua kali jalan identik", () => {
  it("JSON.stringify(state) sama untuk input identik", () => {
    const inputs = scriptedInputs();
    const a = runScript(inputs);
    const b = runScript(inputs);
    expect(JSON.stringify(a)).toBe(JSON.stringify(b));
  });
});