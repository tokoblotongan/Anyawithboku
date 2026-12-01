import type { Level } from "../../src/sim/types";

// FIXTURE — level kecil, bukan lv1. Semua posisi/ukuran adalah angka uji.
export function makeFixtureLevel(): Level {
  return {
    id: "fixture", name: "Fixture", version: 1,
    bounds: { minX: -10, maxX: 120, killY: -10 },
    player: {
      standH: 1.36, crouchH: 0.9, crawlH: 0.5,
      reachUp: 1.66, jumpApexH: 1.1, jumpDistance: 3.0,
      carry: { pocket: [] },
    },
    spawn: { x: 2, y: 0 },
    segments: [],
    platforms: [
      { id: "g1", kind: "ground", x: -10, y: -3, w: 50, h: 3 },
      { id: "g2", kind: "ground", x: 51.5, y: -3, w: 68.5, h: 3 },
      { id: "wall_r", kind: "wall", x: 118, y: 0, w: 0.2, h: 4 },
      { id: "roof_low", kind: "roof", x: 5, y: 0.55, w: 3, h: 0.2 },
    ],
    hazards: [
      { id: "ditch", kind: "water", x: 40, w: 1.5, depth: 1.0, onEnter: "respawn" },
    ],
    props: [
      { id: "fence1", kind: "fence_gap", x: 16, y: 0, w: 2, h: 1.6, crawlUnderClearance: 0.6 },
      { id: "truck1", kind: "truck", x: 70, y: 0, w: 8, h: 2.4, crawlUnderClearance: 0.55, blocksSight: true, hideSpot: true },
      { id: "sign1", kind: "sign_post", x: 8, y: 0, w: 0.4, h: 2.2, decor: true },
      { id: "tower1", kind: "tower", x: 84, y: 0, w: 1.2, h: 7 },
      { id: "drums1", kind: "drums", x: 62, y: 0, w: 1.2, h: 0.95, hideSpot: true },
      { id: "logistik1", kind: "crate_stack", x: 92, y: 0, w: 2.0, h: 1.1, hideSpot: true },
      { id: "crate1", kind: "crate", x: 108, y: 0, w: 0.9, h: 0.9, pushable: true },
      { id: "cage_dog", kind: "cage", x: 112, y: 0, w: 1.2, h: 0.9, interact: { action: "openCage" } },
      { id: "drain1", kind: "drain", x: 115, y: 0, w: 2, h: 3 },
      { id: "gate_panel", kind: "gate_panel", x: 116.5, y: 0, w: 0.3, h: 1.2, interact: { action: "useKey", requires: "key" } },
    ],
    searchlights: [],
    sentries: [],
    companions: [],
    checkpoints: [
      { id: "cp1", x: 30, y: 0, flags: [] },
      { id: "cp2", x: 60, y: 0, flags: ["hasKey"] },
    ],
    triggers: [],
    events: [],
    rules: {
      caughtAfterLitSec: 0.6,
      noiseRadiusM: { run: 8, walk: 4, sneak: 1.5, push: 5 },
      respawnFadeSec: 1.0,
      caughtBy: ["light", "sentry"],
      interactPrompt: "glyph",
      noTextOnScreen: true,
    },
    look: {
      layers: [
        { id: "fg", role: "fg_silhouette", parallax: 1.3 },
        { id: "play", role: "play", parallax: 1.0 },
        { id: "bg", role: "bg_haze", parallax: 0.6 },
      ],
      rain: true, fogDensity: 0.04, paletteNote: "fixture",
      cameraFollow: { lookAheadM: 1.5, viewWidthM: 16 },
    },
  };
}

// Varian untuk uji headroom keluar-dari-bawah-roof:
// roof_low berukuran 3 m di x 5..8 pada y 0.55..0.75 dengan celah 0.55.
// Pemain crawl di bawahnya; saat keluar, headroom baru cukup untuk stand.
export function makeHeadroomLevel(): Level {
  const lv = makeFixtureLevel();
  lv.platforms = lv.platforms.filter((p) => p.id !== "roof_low");
  lv.platforms.push({ id: "roof_hi", kind: "roof", x: 5, y: 3.0, w: 3, h: 0.2 });
  lv.platforms.push({ id: "roof_under", kind: "roof", x: 8.0, y: 0.55, w: 2, h: 0.2 });
  lv.spawn = { x: 6, y: 0 };
  return lv;
}