export type Vec2 = { x: number; y: number };
export type Level = {
  id: string; name: string; version: number;
  bounds: { minX: number; maxX: number; killY: number };
  player: {
    standH: number; crouchH: number; crawlH: number;
    reachUp: number;      // jangkauan tangan di atas kaki, TUNE
    jumpApexH: number;    // tinggi lompat maksimum, TUNE
    jumpDistance: number; // jarak lompat lari, TUNE
    carry: {
      handProp?: { id: "leash"; until: string };      // sampai event ini, lalu pindah ke saku
      pocket: { id: string; usable: boolean; note?: string }[];
    };
  };
  spawn: Vec2;
  segments: { id: string; name: string; x0: number; x1: number; teaches: string[]; audio: string[] }[];
  platforms: { id: string; kind: "ground" | "wall" | "roof" | "catwalk"; x: number; y: number; w: number; h: number; hangableLeftEdge?: boolean }[];
  hazards: { id: string; kind: "water"; x: number; w: number; depth: number; onEnter: "respawn" }[];
  props: {
    id: string;
    kind: "sign_post" | "fence_gap" | "footprints" | "broken_cages" | "drums" | "truck" | "tower"
        | "crate_stack" | "crate" | "cage" | "door" | "drain" | "gate_panel" | "gate";
    x: number; y: number; w: number; h: number;
    decor?: boolean;               // hanya tampilan, tanpa tabrakan
    hideSpot?: boolean;            // jongkok/rangkak di sini = tak terlihat
    pushable?: boolean;            // peti, massa TUNE
    crawlUnderClearance?: number;  // Anya lewat hanya bila crawlH <= nilai ini
    blocksSight?: boolean;
    opensOn?: string;              // nama event yang membuka
    interact?: { action: string; requires?: string };
    openGap?: number;              // tinggi celah saat terbuka (gerbang)
    lore?: string;
  }[];
  searchlights: {
    id: string; pivot: Vec2; enabled: boolean;
    aim: { fromX: number; toX: number; groundY: number };
    sweepPeriodSec: number; endPauseSec: number; spotRadius: number;
  }[];
  sentries: {
    id: string; enabled: boolean; walkwayY: number;
    patrol: { xMin: number; xMax: number; speed: number; waitSec: number };
    vision: { rangeM: number; fovDeg: number; aimDownDeg: number; roofBlocksSight: boolean };
    onAlarm?: { action: "turnToward"; targetX: number; holdSec: number; thenResume: boolean };
  }[];
  companions: {
    id: string; name: string; kind: "terrier"; appearsFromX: number;
    state: "caged" | "freed" | "following";
    cageProp: string;
    follow: { offsetX: number; matchSpeed: boolean; collides: boolean; catchable: boolean };
    abilities: string[];   // Level 1: kosong. Rencana Level 2: squeezeVent, sniff, distractBark
    visual: "placeholder_silhouette";
  }[];
  checkpoints: { id: string; x: number; y: number; flags: string[] }[];
  triggers: { id: string; kind: "gateClose" | "levelEnd"; x: number; w: number }[];
  events: { id: string; on: string; effects: string[] }[];
  rules: {
    caughtAfterLitSec: number;
    noiseRadiusM: { run: number; walk: number; sneak: number; push: number };
    respawnFadeSec: number;
    caughtBy: ("light" | "sentry")[];
    interactPrompt: "glyph"; noTextOnScreen: boolean;
  };
  look: {
    layers: { id: string; role: "fg_silhouette" | "play" | "bg_haze"; parallax: number }[];
    rain: boolean; fogDensity: number; paletteNote: string;
    cameraFollow: { lookAheadM: number; viewWidthM: number };
  };
};
