import type { MotionParams } from "../../src/sim/types";

// FIXTURE — bukan nilai game lv1. Dipakai hanya oleh tes B1.
export const FIXTURE_PARAMS: MotionParams = {
  bodyW: 0.5,
  gravity: 20,
  maxFallSpeed: 20,
  walkSpeed: 3,
  runSpeed: 5,
  sneakSpeed: 1.5,
  crawlSpeed: 0.8,
  accelGround: 40,
  decelGround: 60,
  accelAir: 15,
  coyoteSec: 0.1,
  jumpBufferSec: 0.1,
  hardLandSpeed: 10,
  hardLandLockSec: 0.3,
};

export const FIXTURE_DT = 1 / 60;