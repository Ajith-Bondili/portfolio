import { useEffect, useState, type MouseEvent } from "react";
import { Pause, Play, RotateCcw } from "lucide-react";
import Chair from "./Chair";

type Point = [number, number];
const starts: Point[] = [[90, 225], [155, 50], [520, 250]];
const steps = 10;

// Gradient descent on f(x,y) = x²/8 + y²/2 with a learning rate of 1.55.
// Rotate the coordinates for display; take the actual steps in the bowl's axes.
function trajectory([x, y]: Point) {
  const angle = -10 * Math.PI / 180;
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  const u = c * (x - 390) + s * (y - 142);
  const v = -s * (x - 390) + c * (y - 142);
  return Array.from({ length: steps + 1 }, (_, i): Point => {
    const a = u * (1 - 1.55 / 4) ** i;
    const b = v * (1 - 1.55) ** i;
    return [390 + c * a - s * b, 142 + s * a + c * b];
  });
}

function Descent({ progress, restart }: { progress: number; restart: () => void }) {
  const [start, setStart] = useState(starts[0]);
  const points = trajectory(start);
  const step = Math.min(steps - 1, Math.floor(progress * steps));
  const fraction = progress * steps - step;
  const current = points[step].map((value, i) =>
    value + (points[step + 1][i] - value) * fraction,
  );

  function chooseStart(event: MouseEvent<HTMLButtonElement>) {
    if (event.detail === 0) {
      setStart(starts[(starts.indexOf(start) + 1) % starts.length]);
    } else {
      const rect = event.currentTarget.getBoundingClientRect();
      setStart([
        Math.min(590, Math.max(10, (event.clientX - rect.left) * 600 / rect.width)),
        Math.min(290, Math.max(10, (event.clientY - rect.top) * 300 / rect.height)),
      ]);
    }
    restart();
  }

  return (
    <button type="button" className="demo-plot" onClick={chooseStart}
      aria-label="Gradient descent. Pick a new starting point or press Enter to cycle examples.">
      <svg viewBox="0 0 600 300" preserveAspectRatio="none" aria-hidden="true">
        <g fill="none" stroke="currentColor" transform="rotate(-10 390 142)">
          {Array.from({ length: 21 }, (_, i) => (
            <ellipse key={i} cx="390" cy="142" rx={(i + 1) * 24} ry={(i + 1) * 12}
              opacity={i % 4 === 3 ? 0.29 : 0.13} />
          ))}
        </g>
        <polyline points={points.join(" ")} fill="none" stroke="currentColor" opacity=".55" strokeDasharray="3 4" />
        <polyline points={[...points.slice(0, step + 1), current].join(" ")}
          fill="none" stroke="currentColor" strokeWidth="1.8" />
        <path d="M390 142 l15 20 h18" stroke="var(--demo-accent)" fill="none" />
      </svg>
      {[...points.slice(0, step + 1), current].map(([x, y], i) => (
        <span key={i} className={i > step ? "plot-dot current" : "plot-dot"}
          style={{ left: x / 6 + "%", top: y / 3 + "%" }} />
      ))}
      <span className="plot-title">gradient descent</span>
      <span className="plot-minimum">minimum</span>
      <span className="demo-hint">tap to set start</span>
    </button>
  );
}

export default function MotionDemo({ chair }: { chair: boolean }) {
  // Show an example before the first input, then play the whole trajectory.
  const [position, setProgress] = useState<number | null>(null);
  const progress = position ?? (chair ? 0.3 : 0.4);
  const [playFrom, setPlayFrom] = useState<{ progress: number } | null>(null);
  const playing = playFrom !== null;
  const duration = chair ? 2200 : 3500;

  useEffect(() => {
    if (playFrom === null) return;
    const initial = playFrom.progress;
    const start = performance.now();
    function tick(now: number) {
      const value = Math.min(1, initial + Math.max(0, now - start) / duration);
      setProgress(value);
      if (value < 1) frame = requestAnimationFrame(tick);
      else setPlayFrom(null);
    }
    let frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [playFrom, duration]);

  function play(restart: boolean) {
    if (playing && !restart) {
      setPlayFrom(null);
      return;
    }
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setProgress(1);
      setPlayFrom(null);
      return;
    }
    const from = restart || progress >= 1 ? 0 : (position ?? 0);
    setProgress(from);
    setPlayFrom({ progress: from });
  }

  const Icon = playing ? Pause : progress >= 1 ? RotateCcw : Play;
  const value = Math.round(progress * (chair ? 100 : steps));
  const count = chair ? value + "%" : value + "/" + steps;

  return (
    <>
      <div className="demo-stage">
        {chair ? <Chair progress={progress} /> : <Descent progress={progress} restart={() => play(true)} />}
      </div>
      <div className="demo-controls">
        <button type="button" className="demo-action" onClick={() => play(false)}>
          <Icon size={13} fill={Icon === RotateCcw ? "none" : "currentColor"} />
          {playing ? "pause" : progress >= 1 ? "replay" : chair ? "assemble" : "run"}
        </button>
        <input type="range" min={0} max={chair ? 100 : steps} value={value}
          style={{ backgroundSize: `${progress * 100}% 3px, 100% 3px` }}
          aria-label={chair ? "Assembly progress" : "Gradient descent step"} aria-valuetext={count}
          onKeyDown={(event) => { if (event.key.startsWith("Arrow")) event.stopPropagation(); }}
          onChange={(event) => {
            setPlayFrom(null);
            setProgress(event.currentTarget.valueAsNumber / (chair ? 100 : steps));
          }} />
        <output>{count}</output>
      </div>
    </>
  );
}
