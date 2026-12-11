import type { Frame, Grid, Layout, Pointer } from "./canvas";

const GAP = 2; // rows between strings
const STEP = 1 / 120; // fixed physics step; two per frame at 60 Hz
const MAX_STEPS = 4;
const SPEED_MIN = 70; // wave speed along a string, in columns per second
const SPEED_RANGE = 45; // each string is tuned a little differently
const DAMPING = 0.5; // per second: a pluck rings for roughly five seconds
const QUIET_DAMPING = 6; // per second, once a string moves too little to change a glyph
const QUIET_BELOW = 0.12; // on the same scale as the glow below
const REST_BELOW = 0.025; // under this a string is drawn exactly like one at rest
const SWING_GLOW = 0.9; // how much displacement brightens a string
const SPEED_GLOW = 6; // how much speed does
const STIFFNESS_LOSS = 0.06; // sharp kinks fade faster than broad waves, as on a real string
const MAX_SWING = 2.2; // rows
const PLUCK_WIDTH = 8; // columns
const REST_LEVEL = 0.4;
const GLOW = 0.55; // a moving string is drawn brighter
const REVEAL_SECONDS = 0.9;

function hash2(x: number, y: number): number {
  let h = (x * 374761393 + y * 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}

/**
 * Typing plays the strings. Given the key that was pressed (a single character such as
 * "a" or "7"), decide where it plucks. Both answers are fractions from 0 to 1:
 * `string` picks which string (0 = the top one, 1 = the bottom one) and `along` picks
 * where on it (0 = left edge of the screen, 1 = right edge).
 */
function keyToPluck(key: string): { string: number; along: number } {
  const code = key.toLowerCase().charCodeAt(0);
  return { string: hash2(code, 3), along: hash2(code, 11) };
}

function smooth01(t: number): number {
  if (t <= 0) return 0;
  if (t >= 1) return 1;
  return t * t * (3 - 2 * t);
}

type Pluck = { at: number; string: number; col: number; amount: number };

export const GLYPHS = "-¯_";
const DASH = 0;
const MACRON = 1;
const UNDERSCORE = 2;

export function createStrings(layout: Layout) {

  let grid: Grid;
  let cols = 0;
  let count = 0;
  let u = new Float32Array(0); // displacement in rows, [string * cols + col]
  let v = new Float32Array(0); // displacement per physics step
  let tension = new Float32Array(0); // (wave speed × step)² per string; must stay below 1
  let quiet = new Uint8Array(0); // 1 while a string is only trembling invisibly
  let playable: number[] = []; // strings with enough showing to be worth plucking
  let seenVersion = -1;
  let drawnVersion = -1;

  let accumulator = 0;
  let queue: Pluck[] = [];
  let nextBreeze = 2;
  let lastSelected = -2;
  let born = -1;
  let now = 0;
  let latestHidden: Uint8Array = new Uint8Array(0);
  let awake = true; // false once every string has come to rest; nothing is redrawn then
  let peak = 0; // the most any string moved in the last physics step

  const restRow = (string: number) => string * GAP + 1;

  function pluck(string: number, col: number, amount: number) {
    if (string < 0 || string >= count) return;
    awake = true;
    const base = string * cols;
    const c0 = Math.max(1, Math.floor(col - PLUCK_WIDTH * 3));
    const c1 = Math.min(cols - 2, Math.ceil(col + PLUCK_WIDTH * 3));
    for (let c = c0; c <= c1; c += 1) {
      const d = (c - col) / PLUCK_WIDTH;
      const next = u[base + c] + amount * Math.exp(-d * d);
      u[base + c] = next > MAX_SWING ? MAX_SWING : next < -MAX_SWING ? -MAX_SWING : next;
    }
  }

  /** The `along`-th visible column of a string (0..1), so plucks land where they show. */
  function visibleCol(string: number, along: number): number {
    const rowStart = restRow(string) * cols;
    let visible = 0;
    for (let c = 1; c < cols - 1; c += 1) if (!latestHidden[rowStart + c]) visible += 1;
    if (visible === 0) return 1 + along * (cols - 3);
    let target = Math.floor(along * (visible - 1));
    for (let c = 1; c < cols - 1; c += 1) {
      if (latestHidden[rowStart + c]) continue;
      if (target === 0) return c;
      target -= 1;
    }
    return cols / 2;
  }

  function findPlayable() {
    seenVersion = layout.version;
    playable = [];
    for (let k = 0; k < count; k += 1) {
      const rowStart = restRow(k) * cols;
      let visible = 0;
      for (let c = 0; c < cols; c += 1) if (!latestHidden[rowStart + c]) visible += 1;
      if (visible > cols * 0.4) playable.push(k);
    }
    if (playable.length === 0) for (let k = 0; k < count; k += 1) playable.push(k);
  }

  function stepStrings() {
    peak = 0;
    for (let k = 0; k < count; k += 1) {
      const base = k * cols;
      const t = tension[k];
      // A string that no longer moves enough to change a glyph is stopped quickly,
      // instead of trembling unseen for another ten seconds.
      const keep = 1 - (quiet[k] ? QUIET_DAMPING : DAMPING) * STEP;
      let stringPeak = 0;
      for (let c = 1; c < cols - 1; c += 1) {
        const i = base + c;
        const pull = t * (u[i - 1] + u[i + 1] - 2 * u[i]);
        const loss = STIFFNESS_LOSS * (v[i - 1] + v[i + 1] - 2 * v[i]);
        v[i] = (v[i] + pull + loss) * keep;
      }
      for (let c = 1; c < cols - 1; c += 1) {
        const i = base + c;
        u[i] += v[i];
        const motion = Math.abs(u[i]) * SWING_GLOW + Math.abs(v[i]) * SPEED_GLOW;
        if (motion > stringPeak) stringPeak = motion;
      }
      quiet[k] = stringPeak < QUIET_BELOW ? 1 : 0;
      if (stringPeak > peak) peak = stringPeak;
    }
  }

  /** Every string the cursor crossed since the last frame gets plucked where it crossed. */
  function pluckWithPointer(pointer: Pointer, dt: number) {
    const y0 = pointer.prevY;
    const y1 = pointer.y;
    if (y0 === y1 || dt <= 0 || pointer.x < 0) return;
    const down = y1 > y0;
    const speed = Math.abs(y1 - y0) / dt; // rows per second
    const strength = Math.min(MAX_SWING, 0.7 + speed * 0.04);
    const first = Math.ceil((Math.min(y0, y1) - 1.5) / GAP);
    const last = Math.floor((Math.max(y0, y1) - 1.5) / GAP);
    for (let k = Math.max(0, first); k <= Math.min(count - 1, last); k += 1) {
      const t = (k * GAP + 1.5 - y0) / (y1 - y0);
      const col = pointer.prevX + (pointer.x - pointer.prevX) * t;
      if (col < 0 || col >= cols) continue;
      // Strings behind a window still sound, but softly: you see it at the edges.
      const covered = latestHidden[restRow(k) * cols + Math.floor(col)] === 1;
      pluck(k, col, (down ? 1 : -1) * strength * (covered ? 0.45 : 1));
    }
  }

  function onKeyDown(event: KeyboardEvent) {
    if (event.key.length !== 1 || event.key === " " || event.metaKey || event.ctrlKey || event.altKey) return;
    if (count === 0 || playable.length === 0) return;
    const where = keyToPluck(event.key);
    const pick = Math.min(playable.length - 1, Math.max(0, Math.floor(where.string * playable.length)));
    const string = playable[pick];
    const col = visibleCol(string, Math.min(1, Math.max(0, where.along)));
    queue.push({ at: now, string, col, amount: string % 2 === 0 ? 1.4 : -1.4 });
  }

  return {
    init(nextGrid: Grid) {
      grid = nextGrid;
      cols = grid.cols;
      count = Math.max(0, Math.floor((grid.rows - 1) / GAP));
      u = new Float32Array(count * cols);
      v = new Float32Array(count * cols);
      tension = new Float32Array(count);
      quiet = new Uint8Array(count);
      awake = true;
      peak = 0;
      drawnVersion = -1;
      for (let k = 0; k < count; k += 1) {
        const speed = SPEED_MIN + SPEED_RANGE * hash2(k, 5);
        tension[k] = (speed * STEP) ** 2;
      }
      seenVersion = -1;
      queue = [];
      accumulator = 0;
    },

    update(dt: number, time: number, pointer: Pointer, frame: Frame) {
      const { hidden } = frame;
      now = time;
      latestHidden = hidden;
      if (born < 0) born = time;
      if (seenVersion !== layout.version) findPlayable();

      pluckWithPointer(pointer, dt);

      // A breeze: now and then one soft pluck somewhere it can be seen, and sometimes a
      // gust that runs across a few neighbouring strings. This is what keeps coming back.
      nextBreeze -= dt;
      if (nextBreeze <= 0 && playable.length > 0) {
        const start = Math.floor(Math.random() * playable.length);
        const along = Math.random();
        const gust = Math.random() < 0.3 ? Math.min(4, playable.length) : 1;
        for (let n = 0; n < gust; n += 1) {
          const string = playable[(start + n) % playable.length];
          queue.push({
            at: time + n * 0.14,
            string,
            col: visibleCol(string, Math.min(1, along + n * 0.02)),
            amount: (n % 2 === 0 ? 0.9 : -0.9) * (gust > 1 ? 0.8 : 1),
          });
        }
        nextBreeze = 5 + Math.random() * 7;
      }

      // Keyboard focus moved: strum outward from the newly focused window.
      if (layout.selected !== lastSelected) {
        if (lastSelected !== -2 && layout.selected >= 0 && time - born > 1.5) {
          const k = layout.selected * 4;
          const centreCol = (layout.rects[k] + layout.rects[k + 2]) / 2;
          const centreRow = (layout.rects[k + 1] + layout.rects[k + 3]) / 2;
          const order = [...playable].sort(
            (a, b) => Math.abs(restRow(a) - centreRow) - Math.abs(restRow(b) - centreRow),
          );
          order.forEach((string, rank) => {
            queue.push({ at: time + rank * 0.04, string, col: centreCol, amount: rank % 2 === 0 ? 1.1 : -1.1 });
          });
        }
        lastSelected = layout.selected;
      }

      if (queue.length > 0) {
        const waiting: Pluck[] = [];
        for (const item of queue) {
          if (item.at <= time) pluck(item.string, item.col, item.amount);
          else waiting.push(item);
        }
        queue = waiting;
      }

      // On load each string is drawn in from the left, one after another.
      const sinceBorn = time - born;
      const revealing = sinceBorn < REVEAL_SECONDS + 1.2;

      // Everything is at rest and already drawn: do nothing until something plucks.
      if (!awake && !revealing && drawnVersion === layout.version) return false;
      drawnVersion = layout.version;

      accumulator = Math.min(accumulator + dt, STEP * MAX_STEPS);
      const stepped = accumulator >= STEP;
      while (accumulator >= STEP) {
        stepStrings();
        accumulator -= STEP;
      }
      if (awake && stepped && peak < REST_BELOW) {
        // Nothing would be drawn differently from rest. Settle exactly and stop.
        u.fill(0);
        v.fill(0);
        awake = false;
      }
      render(frame, sinceBorn);
      return true;
    },

    renderStill(frame: Frame) {
      render(frame, Infinity, true);
    },

    onKeyDown,
  };

  function render(frame: Frame, sinceBorn: number, still = false) {
    const { level, glyph, hidden } = frame;
    const revealing = sinceBorn < REVEAL_SECONDS + 1.2;
    level.fill(0);
    for (let k = 0; k < count; k += 1) {
      const base = k * cols;
      const rest = k * GAP + 1.5;
      const drawnTo = revealing ? (sinceBorn / REVEAL_SECONDS) * (cols + 24) - k * 5 : 0;
      for (let c = 0; c < cols; c += 1) {
        const swing = still ? 0 : u[base + c];
        const y = rest + swing;
        const row = Math.floor(y);
        if (row < 0 || row >= grid.rows) continue;
        const cell = row * cols + c;
        if (hidden[cell]) continue;
        const within = y - row; // 0 = top of the cell, 1 = bottom
        glyph[cell] = within < 1 / 3 ? MACRON : within < 2 / 3 ? DASH : UNDERSCORE;
        const motion = still ? 0 : Math.abs(swing) * SWING_GLOW + Math.abs(v[base + c]) * SPEED_GLOW;
        const reveal = revealing ? smooth01((drawnTo - c) / 14) : 1;
        level[cell] = (REST_LEVEL + GLOW * (motion > 1 ? 1 : motion)) * reveal;
      }
    }
  }
}
