import type { Vec2, Level } from "../level/types";

export type { Vec2, Level };

export type AnimState =
  | "idle" | "walk" | "run" | "sneak" | "crawl"
  | "jump" | "fall" | "land" | "hang" | "climb" | "push";

export type InputFrame = {
  moveX: -1 | 0 | 1;
  jumpPressed: boolean;
  jumpHeld: boolean;
  crouchHeld: boolean;
  runHeld: boolean;
  interactPressed: boolean;
};

export type SimEvent = {
  tick: number;
  name: string;
  data?: Record<string, unknown>;
};

export type Box = { x: number; y: number; w: number; h: number };

export type MotionParams = {
  bodyW: number;
  gravity: number;
  maxFallSpeed: number;
  walkSpeed: number;
  runSpeed: number;
  sneakSpeed: number;
  crawlSpeed: number;
  accelGround: number;
  decelGround: number;
  accelAir: number;
  coyoteSec: number;
  jumpBufferSec: number;
  hardLandSpeed: number;
  hardLandLockSec: number;
};

export type Stance = "stand" | "crouch" | "crawl";

export type SolidKind = "static" | "door" | "gate";

export type Solid = { id: string; box: Box; kind: SolidKind };

export type Entity = {
  id: string;
  kind: string;
  pos: Vec2;
  state: string;
};

export type Checkpoint = {
  id: string | null;
  x: number;
  y: number;
  flags: string[];
};

export type SimInternal = {
  coyote: number;
  jumpBuffer: number;
  landLock: number;
  wasGrounded: boolean;
  lastCheckpointIndex: number;
};

export type SimState = {
  tick: number;
  player: {
    pos: Vec2;
    vel: Vec2;
    facing: 1 | -1;
    stance: Stance;
    grounded: boolean;
    hanging: boolean;
    pushing: boolean;
    hidden: boolean;
    anim: AnimState;
    flags: string[];
  };
  entities: Entity[];
  alarm: boolean;
  caught: boolean;
  checkpoint: Checkpoint;
  internal: SimInternal;
};

export type World = {
  level: Level;
  params: MotionParams;
  solids: Solid[];
  state: SimState;
};

export type StepResult = { world: World; events: SimEvent[] };