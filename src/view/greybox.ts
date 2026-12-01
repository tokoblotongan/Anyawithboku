import * as THREE from 'three';
import { TUNING } from '../config/tuning';
import type { Level } from '../level/types';
import type { GreyboxCounts } from './hud';

export type GreyboxBuildResult = {
  group: THREE.Group;
  counts: GreyboxCounts;
  dispose: () => void;
};

type ResourceTracker = {
  geometries: THREE.BufferGeometry[];
  materials: THREE.Material[];
};

function makeBox(
  w: number,
  h: number,
  d: number,
  material: THREE.Material,
  tracker: ResourceTracker,
): THREE.Mesh {
  const geo = new THREE.BoxGeometry(w, h, d);
  tracker.geometries.push(geo);
  return new THREE.Mesh(geo, material);
}

function makeWireBox(
  w: number,
  h: number,
  d: number,
  color: number,
  opacity: number,
  tracker: ResourceTracker,
): THREE.LineSegments {
  const box = new THREE.BoxGeometry(w, h, d);
  const edges = new THREE.EdgesGeometry(box);
  box.dispose();
  const mat = new THREE.LineBasicMaterial({
    color,
    transparent: opacity < 1,
    opacity,
  });
  tracker.geometries.push(edges);
  tracker.materials.push(mat);
  return new THREE.LineSegments(edges, mat);
}

function makeLine(
  points: THREE.Vector3[],
  color: number,
  tracker: ResourceTracker,
): THREE.Line {
  const geo = new THREE.BufferGeometry().setFromPoints(points);
  const mat = new THREE.LineBasicMaterial({ color });
  tracker.geometries.push(geo);
  tracker.materials.push(mat);
  return new THREE.Line(geo, mat);
}

function createMaterial(
  color: number,
  tracker: ResourceTracker,
  opts?: { transparent?: boolean; opacity?: number; depthWrite?: boolean },
): THREE.MeshLambertMaterial {
  const mat = new THREE.MeshLambertMaterial({
    color,
    transparent: opts?.transparent ?? false,
    opacity: opts?.opacity ?? 1,
    depthWrite: opts?.depthWrite ?? true,
  });
  tracker.materials.push(mat);
  return mat;
}

export function buildGreyboxLevel(level: Level): GreyboxBuildResult {
  const group = new THREE.Group();
  const tracker: ResourceTracker = { geometries: [], materials: [] };
  const depth = TUNING.greyboxDepthM;

  const matGround = createMaterial(0x475569, tracker);
  const matWall = createMaterial(0x64748b, tracker);
  const matRoof = createMaterial(0x71717a, tracker);
  const matCatwalk = createMaterial(0x52657a, tracker);
  const matHangEdge = createMaterial(0x38bdf8, tracker);

  const matDecor = createMaterial(0x94a3b8, tracker, {
    transparent: true,
    opacity: 0.32,
    depthWrite: false,
  });
  const matHide = createMaterial(0x2e8b57, tracker);
  const matInteract = createMaterial(0xf97316, tracker);
  const matPush = createMaterial(0xd97706, tracker);
  const matDrain = createMaterial(0x334155, tracker, {
    transparent: true,
    opacity: 0.24,
    depthWrite: false,
  });
  const matPropDefault = createMaterial(0x6b7280, tracker);
  const matWater = createMaterial(0x1e3a8a, tracker, {
    transparent: true,
    opacity: 0.8,
    depthWrite: false,
  });
  const matSearchlight = createMaterial(0xbae6fd, tracker);
  const matCheckpoint = createMaterial(0x64748b, tracker);
  const matCheckpointTip = createMaterial(0x38bdf8, tracker);
  const matCheckpointFlagTip = createMaterial(0xfbbf24, tracker);
  const matCompanion = createMaterial(0xe2e8f0, tracker);
  const matTrigger = createMaterial(0xa855f7, tracker, {
    transparent: true,
    opacity: 0.2,
    depthWrite: false,
  });
  const matTickMinor = createMaterial(0x475569, tracker);
  const matTickMajor = createMaterial(0x94a3b8, tracker);

  // 1. Platforms
  for (const plat of level.platforms) {
    const mat =
      plat.kind === 'ground'
        ? matGround
        : plat.kind === 'wall'
          ? matWall
          : plat.kind === 'roof'
            ? matRoof
            : matCatwalk;
    const mesh = makeBox(plat.w, plat.h, depth, mat, tracker);
    mesh.position.set(plat.x + plat.w * 0.5, plat.y + plat.h * 0.5, 0);
    group.add(mesh);

    if (plat.hangableLeftEdge) {
      const edge = makeBox(0.12, plat.h, depth + 0.02, matHangEdge, tracker);
      edge.position.set(plat.x + 0.06, plat.y + plat.h * 0.5, 0);
      group.add(edge);
    }
  }

  // 2. Props
  const propById = new Map<string, Level['props'][number]>();
  for (const prop of level.props) {
    propById.set(prop.id, prop);

    if (prop.kind === 'drain') {
      const shell = makeBox(prop.w, prop.h, depth, matDrain, tracker);
      shell.position.set(prop.x + prop.w * 0.5, prop.y + prop.h * 0.5, 0);
      group.add(shell);
      const wire = makeWireBox(prop.w, prop.h, depth, 0x64748b, 0.7, tracker);
      wire.position.copy(shell.position);
      group.add(wire);
      continue;
    }

    const mat = prop.decor
      ? matDecor
      : prop.interact
        ? matInteract
        : prop.hideSpot
          ? matHide
          : prop.pushable
            ? matPush
            : matPropDefault;

    const clearance = prop.crawlUnderClearance ?? 0;
    if (clearance > 0 && clearance < prop.h) {
      const upperH = prop.h - clearance;
      const upper = makeBox(prop.w, upperH, depth, mat, tracker);
      upper.position.set(prop.x + prop.w * 0.5, prop.y + clearance + upperH * 0.5, 0);
      group.add(upper);

      const gapWire = makeWireBox(prop.w, clearance, depth, 0x94a3b8, 0.65, tracker);
      gapWire.position.set(prop.x + prop.w * 0.5, prop.y + clearance * 0.5, 0);
      group.add(gapWire);
    } else {
      const mesh = makeBox(prop.w, prop.h, depth, mat, tracker);
      mesh.position.set(prop.x + prop.w * 0.5, prop.y + prop.h * 0.5, 0);
      group.add(mesh);
    }
  }

  // 3. Hazards (parit)
  for (const haz of level.hazards) {
    const mesh = makeBox(haz.w, haz.depth, depth, matWater, tracker);
    mesh.position.set(haz.x + haz.w * 0.5, -haz.depth * 0.5, 0);
    group.add(mesh);
  }

  // 4. Searchlights (penanda pivot + rentang sapuan)
  for (const sl of level.searchlights) {
    const pivotMesh = makeBox(0.4, 0.4, depth, matSearchlight, tracker);
    pivotMesh.position.set(sl.pivot.x, sl.pivot.y, 0);
    group.add(pivotMesh);

    const coneLines = makeLine(
      [
        new THREE.Vector3(sl.aim.fromX, sl.aim.groundY, 0),
        new THREE.Vector3(sl.pivot.x, sl.pivot.y, 0),
        new THREE.Vector3(sl.aim.toX, sl.aim.groundY, 0),
        new THREE.Vector3(sl.aim.fromX, sl.aim.groundY, 0),
      ],
      0x7dd3fc,
      tracker,
    );
    group.add(coneLines);
  }

  // 5. Sentries (jalur patroli garis)
  for (const sentry of level.sentries) {
    const y = sentry.walkwayY + 0.08;
    const pathLine = makeLine(
      [
        new THREE.Vector3(sentry.patrol.xMin, y - 0.15, 0),
        new THREE.Vector3(sentry.patrol.xMin, y + 0.15, 0),
        new THREE.Vector3(sentry.patrol.xMin, y, 0),
        new THREE.Vector3(sentry.patrol.xMax, y, 0),
        new THREE.Vector3(sentry.patrol.xMax, y + 0.15, 0),
        new THREE.Vector3(sentry.patrol.xMax, y - 0.15, 0),
      ],
      0xfacc15,
      tracker,
    );
    group.add(pathLine);
  }

  // 6. Companions (penanda di dalam cageProp)
  for (const comp of level.companions) {
    const cage = propById.get(comp.cageProp);
    if (cage) {
      const marker = makeBox(0.36, 0.28, depth * 0.6, matCompanion, tracker);
      marker.position.set(cage.x + cage.w * 0.5, cage.y + 0.22, depth * 0.3);
      group.add(marker);
    }
  }

  // 7. Checkpoints (tiang kecil)
  for (const cp of level.checkpoints) {
    const pole = makeBox(0.08, 1.1, depth, matCheckpoint, tracker);
    pole.position.set(cp.x, cp.y + 0.55, 0);
    group.add(pole);

    const tipMat = cp.flags.length > 0 ? matCheckpointFlagTip : matCheckpointTip;
    const tip = makeBox(0.18, 0.18, depth, tipMat, tracker);
    tip.position.set(cp.x, cp.y + 1.18, 0);
    group.add(tip);
  }

  // 8. Triggers (kotak transparan)
  for (const trig of level.triggers) {
    const trigH = 3.0;
    const box = makeBox(trig.w, trigH, depth, matTrigger, tracker);
    box.position.set(trig.x + trig.w * 0.5, trigH * 0.5, 0);
    group.add(box);
    const wire = makeWireBox(trig.w, trigH, depth, 0xc084fc, 0.8, tracker);
    wire.position.copy(box.position);
    group.add(wire);
  }

  // 9. Penanda sumbu X di tanah (garis tipis tiap 1 m, lebih tebal tiap 10 m, tanpa teks 3D)
  const minTick = Math.ceil(level.bounds.minX);
  const maxTick = Math.floor(level.bounds.maxX);
  for (let x = minTick; x <= maxTick; x += TUNING.axisTickMinorStepM) {
    const isMajor = x % TUNING.axisTickMajorStepM === 0;
    const w = isMajor ? 0.12 : 0.025;
    const h = isMajor ? 0.45 : 0.14;
    const tick = makeBox(w, h, 0.02, isMajor ? matTickMajor : matTickMinor, tracker);
    tick.position.set(x, -h * 0.5, depth * 0.5 + 0.02);
    group.add(tick);
  }

  const counts: GreyboxCounts = {
    platform: level.platforms.length,
    prop: level.props.length,
    hazard: level.hazards.length,
    searchlight: level.searchlights.length,
    sentry: level.sentries.length,
    companion: level.companions.length,
    checkpoint: level.checkpoints.length,
    trigger: level.triggers.length,
  };

  const dispose = (): void => {
    for (const g of tracker.geometries) g.dispose();
    for (const m of tracker.materials) m.dispose();
  };

  return { group, counts, dispose };
}
