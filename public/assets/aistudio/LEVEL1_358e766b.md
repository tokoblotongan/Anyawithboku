# LEVEL 1 "HUJAN DI PAGAR" v2.1

Dokumen acuan desain dan data Level 1. Bukan perintah sekali jalan. Bila bertentangan dengan docs/CONTRACT.md, CONTRACT.md yang berlaku.

## Game
ANYA: 2.5D side-scrolling stealth-platformer, mood INSIDE dengan nuansa misteri dingin (biru malam). Tanpa teks dan tanpa dialog di layar; semua cerita lewat aksi, properti, suara. Poster di dunia game boleh bergambar, tanpa tulisan.

Pemain: Anya, 12 tahun, tinggi 1,36 m. Desain sah: rambut bob sebahu berponi, jaket hujan oversize merah pudar (#8C3632) berkerah tinggi, celana gelap, bot karet pendek. Satu-satunya warna hangat besar. Anya tidak bisa melawan: bergerak, bersembunyi, memanjat, menunggu.

## Cerita
Anjing Anya, Boku (Wire Fox Terrier berbulu putih kasar, bercak cokelat pudar/hitam di telinga dan punggung), diculik bersama banyak hewan peliharaan lain. Anya mencarinya dengan tali tuntun kosong yang terputus di tangannya, sebagai penguat tekad. Ia menyusup lewat pagar, melompati parit, menyelinap melewati pos inspeksi truk, memanjat gudang karantina, menemukan Boku terkurung dengan kalung logam, mengambil kunci akses yang tersangkut di kalung itu, lalu kabur lewat terowongan beton. Pintu baja hidrolik menutup di belakang mereka, mengunci keduanya di jalur turun menuju fasilitas bawah tanah (jembatan ke Level 2).

Boku sudah tertangkap sejak awal. Asal-usul kunci di kalung tidak dijelaskan (misteri, tidak perlu ditambah penjelasan).

Latar misteri (hanya untuk pemahaman, TIDAK ditampilkan sebagai teks): hewan-hewan peka dipakai sindikat untuk proyek bawah tanah; kalung adalah pemancar. Level 1 hanya menunjukkan petunjuk visual: kandang rusak, rintihan dari boks truk, kalung logam, simbol akustik pada pintu.

## Aturan untuk AI yang mengerjakan
- Ubah atau buat hanya di folder yang sesuai peran di CONTRACT.md. JANGAN ubah src/sim/ dan tests/ bila Anda Gemini; JANGAN sentuh src/view/, src/character/, src/game/ bila Anda DeepSeek.
- Maks 300 baris per berkas.
- Tampilan karakter (Anya dan Boku) lewat antarmuka CharacterView; pengganti kapsul atau siluet dulu. Fisika dan hitbox TIDAK membaca tulang atau mesh.
- Nilai bertanda TUNE belum terukur: simpan di src/config/tuning.ts. Jangan mengarang nilai lompat; ukur dari fisika yang jadi dan laporkan.
- Level didefinisikan sebagai data (JSON di bawah), bukan ditulis tangan di scene.
- Satu tahap per giliran sesuai URUTAN KERJA. Laporkan fakta mentah; jangan klaim tampilan bagus.
- Tidak ada teks di layar. Interaksi memakai ikon glif, bukan kata. Simbol (mis. simbol akustik pada pintu) boleh, huruf tidak.
- Jangan merancang fungsi item saku atau kemampuan Boku sendiri.

## Koordinat
Satuan meter. x = ke kanan, y = atas, bidang main z = 0. Permukaan tanah y = 0. Posisi x/y prop dan platform adalah SUDUT KIRI-BAWAH kotaknya.

## SKEMA (TypeScript)
```ts
type Vec2 = { x: number; y: number };
type Level = {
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
```

## DATA LEVEL 1 v2.1
```json
{
  "id": "lv1", "name": "Hujan di Pagar", "version": 2.1,
  "bounds": { "minX": -5, "maxX": 185, "killY": -4 },
  "player": { "standH": 1.36, "crouchH": 0.9, "crawlH": 0.5, "reachUp": 1.66, "jumpApexH": 1.1, "jumpDistance": 3.0,
    "carry": { "handProp": { "id": "leash", "until": "dogFreed" }, "pocket": [] } },
  "spawn": { "x": 2, "y": 0 },
  "segments": [
    { "id": "s1", "name": "Tepi hutan dan pagar kawat", "x0": 0, "x1": 30, "teaches": ["move", "crouch", "crawl"], "audio": ["hujan deras", "angin malam", "langkah di tanah basah"] },
    { "id": "s2", "name": "Parit drainase dan kandang rusak", "x0": 30, "x1": 60, "teaches": ["run", "jump"], "audio": ["air parit mengalir", "guntur jauh", "angin di pipa dan kandang berkarat", "gonggongan tertahan dari balik dinding besi, samar"] },
    { "id": "s3", "name": "Inspeksi truk", "x0": 60, "x1": 105, "teaches": ["sneak", "hide", "crawlUnder", "timing"], "audio": ["dengung mesin truk", "decit lampu sorot", "rintihan hewan dari boks truk", "gonggongan makin jelas ke arah kanan", "hujan di bodi truk"] },
    { "id": "s4", "name": "Gudang karantina", "x0": 105, "x1": 145, "teaches": ["push", "hang", "climb", "hardLanding", "noise", "interact"], "audio": ["gesekan peti di tanah", "bot penjaga di atas", "rintihan gembira anjing", "gemerincing kalung logam"] },
    { "id": "s5", "name": "Kunci dan terowongan", "x0": 145, "x1": 180, "teaches": ["interact", "run", "companion", "ending"], "audio": ["sirine alarm", "pintu hidrolik menutup", "desis uap", "hujan luar terputus"] }
  ],
  "platforms": [
    { "id": "g1", "kind": "ground", "x": -5, "y": -3, "w": 42, "h": 3 },
    { "id": "g2", "kind": "ground", "x": 38.5, "y": -3, "w": 146.5, "h": 3 },
    { "id": "wall_w", "kind": "wall", "x": 113.8, "y": 0, "w": 0.2, "h": 2.8 },
    { "id": "roof_a", "kind": "roof", "x": 113.8, "y": 2.8, "w": 4.2, "h": 0.2, "hangableLeftEdge": true },
    { "id": "roof_b", "kind": "roof", "x": 120.5, "y": 2.8, "w": 19.5, "h": 0.2 },
    { "id": "wall_e", "kind": "wall", "x": 139.8, "y": 1.6, "w": 0.2, "h": 1.4 },
    { "id": "walkway", "kind": "catwalk", "x": 104, "y": 5.3, "w": 38, "h": 0.2 }
  ],
  "hazards": [
    { "id": "ditch", "kind": "water", "x": 37, "w": 1.5, "depth": 1.0, "onEnter": "respawn" }
  ],
  "props": [
    { "id": "sign1", "kind": "sign_post", "x": 8, "y": 0, "w": 0.4, "h": 2.2, "decor": true, "lore": "poster_siluet_anjing_tanpa_tulisan" },
    { "id": "fence1", "kind": "fence_gap", "x": 16, "y": 0, "w": 2, "h": 1.6, "crawlUnderClearance": 0.6, "lore": "bulu_putih_di_kawat" },
    { "id": "footprints1", "kind": "footprints", "x": 39, "y": 0, "w": 11, "h": 0.05, "decor": true },
    { "id": "cages1", "kind": "broken_cages", "x": 42, "y": 0, "w": 3, "h": 1.0, "decor": true, "lore": "kandang_terbuka_rusak" },
    { "id": "drums1", "kind": "drums", "x": 62, "y": 0, "w": 1.2, "h": 0.95, "hideSpot": true },
    { "id": "truck1", "kind": "truck", "x": 70, "y": 0, "w": 8, "h": 2.4, "crawlUnderClearance": 0.55, "hideSpot": true, "blocksSight": true, "lore": "rintihan_dari_boks" },
    { "id": "tower1", "kind": "tower", "x": 84, "y": 0, "w": 1.2, "h": 7 },
    { "id": "logistik1", "kind": "crate_stack", "x": 92, "y": 0, "w": 2.0, "h": 1.1, "hideSpot": true },
    { "id": "drums2", "kind": "drums", "x": 98, "y": 0, "w": 0.8, "h": 0.95, "hideSpot": true },
    { "id": "crate1", "kind": "crate", "x": 108, "y": 0, "w": 0.9, "h": 0.9, "pushable": true },
    { "id": "cage_dog", "kind": "cage", "x": 134, "y": 0, "w": 1.2, "h": 0.9, "interact": { "action": "openCage" } },
    { "id": "door_e", "kind": "door", "x": 139.8, "y": 0, "w": 0.2, "h": 1.6, "opensOn": "dogFreed" },
    { "id": "drain1", "kind": "drain", "x": 165, "y": 0, "w": 15, "h": 3, "lore": "simbol_akustik_pada_pintu" },
    { "id": "gate_panel", "kind": "gate_panel", "x": 169, "y": 0, "w": 0.3, "h": 1.2, "interact": { "action": "useKey", "requires": "key" } },
    { "id": "gate1", "kind": "gate", "x": 170, "y": 0, "w": 0.4, "h": 3.0, "opensOn": "gateUnlocked", "openGap": 1.0 }
  ],
  "searchlights": [
    { "id": "sl1", "pivot": { "x": 84, "y": 7 }, "enabled": true,
      "aim": { "fromX": 64, "toX": 100, "groundY": 0 },
      "sweepPeriodSec": 24, "endPauseSec": 1.5, "spotRadius": 2.2 }
  ],
  "sentries": [
    { "id": "guard1", "enabled": true, "walkwayY": 5.5,
      "patrol": { "xMin": 106, "xMax": 128, "speed": 0.9, "waitSec": 2.5 },
      "vision": { "rangeM": 9, "fovDeg": 45, "aimDownDeg": 40, "roofBlocksSight": true },
      "onAlarm": { "action": "turnToward", "targetX": 134, "holdSec": 3, "thenResume": true } }
  ],
  "companions": [
    { "id": "boku", "name": "Boku", "kind": "terrier", "appearsFromX": 125, "state": "caged", "cageProp": "cage_dog",
      "follow": { "offsetX": -1.3, "matchSpeed": true, "collides": false, "catchable": false },
      "abilities": [], "visual": "placeholder_silhouette" }
  ],
  "checkpoints": [
    { "id": "cp1", "x": 30, "y": 0, "flags": [] },
    { "id": "cp2", "x": 60, "y": 0, "flags": [] },
    { "id": "cp3", "x": 105, "y": 0, "flags": [] },
    { "id": "cp4", "x": 146, "y": 0, "flags": ["dogFreed", "hasKey", "alarmOn"] }
  ],
  "triggers": [
    { "id": "gateShut", "kind": "gateClose", "x": 172, "w": 1 },
    { "id": "end", "kind": "levelEnd", "x": 178, "w": 2 }
  ],
  "events": [
    { "id": "openCage", "on": "interact:cage_dog",
      "effects": ["emit:alarmStart", "boku.state=freed", "wait 2s (periksa kalung)", "grant:key", "emit:dogFreed", "boku.state=following"] },
    { "id": "alarmStart", "on": "emit:alarmStart",
      "effects": ["audio:sirine", "look:lampu biru berkedip di gudang dan terowongan", "guard1.onAlarm", "tanpa ancaman baru selain aturan guard1 (TUNE)"] },
    { "id": "dogFreedPocket", "on": "emit:dogFreed",
      "effects": ["leash: pindah dari tangan ke saku", "pocket.push({id:'leash', usable:false, note:'fungsi belum ditentukan'})"] },
    { "id": "gateUnlock", "on": "interact:gate_panel", "effects": ["consume:key", "emit:gateUnlocked", "gate1 terbuka hingga openGap"] },
    { "id": "gateClose", "on": "trigger:gateShut", "effects": ["gate1 menutup dan terkunci dalam 1.2s", "audio:hidrolik", "audio:hujan luar terputus"] }
  ],
  "rules": {
    "caughtAfterLitSec": 0.6,
    "noiseRadiusM": { "run": 8, "walk": 4, "sneak": 1.5, "push": 5 },
    "respawnFadeSec": 1.0,
    "caughtBy": ["light", "sentry"],
    "interactPrompt": "glyph",
    "noTextOnScreen": true
  },
  "look": {
    "layers": [
      { "id": "fg", "role": "fg_silhouette", "parallax": 1.3 },
      { "id": "play", "role": "play", "parallax": 1.0 },
      { "id": "bg", "role": "bg_haze", "parallax": 0.6 }
    ],
    "rain": true, "fogDensity": 0.04,
    "paletteNote": "hutan pinus gelap #040910 sampai biru-teal #5E819D; kabut dingin; lampu sorot putih dingin; lampu belakang truk merah redup; neon terowongan biru-putih; alarm biru berkedip; jaket Anya #8C3632 satu-satunya warna hangat besar; bulu putih Boku titik terang kedua; bidang main sedikit lebih terang dari latar",
    "cameraFollow": { "lookAheadM": 1.5, "viewWidthM": 16 }
  }
}
```

## Catatan bentuk level
- Gudang (x 113,8 sampai 140) setinggi 3,0 m, dengan lubang atap di x 118 sampai 120,5. Interior berlantai tanah (y = 0), tinggi bebas 2,8 m. Rute: dorong crate1 ke dinding barat (kotak peti berhenti di x = 112,9), naik ke peti, lompat, bergantung di tepi kiri roof_a, naik, jalan di atap, jatuh lewat lubang (pendaratan keras 3 m), lalu ke kandang Boku di x = 134. Pintu timur (door_e) terbuka setelah Boku dibebaskan.
- SYARAT KETINGGIAN: tanpa peti Anya TIDAK boleh mencapai atap (jumpApexH + reachUp < 3,0), dengan peti HARUS bisa (0,9 + jumpApexH + reachUp >= 3,0). Ukur lompat dan jangkauan dari fisika yang jadi; bila lompat terlalu tinggi, setel dulu sebelum menyentuh tinggi gudang.
- Parit selebar 1,5 m harus bisa dilompati dengan margin (jumpDistance >= 2,2).
- Penjaga di jembatan baja (y = 5,5) hanya melihat ke bawah dalam kerucut; atap menghalangi pandangan ke interior, kecuali lewat lubang atap (x 118 sampai 120,5). Saat alarm ia hanya berhenti dan menoleh ke targetX selama holdSec, lalu lanjut patroli; aturan tertangkap tidak berubah. Uji bahwa jendela waktu Anya keluar dari pintu timur (x = 139,8) adil.
- Boku: tidak terlihat sebelum x = 125. Setelah dibebaskan ia "following": offset -1,3 m, tanpa tabrakan, tidak bisa tertangkap, gerakan berskrip (bukan AI jalur). Tampilan siluet pengganti; model dan animasi anjing menyusul. abilities kosong di Level 1.
- Tali tuntun: prop di tangan Anya (tempel ke tulang tangan lewat antarmuka tampilan, tanpa fisika tali). Setelah dogFreed hilang dari tangan dan muncul sebagai ikon kecil di saku (usable false).
- Poster di sign1 tidak interaktif. Jeda kamera di depan poster adalah efek tampilan opsional (tahap G).
- Gerbang: setelah kunci dipakai, gerbang naik hingga celah 1,0 m: Anya harus jongkok (crouchH 0,9), Boku lewat. Setelah Anya melewati x = 172 gerbang menutup.
- Alarm hanya suara, lampu biru, dan reaksi menoleh penjaga; tidak ada ancaman baru dulu (TUNE).

## URUTAN KERJA (satu tahap per giliran, tiap tahap diuji pengguna)
A. Muat JSON, bangun geometri abu-abu (platform, dinding, prop, parit, gudang dengan lubang atap). Kamera ikut Anya. Laporkan jumlah objek per jenis.
B. Gerak: jalan, lari, lompat, jongkok, rangkak, pagar kawat (crawlH <= clearance), parit, titik simpan dengan flag, jatuh = muncul di titik simpan.
C. Peti didorong, bergantung di tepi, naik, pendaratan keras, uji syarat ketinggian.
D. Lampu sorot (tower1/sl1) dan truk: sembunyi di hideSpot, rangkak di kolong truk, deteksi cahaya, layar gelap sebentar lalu respawn.
E. Penjaga di jembatan baja, bunyi dorong peti (push 5 m), interior gudang, reaksi penjaga pada alarm.
F. Interaksi (kandang, panel gerbang), alarm dipicu openCage, kunci, tali ke saku, pintu timur, Boku siluet mengikuti, gerbang menutup, akhir level.
G. Tampilan: tiga lapis, hujan, kabut, cahaya, poster dan jejak. Audio per segmen.

## Kriteria selesai Level 1
- Dari x = 2 sampai pemicu akhir tanpa teks apa pun di layar.
- Tertangkap tidak pernah macet: kembali ke titik simpan dalam <= respawnFadeSec + 1 detik, dengan flag checkpoint (Boku bebas, kunci, alarm) dipulihkan.
- Tidak ada tempat Anya terjebak (uji dorong peti ke dinding, uji kembali ke area sebelum gudang).
- Level tetap berjalan bila model Anya atau Boku diganti tanpa mengubah fisika atau data level.