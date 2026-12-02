import { useEffect, useRef } from "react";
import type { PointerEvent } from "react";
import type { BenchState, KinkPrediction, Point } from "../types";
import { drawBench, probeAt } from "../lib/render";

interface Props {
  state: BenchState;
  prediction: KinkPrediction | null;
  onPick: (probeId: string) => void;
}

export function BenchCanvas({ state, prediction, onPick }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const W = 960;
  const H = 600;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawBench(ctx, state, prediction);
  }, [state, prediction]);

  function toWorld(event: PointerEvent<HTMLCanvasElement>): Point {
    const rect = event.currentTarget.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * W,
      y: ((event.clientY - rect.top) / rect.height) * H,
    };
  }

  return (
    <section className="stage el-stage" aria-label="光弹读片台">
      <canvas
        ref={canvasRef}
        style={{ width: "100%", aspectRatio: "1.6", display: "block" }}
        onPointerDown={(event) => {
          if (state.test.ran) return;
          const id = probeAt(toWorld(event));
          if (id) onPick(id);
        }}
      />
      <div className="stage-label">
        <span>光弹读片台 · 点击测点录入条纹读数</span>
      </div>
    </section>
  );
}
