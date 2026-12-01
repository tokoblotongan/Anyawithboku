import type {
  InputFrame, Level, MotionParams, SimEvent, SimState, StepResult, World, Box,
} from "./types";
import { buildSolids, isSolidActive } from "./solids";
import { overlaps } from "./collision";
import { playerBox, stepPlayer } from "./player";

const DT = 1 / 60;

function initialState(level: Level): SimState {
  return {
    tick: 0,
    player: {
      pos: { x: level.spawn.x, y: level.spawn.y },
      vel: { x: 0, y: 0 },
      facing: 1,
      stance: "stand",
      grounded: false,
      hanging: false,
      pushing: false,
      hidden: false,
      anim: "idle",
      flags: [],
    },
    entities: [],
    alarm: false,
    caught: false,
    checkpoint: { id: null, x: level.spawn.x, y: level.spawn.y, flags: [] },
    internal: {
      coyote: 0, jumpBuffer: 0, landLock: 0,
      wasGrounded: false, lastCheckpointIndex: -1,
    },
  };
}

export function createWorld(level: Level, params: MotionParams): World {
  return { level, params, solids: buildSolids(level), state: initialState(level) };
}

export function advanceCheckpoints(level: Level, state: SimState): {
  state: SimState; events: SimEvent[];
} {
  const events: SimEvent[] = [];
  let cp = state.checkpoint;
  let idx = state.internal.lastCheckpointIndex;
  const flags = [...state.player.flags];
  let changed = false;
  for (let i = idx + 1; i < level.checkpoints.length; i++) {
    const c = level.checkpoints[i];
    if (state.player.pos.x >= c.x) {
      cp = { id: c.id, x: c.x, y: c.y, flags: [...c.flags] };
      for (const f of c.flags) if (!flags.includes(f)) flags.push(f);
      idx = i;
      changed = true;
    }
  }
  if (!changed) return { state, events };
  return {
    state: {
      ...state,
      checkpoint: cp,
      player: { ...state.player, flags },
      internal: { ...state.internal, lastCheckpointIndex: idx },
    },
    events,
  };
}

export function applyHazardsAndRespawn(
  level: Level, params: MotionParams, state: SimState,
): { state: SimState; events: SimEvent[] } {
  const events: SimEvent[] = [];
  const p = state.player;

  const body = playerBox(level, params, p.pos, p.stance);
  let waterHit = false;
  for (const h of level.hazards) {
    if (h.kind !== "water") continue;
    const hz: Box = { x: h.x, y: -h.depth, w: h.w, h: h.depth };
    if (overlaps(body, hz)) { waterHit = true; break; }
  }
  const fell = p.pos.y < level.bounds.killY;
  if (!waterHit && !fell) return { state, events };

  const reason: "water" | "fall" = waterHit ? "water" : "fall";
  const cp = state.checkpoint;
  events.push({ tick: state.tick, name: "respawn", data: { reason } });
  return {
    state: {
      ...state,
      player: {
        ...state.player,
        pos: { x: cp.x, y: cp.y },
        vel: { x: 0, y: 0 },
        stance: "stand",
        grounded: false,
        hanging: false,
        pushing: false,
        anim: "fall",
        flags: [...cp.flags],
      },
      internal: {
        ...state.internal,
        coyote: 0, jumpBuffer: 0, landLock: 0, wasGrounded: false,
      },
    },
    events,
  };
}

export function stepWorld(world: World, input: InputFrame): StepResult {
  const openIds = new Set<string>(); // B1: belum ada buka pintu/gerbang
  const solidsActive = world.solids.filter((s) => isSolidActive(s, openIds));

  const p1 = stepPlayer(world.state, input, world.params, world.level, solidsActive);
  const p2 = advanceCheckpoints(world.level, p1.state);
  const p3 = applyHazardsAndRespawn(world.level, world.params, p2.state);

  const nextState: SimState = { ...p3.state, tick: world.state.tick + 1 };
  const events: SimEvent[] = [...p1.events, ...p2.events, ...p3.events];
  return { world: { ...world, state: nextState }, events };
}