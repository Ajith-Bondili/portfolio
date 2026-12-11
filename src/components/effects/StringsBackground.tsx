import { useEffect, useRef } from "react";
import { mountStringsBackground } from "./strings-background/canvas";

export default function StringsBackground() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (canvas) return mountStringsBackground(canvas);
  }, []);

  return <canvas ref={canvasRef} className="strings-bg" aria-hidden="true" />;
}
