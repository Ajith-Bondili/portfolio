import { useRef, useState } from "react";

type Vector = [number, number, number];
type Part = { center: Vector; size: Vector; pin?: boolean };

function ease(value: number) {
  const t = Math.max(0, Math.min(1, value));
  return t * t * (3 - 2 * t);
}

// Each piece is a solid in the same coordinate system. Close the frame,
// slot in the backrest, then lower the seat onto the two pegs.
function model(progress: number) {
  const frame = 1 - ease(progress / 0.57);
  const back = 1 - ease((progress - 0.23) / 0.61);
  const seat = 1 - ease((progress - 0.53) / 0.47);
  const x = 0.9 + frame * 0.48;
  const z = 0.9 + frame * 0.35;
  const base = -0.36 * frame;
  const top = 2.04 + seat * 0.94;
  const parts: Part[] = [];
  const guides: [Vector, Vector][] = [];
  for (const side of [-1, 1]) {
    parts.push(
      { center: [side * x, base + 1.02, z], size: [0.18, 2.04, 0.18] },
      { center: [side * x, base + 2, -z], size: [0.18, 4, 0.18] },
      { center: [side * 0.9, 1.855, 0], size: [0.13, 0.34, 1.62] },
      { center: [0, 1.855, side * 0.9], size: [1.62, 0.34, 0.13] },
    );
    if (seat > 0) {
      parts.push({ center: [side * x, base + 2.11, z], size: [0.065, 0.14, 0.065], pin: true });
      guides.push([[side * x, base + 2.04, z], [side * 0.9, top, 0.9 + seat * 0.5]]);
    }
  }

  for (const y of [3.17, 3.81]) {
    parts.push({ center: [0, y + back * 0.61, -0.9], size: [1.62, 0.34, 0.145] });
    for (const side of [-1, 1]) {
      guides.push([[side * 0.81, y + back * 0.61, -0.9], [side * x, y + base, -z]]);
    }
  }
  parts.push({ center: [0, top + 0.105, 0.14 + seat * 0.5], size: [2.17, 0.21, 1.9] });
  const labels: Record<string, Vector> = {
    seat: [-0.8, top + 0.21, 0.18 + seat * 0.5],
    backrest: [0.56, 3.81 + back * 0.61, -0.827],
    leg: [x, base + 0.65, z],
  };
  return { parts, guides, labels };
}

// A long rail can be behind a short leg even when its center is closer.
// Use separating planes between boxes to paint occluded pieces first.
function backToFront(parts: Part[], camera: Vector) {
  const ordered: Part[] = [];
  const seen = new Set<Part>();
  function visit(part: Part) {
    if (seen.has(part)) return;
    seen.add(part);
    for (const other of parts) {
      const distances = camera.map((direction, i) =>
        (part.center[i] - other.center[i]) * Math.sign(direction),
      );
      const gaps = part.size.map((width, i) => (width + other.size[i]) / 2 - 1e-6);
      if (distances.some((d, i) => d >= gaps[i]) && distances.every((d, i) => d > -gaps[i])) {
        visit(other);
      }
    }
    ordered.push(part);
  }
  parts.forEach(visit);
  return ordered;
}

export default function Chair({ progress }: { progress: number }) {
  const [angle, setAngle] = useState(0.61);
  const drag = useRef<number | null>(null);
  const { parts, guides, labels } = model(progress);
  const sin = Math.sin(angle);
  const cos = Math.cos(angle);
  const camera: Vector = [sin, 0.4, cos];

  function project([x, y, z]: Vector) {
    return [47 * (cos * x - sin * z), 97 + 47 * (0.38 * (sin * x + cos * z) - 0.925 * y)];
  }

  function face({ center, size }: Part, axis: number) {
    const u = (axis + 1) % 3;
    const v = (axis + 2) % 3;
    return [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([a, b]) => {
      const point: Vector = [...center];
      point[axis] += Math.sign(camera[axis]) * size[axis] / 2;
      point[u] += a * size[u] / 2;
      point[v] += b * size[v] / 2;
      return project(point);
    }).join(" ");
  }

  return (
    <div className="demo-chair" tabIndex={0} role="slider" aria-label="Rotate chair"
      aria-valuemin={0} aria-valuemax={360} aria-valuenow={Math.round((angle * 180 / Math.PI % 360 + 360) % 360)}
      onPointerDown={(event) => {
        if (!event.isPrimary) return;
        event.currentTarget.setPointerCapture(event.pointerId);
        drag.current = event.clientX;
      }}
      onPointerMove={(event) => {
        if (!event.isPrimary || drag.current === null) return;
        const delta = event.clientX - drag.current;
        drag.current = event.clientX;
        setAngle((value) => value + delta * 0.014);
      }}
      onLostPointerCapture={() => { drag.current = null; }}
      onKeyDown={(event) => {
        if (event.key === "Home") setAngle(0);
        else if (event.key === "End") setAngle(2 * Math.PI - 0.001);
        else if (event.key === "ArrowRight" || event.key === "ArrowUp") setAngle(angle + Math.PI / 12);
        else if (event.key === "ArrowLeft" || event.key === "ArrowDown") setAngle(angle - Math.PI / 12);
        else return;
        event.preventDefault();
        event.stopPropagation();
      }}>
      <span className="demo-hint">drag to rotate</span>
      <svg viewBox="-145 -145 290 290" aria-hidden="true">
        <g stroke="currentColor" strokeWidth=".65" opacity=".14">
          {Array.from({ length: 13 }, (_, i) => (i - 6) * 0.55).map((n) => (
            <path key={n} d={`M${project([n, -0.44, -3.3])} L${project([n, -0.44, 3.3])}
              M${project([-3.3, -0.44, n])} L${project([3.3, -0.44, n])}`} />
          ))}
        </g>
        {guides.map(([from, to], i) => (
          <path key={i} d={`M${project(from)} L${project(to)}`}
            stroke="var(--demo-accent)" strokeDasharray="3 4" opacity=".7" />
        ))}
        {backToFront(parts, camera).map((part, i) => (
          <g key={i} stroke="#15171b" strokeLinejoin="round">
            {[0, 2, 1].map((axis) => (
              <polygon key={axis} points={face(part, axis)}
                fill={part.pin ? "var(--demo-accent)" : ["#777b84", "#f5f6fa", "#bfc4cb"][axis]} />
            ))}
          </g>
        ))}
        <g className="chair-labels">
          {Object.entries(labels).map(([name, point]) => {
            const [x, y] = project(point);
            const side = name === "seat" ? -1 : 1;
            const end = side * 184;
            const baseline = y + (name === "backrest" ? 21 : -22);
            return (
              <g key={name}>
                <path d={`M${x} ${y} L${x + 17 * side} ${baseline} H${end}`}
                  fill="none" stroke="currentColor" opacity=".6" strokeWidth=".8" />
                <circle cx={x} cy={y} r="2.7" fill="var(--demo-accent)" stroke="var(--bg)" />
                <text x={end} y={baseline - 6} textAnchor={side > 0 ? "end" : "start"}
                  fontSize="11" fill="currentColor">{name}</text>
              </g>
            );
          })}
        </g>
      </svg>
    </div>
  );
}
