import * as THREE from 'three';
import { TUNING } from '../config/tuning';

export type GameSceneContext = {
  scene: THREE.Scene;
  renderer: THREE.WebGLRenderer;
  isSoftwareGl: boolean;
  resize: (width: number, height: number) => void;
  render: (camera: THREE.Camera) => void;
  scheduleNextFrame: (tick: () => void) => number;
  cancelScheduledFrame: (id: number) => void;
  dispose: () => void;
};

function detectSoftwareWebGL(): boolean {
  const probe = document.createElement('canvas');
  const gl = probe.getContext('webgl2');
  if (!gl) return true;
  const ext = gl.getExtension('WEBGL_debug_renderer_info');
  const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
  const gpu = String(gl.getParameter(param));
  gl.getExtension('WEBGL_lose_context')?.loseContext();
  return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
}

export function createGameScene(container: HTMLElement): GameSceneContext {
  const isSoftwareGl = detectSoftwareWebGL();
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(TUNING.bgHex);
  scene.fog = null;

  const renderer = new THREE.WebGLRenderer({
    antialias: !isSoftwareGl,
    powerPreference: 'high-performance',
  });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
  renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);
  container.appendChild(renderer.domElement);

  const hemiLight = new THREE.HemisphereLight(0x9fb8cc, 0x18222e, 0.9);
  scene.add(hemiLight);

  const dirLight = new THREE.DirectionalLight(0xdbeafe, 0.95);
  dirLight.position.set(-12, 24, 30);
  scene.add(dirLight);

  let disposed = false;

  const resize = (width: number, height: number): void => {
    const w = Math.max(width, 1);
    const h = Math.max(height, 1);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(w, h);
  };

  const render = (camera: THREE.Camera): void => {
    if (!disposed) {
      renderer.render(scene, camera);
    }
  };

  const scheduleNextFrame = (tick: () => void): number => {
    if (!isSoftwareGl) {
      return window.requestAnimationFrame(tick);
    }
    const gl = renderer.getContext() as WebGL2RenderingContext | null;
    if (!gl || typeof gl.fenceSync !== 'function') {
      return window.setTimeout(tick, 80);
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    let timerId = 0;
    const poll = (): void => {
      if (disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
      if (state === gl.UNSIGNALED) {
        timerId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        timerId = window.setTimeout(tick, 80);
      }
    };
    timerId = window.setTimeout(poll, 5);
    return timerId;
  };

  const cancelScheduledFrame = (id: number): void => {
    window.cancelAnimationFrame(id);
    window.clearTimeout(id);
  };

  const dispose = (): void => {
    disposed = true;
    renderer.dispose();
    if (renderer.domElement.parentNode === container) {
      container.removeChild(renderer.domElement);
    }
  };

  return {
    scene,
    renderer,
    isSoftwareGl,
    resize,
    render,
    scheduleNextFrame,
    cancelScheduledFrame,
    dispose,
  };
}
