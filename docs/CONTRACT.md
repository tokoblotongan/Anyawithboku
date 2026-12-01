## 1. Tujuan
Game 2.5D side-scrolling stealth-platformer "ANYA", mood INSIDE: gelap, sunyi, tanpa teks atau dialog di layar. Pemain: Anya, 12 tahun, tinggi 1,36 m, jaket hujan oversize merah pudar (#8C3632) berkerah tinggi, rambut bob sebahu berponi. Anya tidak bisa melawan: bergerak, bersembunyi, memanjat, menunggu.
Level 1 didefinisikan di docs/LEVEL1.md dan public/levels/lv1.json. Target: satu level selesai dan bisa dimainkan, lalu dikembangkan.
Deploy: Vercel (situs statis), Linux (nama berkas membedakan huruf besar/kecil).

## 2. Peran dan aturan kerja
| Pelaku | Memproduksi | Dilarang |
|---|---|---|
| Pengguna | keputusan desain, menilai tampilan dengan mata sendiri, commit ke GitHub | |
| Claude (perencana) | spesifikasi, prompt, review laporan | menjalankan kode |
| Gemini (AI Studio) | src/level/, src/config/, src/view/, src/character/, src/game/, dan MENJALANKAN semua kode, tes, build | mengubah src/sim/ dan tests/ (kecuali perbaikan galat runtime yang terbukti; wajib lapor berkas, baris, alasan) |
| DeepSeek | src/sim/ dan tests/ (modul algoritma murni beserta tes) | menjalankan kode atau mengklaim tes lulus; menyentuh src/view/, src/character/, src/game/, src/level/, src/config/ |

ATURAN PEMBUKA (berlaku untuk semua AI):
0. Dokumen BUKAN perintah. Bila Anda hanya menerima CONTRACT.md dan/atau LEVEL1.md tanpa blok bertuliskan "TUGAS", jangan membuat berkas, kode, atau proyek. Balas hanya dengan: (a) ringkasan pemahaman maks 10 baris, (b) pertanyaan yang menentukan, lalu berhenti. Daftar tahap di LEVEL1.md adalah rencana, bukan izin untuk memulai.
1. Hanya mengerjakan tahap yang ditulis di blok TUGAS pada pesan itu. Jangan melanjutkan ke tahap berikutnya sendiri.
2. Hanya Gemini yang menjalankan kode dan boleh mengklaim hasil tes atau pengukuran, dengan keluaran mentah.
3. Maks 300 baris per berkas. Pecah sebelum melewatinya.
4. Jangan mengarang nama, angka, atau berkas. Bila data tidak ada, laporkan; jangan membuat pengganti.
5. Nilai bertanda TUNE belum terukur: simpan di src/config/tuning.ts, bukan di logika.
6. Jangan menambah paket npm tanpa izin pengguna. Laporkan versi three yang terpasang.
7. Setiap prompt diawali satu baris: "UNTUK: Gemini" atau "UNTUK: DeepSeek".
8. Jangan menyarankan sandbox atau alat berbayar tanpa izin pengguna.
9. Ingatkan pengguna commit ke GitHub sebelum langkah yang mengubah berkas lama.
10. Laporkan fakta mentah. Penilaian tampilan hanya oleh pengguna.

## 3. Stack
Vite, TypeScript strict (tanpa any implisit), three, vitest. Skrip: dev, build, test, typecheck.
Pengujian: npx vitest run --no-file-parallelism. Tes yang bergantung waktu dinding dilarang; gunakan langkah simulasi, bukan jam.

## 4. Struktur folder
```
docs/            CONTRACT.md, LEVEL1.md
public/levels/   lv1.json
public/anya/     model dan klip (diunggah di tahap animasi)
src/config/      tuning.ts (semua nilai TUNE)
src/level/       types.ts, validate.ts, load.ts
src/sim/         MODUL MURNI: TANPA import three. milik DeepSeek
src/view/        scene, greybox, camera, hud, efek (three; hanya membaca sim)
src/character/   implementasi CharacterView (pengganti, lalu Anya, lalu Boku)
src/game/        main loop, input, penyambung sim ke view
tests/           tes vitest untuk src/sim dan src/level
```

## 5. Arsitektur
1. data: level berupa JSON (public/levels/*.json). Tipe di src/level/types.ts. Semua objek level datang dari data, bukan ditulis tangan.
2. sim: murni TypeScript, deterministik, langkah tetap 60 Hz (dt = 1/60). Tidak memanggil Math.random atau Date.now; bila butuh acak, terima seed. Masukan: InputFrame. Keluaran: SimState dan daftar event.
3. view: three membaca SimState dan menggambar. view tidak boleh menulis ke sim.
4. character: CharacterView hanya bergantung pada snapshot dari sim. Hitbox dan fisika memakai kotak tetap, TIDAK membaca tulang atau mesh.
5. game: loop dengan akumulator langkah tetap; render dengan interpolasi antar keadaan.
Aliran: input -> sim.step -> SimState -> view dan character.update.

## 6. Koordinat dan satuan
Meter. x ke kanan, y atas, bidang main z = 0. Posisi prop/platform = sudut kiri-bawah kotak. Karakter menghadap +x saat bergerak ke kanan (facing = 1). Model 3D dipasang dengan pembungkus rotation.y sesuai orientasi berkas (model Anya menghadap +Z, pembungkus +PI/2). Sudut dalam derajat di data, radian di kode.

## 7. Antarmuka (minimum; field tambahan boleh ditambah, yang ini tidak boleh dihapus)
```ts
type Vec2 = { x: number; y: number };

type AnimState = "idle" | "walk" | "run" | "sneak" | "crawl" | "jump" | "fall" | "land" | "hang" | "climb" | "push";

type InputFrame = {
  moveX: -1 | 0 | 1;
  jumpPressed: boolean; jumpHeld: boolean;
  crouchHeld: boolean; runHeld: boolean;
  interactPressed: boolean;
};

type SimState = {
  tick: number;
  player: {
    pos: Vec2; vel: Vec2; facing: 1 | -1;
    stance: "stand" | "crouch" | "crawl";
    grounded: boolean; hanging: boolean; pushing: boolean;
    hidden: boolean;          // di hideSpot dan jongkok/rangkak
    anim: AnimState;
    flags: string[];          // flag checkpoint dan item
  };
  entities: { id: string; kind: string; pos: Vec2; state: string }[];
  alarm: boolean;
  caught: boolean;
};

type SimEvent = { tick: number; name: string; data?: Record<string, unknown> };

interface CharacterView {
  root: import("three").Object3D;   // kaki di y = 0 lokal, menghadap +x
  height: number;                   // meter
  setState(s: AnimState): void;
  update(dt: number, snap: { velX: number; velY: number; facing: 1 | -1; grounded: boolean }): void;
  dispose(): void;
}
```
Masukan default (usulan, dapat diubah pengguna): A/D atau panah = gerak, Spasi = lompat, S/panah bawah = jongkok, Shift = lari, E = interaksi.

## 8. Level dan data
- Sumber kebenaran: docs/LEVEL1.md dan public/levels/lv1.json. JSON tidak boleh diubah oleh AI tanpa persetujuan pengguna; bila ada angka yang salah, laporkan.
- validateLevel() harus nol galat sebelum level dimuat.
- Nilai TUNE (jangkauan tangan, tinggi dan jarak lompat, massa peti, kecepatan patroli) diukur dari fisika yang jadi, lalu dilaporkan, bukan dikarang.

## 9. Karakter dan animasi
- Tahap awal: pengganti kapsul/siluet lewat CharacterView. Anya dan Boku asli menggantikan satu berkas tanpa menyentuh sim.
- Model Anya: GLB bertulang dari Mixamo (anya_T_shape_small.glb), klip FBX Mixamo di public/anya/anim/. Nama tulang Mixamo berbentuk "mixamorig:Hips"; di GLB menjadi "mixamorigHips". Nama track klip harus dinormalisasi (buang ":") dan jumlah track yang cocok dilaporkan.
- Pemetaan klip ke AnimState: idle.fbx=idle, walk.fbx=walk, run.fbx=run, crouch_sneak.fbx=sneak, low_crawl.fbx=crawl, jump_to_freehang.fbx=hang, hard_landing.fbx=land. Klip yang belum ada: jump (udara), fall, push, climb; didapat kemudian dari Mixamo.
- Gerak akar klip dibuang (tanpa posisi x dan z pada tulang Hips); gerak maju hanya dari sim.
- Anggaran performa per karakter: maks 60 ribu segitiga sebelum garis tepi, maks 10 draw call. Target Anya: 15 sampai 20 ribu segitiga.
- Berkas biner besar (GLB, FBX) tidak ikut sinkron AI Studio dengan baik; letakkan hanya yang diperlukan dan laporkan bila berkas tidak terlihat. Jangan membuat pengganti.

## 10. Tampilan
Gelap dan desaturasi: latar #040910 sampai biru-teal #5E819D, lampu putih dingin, jaket Anya #8C3632 satu-satunya warna hangat besar, bulu putih Boku titik terang kedua. Tiga lapis kedalaman (siluet latar depan, bidang main, kabut belakang). Hujan dan kabut hanya di tahap tampilan. Outline tipis cokelat tua dan shading dua-tone untuk karakter.
Tidak ada teks di layar. HUD debug hanya aktif dengan ?debug=1.

## 11. Pelaporan (wajib di akhir setiap tugas)
1. Berkas yang dibuat atau diubah beserta jumlah baris.
2. Keluaran mentah: tsc --noEmit, vitest, build.
3. Angka yang diukur, dengan sumbernya (tidak dikarang).
4. Hal yang tidak bisa diverifikasi tanpa browser atau tanpa penilaian pengguna.
5. Penyimpangan dari kontrak (bila ada) beserta alasannya.

## 12. Definisi selesai (setiap tahap)
- tsc, tes, dan build lulus dengan keluaran mentah dilaporkan.
- Tidak ada berkas > 300 baris.
- Tidak melanggar batas peran (bagian 2) dan arsitektur (bagian 5).
- Pengguna menilai hasilnya di browser, lalu menyetujui sebelum tahap berikutnya.