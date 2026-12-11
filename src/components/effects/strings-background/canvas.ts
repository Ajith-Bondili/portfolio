import { createStrings, GLYPHS } from "./strings";

const FONT_PX = 12;
const LINE_HEIGHT = 1.35;
const ALPHA_LEVELS = 12;
const MAX_DT = 1 / 20;
const RUN = 32; // the atlas holds strips of this many repeated glyphs, so a run is one draw call
const STRIP_COLUMNS = 8;
const MAX_PANELS = 16;
/** Everything that sits on top of the canvas and hides it. */
const PANEL_SELECTOR = ".workspace-hint, .terminal-window, .taskbar";

export type Grid = {
  cols: number;
  rows: number;
  cellW: number;
  cellH: number;
};

export type Pointer = {
  x: number;
  y: number;
  prevX: number;
  prevY: number;
};

export type Frame = {
  level: Float32Array;
  glyph: Uint8Array;
  hidden: Uint8Array;
};

export type Layout = {
  rects: Float32Array;
  count: number;
  selected: number;
  version: number;
};

export function mountStringsBackground(canvas: HTMLCanvasElement): () => void {
  const ctx = canvas.getContext("2d", { alpha: true });
  const atlas = document.createElement("canvas");
  const atlasCtx = atlas.getContext("2d");
  if (!ctx || !atlasCtx) return () => undefined;

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const root = canvas.closest(".app-root") ?? document.body;

  const layout: Layout = {
    rects: new Float32Array(MAX_PANELS * 4),
    count: 0,
    selected: -1,
    version: 0,
  };
  const strings = createStrings(layout);

  let dpr = 0;
  let cw = 0; // cell size in device pixels (integers, so atlas copies are 1:1)
  let ch = 0;
  let grid: Grid = { cols: 0, rows: 0, cellW: 0, cellH: 0 };
  let frame: Frame = {
    level: new Float32Array(0),
    glyph: new Uint8Array(0),
    hidden: new Uint8Array(0),
  };

  const pointer: Pointer = {
    x: -999,
    y: -999,
    prevX: -999,
    prevY: -999,
  };
  let rawX = -999;
  let rawY = -999;
  let inside = false;
  let entered = false;

  function buildAtlas() {
    const style = getComputedStyle(canvas);
    const ink = style.getPropertyValue("--text").trim() || "#888";
    const alpha = parseFloat(style.getPropertyValue("--strings-alpha")) || 0.3;
    // One strip of RUN repeated glyphs per (glyph, opacity) pair, laid out in a table.
    atlas.width = STRIP_COLUMNS * RUN * cw;
    atlas.height = Math.ceil((GLYPHS.length * ALPHA_LEVELS) / STRIP_COLUMNS) * ch;
    atlasCtx!.clearRect(0, 0, atlas.width, atlas.height);
    atlasCtx!.font = `500 ${FONT_PX * dpr}px "JetBrains Mono", ui-monospace, monospace`;
    atlasCtx!.textAlign = "center";
    atlasCtx!.textBaseline = "middle";
    atlasCtx!.fillStyle = ink;
    for (let level = 0; level < ALPHA_LEVELS; level += 1) {
      // Ease the opacity curve so the faint end has more steps than the loud end.
      const t = (level + 1) / ALPHA_LEVELS;
      atlasCtx!.globalAlpha = alpha * t * t * (3 - 2 * t) * 0.85 + alpha * 0.15 * t;
      for (let g = 0; g < GLYPHS.length; g += 1) {
        const strip = g * ALPHA_LEVELS + level;
        const x = (strip % STRIP_COLUMNS) * RUN * cw;
        const y = Math.floor(strip / STRIP_COLUMNS) * ch;
        for (let n = 0; n < RUN; n += 1) atlasCtx!.fillText(GLYPHS[g], x + n * cw + cw / 2, y + ch / 2);
      }
    }
    atlasCtx!.globalAlpha = 1;
    redraw = true;
  }

  /**
   * Re-measures the canvas. The simulation only restarts when the grid really changed:
   * phone browsers fire `resize` every time the URL bar slides, and the canvas is sized
   * in `lvh` so those events leave the grid alone.
   */
  function resize(force = false) {
    const nextDpr = Math.min(window.devicePixelRatio || 1, 2);
    atlasCtx!.font = `500 ${FONT_PX * nextDpr}px "JetBrains Mono", ui-monospace, monospace`;
    const nextCw = Math.max(1, Math.round(atlasCtx!.measureText("M").width));
    const nextCh = Math.max(1, Math.round(FONT_PX * LINE_HEIGHT * nextDpr));
    const pixelW = Math.ceil(canvas.clientWidth * nextDpr);
    const pixelH = Math.ceil(canvas.clientHeight * nextDpr);
    const cols = Math.ceil(pixelW / nextCw);
    const rows = Math.ceil(pixelH / nextCh);

    const sameGrid = cols === grid.cols && rows === grid.rows && nextCw === cw && nextCh === ch && nextDpr === dpr;
    if (sameGrid && !force && pixelW === canvas.width && pixelH === canvas.height) return;

    dpr = nextDpr;
    cw = nextCw;
    ch = nextCh;
    canvas.width = pixelW;
    canvas.height = pixelH;
    buildAtlas();
    layoutDirty = true;
    if (sameGrid) return; // the existing simulation still fits the canvas

    grid = { cols, rows, cellW: cw / dpr, cellH: ch / dpr };
    frame = {
      level: new Float32Array(cols * rows),
      glyph: new Uint8Array(cols * rows),
      hidden: new Uint8Array(cols * rows),
    };
    maskStale = true;
    strings.init(grid);
    entered = true;
  }

  let redraw = true; // theme and layout changes are visible even when the strings are idle
  let layoutDirty = true;
  let maskStale = true; // a new frame buffer needs its hidden mask rebuilt even if nothing moved
  let layoutCheckedAt = -Infinity;
  const measured = new Float32Array(MAX_PANELS * 4);

  function measureLayout(now: number) {
    // The observer below flags real changes; the timer is a net for anything it can't see
    // (CSS transitions, images loading in).
    if (!layoutDirty && now - layoutCheckedAt < 500) return;
    layoutDirty = false;
    layoutCheckedAt = now;
    if (grid.cellW === 0) return;

    const panels = root.querySelectorAll(PANEL_SELECTOR);
    const count = Math.min(panels.length, MAX_PANELS);
    let selected = -1;
    for (let k = 0; k < count; k += 1) {
      const rect = panels[k].getBoundingClientRect();
      measured[k * 4] = rect.left / grid.cellW;
      measured[k * 4 + 1] = rect.top / grid.cellH;
      measured[k * 4 + 2] = rect.right / grid.cellW;
      measured[k * 4 + 3] = rect.bottom / grid.cellH;
      if (panels[k].classList.contains("terminal-window-selected")) selected = k;
    }
    layout.selected = selected;

    let moved = maskStale || count !== layout.count;
    maskStale = false;
    for (let k = 0; k < count * 4 && !moved; k += 1) {
      if (Math.abs(measured[k] - layout.rects[k]) > 0.02) moved = true;
    }
    if (!moved) return;

    layout.rects.set(measured);
    layout.count = count;
    layout.version += 1;
    redraw = true;

    // Cells well inside a panel can't be seen. Keep a one-cell rim so the panel's own
    // blur still has glyphs to soften at its edge.
    const { cols, rows } = grid;
    const hidden = frame.hidden;
    hidden.fill(0);
    for (let k = 0; k < count; k += 1) {
      const c0 = Math.max(0, Math.ceil(measured[k * 4] + 1));
      const c1 = Math.min(cols - 1, Math.floor(measured[k * 4 + 2] - 2));
      const r0 = Math.max(0, Math.ceil(measured[k * 4 + 1] + 0.5));
      const r1 = Math.min(rows - 1, Math.floor(measured[k * 4 + 3] - 1.5));
      if (c0 > c1 || r0 > r1) continue;
      for (let r = r0; r <= r1; r += 1) hidden.fill(1, r * cols + c0, r * cols + c1 + 1);
    }
  }

  function updatePointer() {
    const x = rawX / grid.cellW;
    const y = rawY / grid.cellH;
    // Entering or resizing must not pluck everything between the old and new positions.
    pointer.prevX = entered ? x : pointer.x;
    pointer.prevY = entered ? y : pointer.y;
    pointer.x = x;
    pointer.y = y;
    entered = false;
  }

  function draw() {
    ctx!.clearRect(0, 0, canvas.width, canvas.height);
    const { cols, rows } = grid;
    const { level, glyph, hidden } = frame;
    const stripW = RUN * cw;

    for (let r = 0; r < rows; r += 1) {
      const rowOffset = r * cols;
      const y = r * ch;
      let c = 0;
      while (c < cols) {
        const i = rowOffset + c;
        const value = level[i];
        if (value < 0.08 || hidden[i]) {
          c += 1; // too faint to see, or under a window
          continue;
        }
        const v = value > 1 ? 1 : value;
        const g = glyph[i];
        const a = Math.min(ALPHA_LEVELS - 1, Math.floor(v * ALPHA_LEVELS));

        // Extend over neighbours that would draw the identical glyph at the same opacity.
        let run = 1;
        while (run < RUN && c + run < cols) {
          const j = i + run;
          const next = level[j];
          if (next < 0.08 || hidden[j]) break;
          const nv = next > 1 ? 1 : next;
          if (glyph[j] !== g || Math.min(ALPHA_LEVELS - 1, Math.floor(nv * ALPHA_LEVELS)) !== a) break;
          run += 1;
        }

        const strip = g * ALPHA_LEVELS + a;
        const sx = (strip % STRIP_COLUMNS) * stripW;
        const sy = Math.floor(strip / STRIP_COLUMNS) * ch;
        ctx!.drawImage(atlas, sx, sy, run * cw, ch, c * cw, y, run * cw, ch);
        c += run;
      }
    }
  }

  let raf = 0;
  let last = performance.now();
  let time = 0;

  function tick(now: number) {
    raf = requestAnimationFrame(tick);
    const dt = Math.min(MAX_DT, Math.max(0, (now - last) / 1000));
    last = now;
    time += dt;

    measureLayout(now);
    updatePointer();
    const changed = strings.update(dt, time, pointer, frame);
    if (changed || redraw) {
      draw();
      redraw = false;
    }
  }

  function renderStill() {
    measureLayout(performance.now());
    if (!redraw) return;
    strings.renderStill(frame);
    draw();
    redraw = false;
  }

  function start() {
    cancelAnimationFrame(raf);
    cancelAnimationFrame(stillFrame);
    if (reducedMotion.matches) {
      redraw = true;
      renderStill();
      return;
    }
    last = performance.now();
    entered = true;
    raf = requestAnimationFrame(tick);
  }

  const onPointerMove = (event: PointerEvent) => {
    if (!inside) entered = true;
    rawX = event.clientX;
    rawY = event.clientY;
    inside = true;
  };
  const onKeyDown = (event: KeyboardEvent) => {
    if (!reducedMotion.matches) strings.onKeyDown(event);
  };
  const onLeave = () => {
    inside = false;
  };
  const onVisibility = () => {
    // rAF pauses in hidden tabs; restart the clock so we don't simulate the gap.
    if (!document.hidden) last = performance.now();
  };
  const onScroll = () => {
    layoutDirty = true;
    if (reducedMotion.matches) scheduleStill();
  };

  let stillFrame = 0;
  function scheduleStill() {
    cancelAnimationFrame(stillFrame);
    stillFrame = requestAnimationFrame(renderStill);
  }

  let resizeTimer = 0;
  const onResize = () => {
    window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(() => {
      resize();
      layoutDirty = true;
      if (reducedMotion.matches) renderStill();
    }, 120);
  };

  // One observer for the two things the DOM can tell us: the theme class changed (new ink
  // colour), or windows moved / focus changed (new layout).
  const observer = new MutationObserver((records) => {
    layoutDirty = true;
    if (records.some((record) => record.target === root && record.type === "attributes")) {
      buildAtlas();
    }
    if (reducedMotion.matches) scheduleStill();
  });
  observer.observe(root, { attributes: true, attributeFilter: ["class"], childList: true, subtree: true });

  // Dragging the window to a display with a different pixel density fires no resize.
  let densityQuery: MediaQueryList | null = null;
  const watchDensity = () => {
    densityQuery?.removeEventListener("change", onDensityChange);
    densityQuery = window.matchMedia(`(resolution: ${window.devicePixelRatio}dppx)`);
    densityQuery.addEventListener("change", onDensityChange);
  };
  function onDensityChange() {
    watchDensity();
    onResize();
  }
  watchDensity();

  window.addEventListener("pointermove", onPointerMove, { passive: true });
  window.addEventListener("keydown", onKeyDown);
  window.addEventListener("pointercancel", onLeave, { passive: true }); // touch scroll took over
  window.addEventListener("blur", onLeave);
  document.documentElement.addEventListener("pointerleave", onLeave);
  document.addEventListener("visibilitychange", onVisibility);
  window.addEventListener("scroll", onScroll, { passive: true, capture: true });
  window.addEventListener("resize", onResize);
  reducedMotion.addEventListener("change", start);

  resize(true);
  start();

  // The webfont may arrive after first paint; rebuild the atlas with the real glyphs.
  let disposed = false;
  document.fonts
    .load(`500 ${FONT_PX}px "JetBrains Mono"`)
    .then(() => {
      if (disposed) return;
      resize(true);
      if (reducedMotion.matches) renderStill();
    })
    .catch(() => undefined);

  return () => {
    disposed = true;
    cancelAnimationFrame(raf);
    cancelAnimationFrame(stillFrame);
    window.clearTimeout(resizeTimer);
    observer.disconnect();
    densityQuery?.removeEventListener("change", onDensityChange);
    window.removeEventListener("pointermove", onPointerMove);
    window.removeEventListener("keydown", onKeyDown);
    window.removeEventListener("pointercancel", onLeave);
    window.removeEventListener("blur", onLeave);
    document.documentElement.removeEventListener("pointerleave", onLeave);
    document.removeEventListener("visibilitychange", onVisibility);
    window.removeEventListener("scroll", onScroll, { capture: true });
    window.removeEventListener("resize", onResize);
    reducedMotion.removeEventListener("change", start);
  };
}
