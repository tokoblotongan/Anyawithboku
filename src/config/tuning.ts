/**
 * Nilai bertanda TUNE belum terukur dari fisika yang jadi.
 * Nilai awal di sini berasal dari data acuan lv1.json atau konfigurasi tampilan Tahap A.
 */
export const TUNING = {
  // TUNE (akan diukur ulang pada tahap fisika B/C)
  playerReachUpM: 1.66,
  playerJumpApexHM: 1.1,
  playerJumpDistanceM: 3.0,
  pushableCrateMassKg: 45, // TUNE (tahap C)
  alarmExtraThreatEnabled: false, // TUNE (tahap E/F)

  // Konfigurasi tampilan & kamera Tahap A
  bgHex: 0x040910,
  greyboxDepthM: 0.3,
  cameraFovDeg: 35,
  cameraDefaultViewWidthM: 16,
  cameraBaseYM: 2.5,
  cameraNearM: 0.5,
  cameraFarM: 200,
  cameraPanSpeedMps: 14,
  axisTickMinorStepM: 1,
  axisTickMajorStepM: 10,
} as const;
