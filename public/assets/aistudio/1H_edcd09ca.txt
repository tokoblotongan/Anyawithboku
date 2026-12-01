import type {
  AnimState, Box, InputFrame, Level, MotionParams, SimEvent, SimState, Solid, Stance,
} from "./types";
import { sweepBox } from "./collision";

const DT = 1 / 60;

export function bodyHeight(level: Level, stance: Stance): number {
  if (stance === "crouch") return level.player.crouchH;
  if (stance === "crawl") return level.player.crawlH;
  return level.player.standH;
}

export function playerBox(
  level: Level, params: MotionParams,
  pos: { x: number; y: number }, stance: Stance,
): Box {
  const h = bodyHeight(level, stance);
  return { x: pos.x - params.bodyW / 2, y: pos.y, w: params.bodyW, h };
}

function speedFor(params: MotionParams, stance: Stance, runHeld: boolean): number {
  if (stance === "crouch") return params.sneakSpeed;
  if (stance === "crawl") return params.crawlSpeed;
  return runHeld ? params.runSpeed : params.walkSpeed;
}

function approach(cur: number, target: number, maxDelta: number): number {
  if (cur < target) return Math.min(target, cur + maxDelta);
  if (cur > target) return Math.max(target, cur - maxDelta);
  return cur;
}

function fits(
  level: Level, params: MotionParams, pos: { x: number; y: number },
  stance: Stance, solids: readonly Solid[],
): boolean {
  const b = playerBox(level, params, pos, stance);
  for (const s of solids) {
    if (b.x < s.box.x + s.box.w && b.x + b.w > s.box.x &&
        b.y < s.box.y + s.box.h && b.y + b.h > s.box.y) return false;
  }
  return true;
}

function pickStance(
  level: Level, params: MotionParams, pos: { x: number; y: number },
  crouchHeld: boolean, moving: boolean, wallAhead: boolean,
  solids: readonly Solid[],
): Stance {
  if (crouchHeld) {
    if (moving && wallAhead && fits(level, params, pos, "crawl", solids)) return "crawl";
    return "crouch";
  }
  if (fits(level, params, pos, "stand", solids)) return "stand";
  if (fits(level, params, pos, "crouch", solids)) return "crouch";
  return "crawl";
}

function animFor(
  stance: Stance, grounded: boolean, vy: number, moving: boolean,
  runHeld: boolean, landLock: number,
): AnimState {
  if (landLock > 0) return "land";
  if (!grounded) return vy > 0 ? "jump" : "fall";
  if (moving) {
    if (stance === "crawl") return "crawl";
    if (stance === "crouch") return "sneak";
    return runHeld ? "run" : "walk";
  }
  if (stance === "crawl") return "crawl";
  if (stance === "crouch") return "sneak";
  return "idle";
}

export function stepPlayer(
  state: SimState, input: InputFrame, params: MotionParams,
  level: Level, solids: readonly Solid[],
): { state: SimState; events: SimEvent[] } {
  const events: SimEvent[] = [];
  const p = state.player;
  const internal = { ...state.internal };

  if (input.jumpPressed) internal.jumpBuffer = params.jumpBufferSec;
  else internal.jumpBuffer = Math.max(0, internal.jumpBuffer - DT);

  if (p.grounded) internal.coyote = params.coyoteSec;
  else internal.coyote = Math.max(0, internal.coyote - DT);

  const moving = input.moveX !== 0;
  const targetSpeed = input.moveX * speedFor(params, p.stance, input.runHeld);
  const accel = p.grounded
    ? (moving ? params.accelGround : params.decelGround)
    : params.accelAir;
  let vx = approach(p.vel.x, targetSpeed, accel * DT);
  let facing: 1 | -1 = p.facing;
  if (input.moveX !== 0) facing = input.moveX as 1 | -1;

  let vy = p.vel.y;
  let groundedNext = p.grounded;
  if (internal.jumpBuffer > 0 && internal.coyote > 0 && p.stance === "stand" && !p.hanging) {
    vy = Math.sqrt(2 * params.gravity * level.player.jumpApexH);
    groundedNext = false;
    internal.jumpBuffer = 0;
    internal.coyote = 0;
  }

  vy -= params.gravity * DT;
  if (vy < -params.maxFallSpeed) vy = -params.maxFallSpeed;

  const startBox = playerBox(level, params, p.pos, p.stance);
  const probe = sweepBox(startBox, vx * DT, 0, solids);
  const wallAhead = probe.hitX;
  const nextStance = pickStance(
    level, params, p.pos, input.crouchHeld, moving, wallAhead, solids,
  );

  const finalBox = playerBox(level, params, p.pos, nextStance);
  const swept = sweepBox(finalBox, vx * DT, vy * DT, solids);
  const nextPos = { x: swept.pos.x + params.bodyW / 2, y: swept.pos.y };
  if (swept.hitX) vx = 0;
  if (swept.hitY) {
    if (swept.hitDirY === -1) groundedNext = true;
    vy = 0;
  } else if (vy < 0) {
    groundedNext = false;
  }

  let landLock = Math.max(0, internal.landLock - DT);
  if (!p.grounded && groundedNext) {
    const impact = -p.vel.y;
    const hard = impact >= params.hardLandSpeed;
    events.push({ tick: state.tick, name: "land", data: { impactSpeed: impact, hard } });
    if (hard) landLock = params.hardLandLockSec;
  }

  const anim = animFor(nextStance, groundedNext, vy, moving, input.runHeld, landLock);

  const next: SimState = {
    ...state,
    player: {
      ...p,
      pos: nextPos,
      vel: { x: vx, y: vy },
      facing,
      stance: nextStance,
      grounded: groundedNext,
      anim,
    },
    internal: {
      ...internal,
      landLock,
      wasGrounded: p.grounded,
    },
  };
  return { state: next, events };
}