export type GreyboxCounts = {
  platform: number;
  prop: number;
  hazard: number;
  searchlight: number;
  sentry: number;
  companion: number;
  checkpoint: number;
  trigger: number;
};

export type DebugHudState = {
  fps: number;
  cameraX: number;
  counts: GreyboxCounts;
  validationErrorCount: number | null;
};

export class DebugHud {
  readonly enabled: boolean;
  private root: HTMLDivElement | null = null;
  private linesEl: HTMLPreElement | null = null;

  constructor() {
    const params = new URLSearchParams(window.location.search);
    this.enabled = params.get('debug') === '1';
    if (!this.enabled) return;

    const el = document.createElement('div');
    el.className =
      'fixed top-3 left-3 z-50 pointer-events-none select-none rounded bg-[#040910]/90 border border-slate-600/60 px-3 py-2 text-xs font-mono text-slate-200';
    const pre = document.createElement('pre');
    pre.className = 'm-0 leading-relaxed whitespace-pre';
    el.appendChild(pre);
    document.body.appendChild(el);
    this.root = el;
    this.linesEl = pre;
  }

  update(state: DebugHudState): void {
    if (!this.enabled || !this.linesEl) return;

    const { counts } = state;
    const validationText =
      state.validationErrorCount === null
        ? 'memuat...'
        : state.validationErrorCount === 0
          ? 'nol galat'
          : `${state.validationErrorCount} galat`;

    this.linesEl.textContent = [
      `FPS: ${Math.round(state.fps)}`,
      `Kamera X: ${state.cameraX.toFixed(2)} m`,
      `Objek: platform=${counts.platform} prop=${counts.prop} hazard=${counts.hazard} searchlight=${counts.searchlight}`,
      `       sentry=${counts.sentry} companion=${counts.companion} checkpoint=${counts.checkpoint} trigger=${counts.trigger}`,
      `Validasi: ${validationText}`,
    ].join('\n');
  }

  dispose(): void {
    if (this.root && this.root.parentNode) {
      this.root.parentNode.removeChild(this.root);
    }
    this.root = null;
    this.linesEl = null;
  }
}
