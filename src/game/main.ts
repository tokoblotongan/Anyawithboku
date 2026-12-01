import '../index.css';
import { LevelValidationError, loadLevel } from '../level/load';
import { LevelCamera } from '../view/camera';
import { buildGreyboxLevel, type GreyboxBuildResult } from '../view/greybox';
import { DebugHud, type GreyboxCounts } from '../view/hud';
import { createGameScene } from '../view/scene';

const EMPTY_COUNTS: GreyboxCounts = {
  platform: 0,
  prop: 0,
  hazard: 0,
  searchlight: 0,
  sentry: 0,
  companion: 0,
  checkpoint: 0,
  trigger: 0,
};

function createPanInput(): { getAxis: () => -1 | 0 | 1; dispose: () => void } {
  const pressed = new Set<string>();

  const onKeyDown = (e: KeyboardEvent): void => {
    if (e.code === 'ArrowLeft' || e.code === 'KeyA' || e.code === 'ArrowRight' || e.code === 'KeyD') {
      pressed.add(e.code);
    }
  };
  const onKeyUp = (e: KeyboardEvent): void => {
    pressed.delete(e.code);
  };
  const onBlur = (): void => {
    pressed.clear();
  };

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onBlur);

  return {
    getAxis: (): -1 | 0 | 1 => {
      const left = pressed.has('ArrowLeft') || pressed.has('KeyA');
      const right = pressed.has('ArrowRight') || pressed.has('KeyD');
      if (left && !right) return -1;
      if (right && !left) return 1;
      return 0;
    },
    dispose: (): void => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    },
  };
}

async function bootstrap(): Promise<void> {
  const container = document.getElementById('root') ?? document.body;
  const ctx = createGameScene(container);
  const levelCam = new LevelCamera(window.innerWidth / Math.max(window.innerHeight, 1));
  const hud = new DebugHud();
  const panInput = createPanInput();

  let greybox: GreyboxBuildResult | null = null;
  let counts: GreyboxCounts = EMPTY_COUNTS;
  let validationErrorCount: number | null = null;

  const onResize = (): void => {
    const w = window.innerWidth;
    const h = Math.max(window.innerHeight, 1);
    ctx.resize(w, h);
    levelCam.setAspect(w / h);
  };
  window.addEventListener('resize', onResize);

  try {
    const loaded = await loadLevel('/levels/lv1.json');
    validationErrorCount = loaded.errors.length;
    levelCam.setBounds(loaded.level.bounds.minX, loaded.level.bounds.maxX);
    levelCam.setViewWidthM(loaded.level.look.cameraFollow.viewWidthM);
    levelCam.setX(loaded.level.spawn.x);

    greybox = buildGreyboxLevel(loaded.level);
    counts = greybox.counts;
    ctx.scene.add(greybox.group);
  } catch (err) {
    if (err instanceof LevelValidationError) {
      validationErrorCount = err.errors.length;
    } else {
      console.error('Gagal menginisialisasi level:', err);
    }
    hud.update({
      fps: 0,
      cameraX: levelCam.getX(),
      counts,
      validationErrorCount,
    });
    ctx.render(levelCam.camera);
    return;
  }

  let frameId = 0;
  let prevTimeMs = performance.now();
  let fpsSmoothed = 60;

  const tick = (): void => {
    const nowMs = performance.now();
    const dt = Math.min((nowMs - prevTimeMs) / 1000, 0.1);
    prevTimeMs = nowMs;

    if (dt > 0) {
      const instantFps = 1 / dt;
      fpsSmoothed = fpsSmoothed * 0.9 + instantFps * 0.1;
    }

    levelCam.update(dt, panInput.getAxis());
    ctx.render(levelCam.camera);
    hud.update({
      fps: fpsSmoothed,
      cameraX: levelCam.getX(),
      counts,
      validationErrorCount,
    });

    frameId = ctx.scheduleNextFrame(tick);
  };

  frameId = ctx.scheduleNextFrame(tick);

  window.addEventListener('beforeunload', () => {
    ctx.cancelScheduledFrame(frameId);
    window.removeEventListener('resize', onResize);
    panInput.dispose();
    greybox?.dispose();
    hud.dispose();
    ctx.dispose();
  });
}

void bootstrap();
