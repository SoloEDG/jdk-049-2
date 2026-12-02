import {
  GROUND_TRUTH,
  observe,
  PROBES,
  rad,
  SHEET,
  stressAt,
  TIP_A,
  TIP_B,
} from "../model/photoelastic";
import type { BenchState, Point } from "../types";
import { fringeColor } from "./colors";

const CELL = 4;
const TICK_GRID = 30;

/** 左缺口：自左边缘指向 A 裂尖；右缺口：自右边缘指向 B 裂尖 */
function inNotch(x: number, y: number) {
  const left = x <= TIP_A.x && Math.abs(y - TIP_A.y) < 5;
  const right = x >= TIP_B.x && Math.abs(y - TIP_B.y) < 5;
  return left || right;
}

export function drawBench(
  ctx: CanvasRenderingContext2D,
  state: BenchState,
  predictionRay: { tip: "A" | "B"; kink: number } | null,
) {
  const { width: W, height: H } = { width: 960, height: 600 };
  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = "#242a24";
  ctx.fillRect(0, 0, W, H);

  // 背景网格
  ctx.strokeStyle = "#333d33";
  ctx.lineWidth = 1;
  for (let x = 0; x < W; x += 24) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, H);
    ctx.stroke();
  }
  for (let y = 0; y < H; y += 24) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(W, y);
    ctx.stroke();
  }

  const force = state.step + 1;

  // 等色线全场（真实场生成）
  if (state.layers.iso) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(SHEET.x0, SHEET.y0, SHEET.x1 - SHEET.x0, SHEET.y1 - SHEET.y0);
    ctx.rect(SHEET.x0, TIP_A.y - 5, TIP_A.x - SHEET.x0, 10);
    ctx.rect(TIP_B.x, TIP_B.y - 5, SHEET.x1 - TIP_B.x, 10);
    ctx.clip("evenodd");
    for (let y = SHEET.y0; y < SHEET.y1; y += CELL) {
      for (let x = SHEET.x0; x < SHEET.x1; x += CELL) {
        const o = observe({ x: x + CELL / 2, y: y + CELL / 2 }, GROUND_TRUTH, force);
        ctx.fillStyle = fringeColor(o.frac, 0.92);
        ctx.fillRect(x, y, CELL + 1, CELL + 1);
      }
    }
    ctx.restore();
  } else {
    ctx.fillStyle = "#2e382e";
    ctx.fillRect(SHEET.x0, SHEET.y0, SHEET.x1 - SHEET.x0, SHEET.y1 - SHEET.y0);
  }

  // 等倾线：主轴方向小刻度（mod 90，缺口两侧可转向）
  if (state.layers.axis) {
    ctx.strokeStyle = "rgba(231,240,214,0.72)";
    ctx.lineWidth = 1.4;
    for (let x = SHEET.x0 + 16; x < SHEET.x1; x += TICK_GRID) {
      for (let y = SHEET.y0 + 16; y < SHEET.y1; y += TICK_GRID) {
        if (inNotch(x, y)) continue;
        const s = stressAt({ x, y }, GROUND_TRUTH, force);
        const axis =
          0.5 * Math.atan2(2 * s.txy, s.sx - s.sy);
        ctx.beginPath();
        ctx.moveTo(x - 7 * Math.cos(axis), y - 7 * Math.sin(axis));
        ctx.lineTo(x + 7 * Math.cos(axis), y + 7 * Math.sin(axis));
        ctx.stroke();
      }
    }
  }

  // 片边界
  ctx.strokeStyle = "#91a27c";
  ctx.lineWidth = 2;
  ctx.strokeRect(SHEET.x0, SHEET.y0, SHEET.x1 - SHEET.x0, SHEET.y1 - SHEET.y0);

  // 缺口（暗色槽）
  ctx.strokeStyle = "#10140f";
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(SHEET.x0, TIP_A.y);
  ctx.lineTo(TIP_A.x, TIP_A.y);
  ctx.moveTo(SHEET.x1, TIP_B.y);
  ctx.lineTo(TIP_B.x, TIP_B.y);
  ctx.stroke();

  // 裂尖标记
  for (const tip of [
    { p: TIP_A, name: "A" },
    { p: TIP_B, name: "B" },
  ]) {
    ctx.fillStyle = "#f2f1e8";
    ctx.beginPath();
    ctx.arc(tip.p.x, tip.p.y, 3.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.font = "bold 13px monospace";
    ctx.fillText(`裂尖${tip.name}`, tip.p.x + 8, tip.p.y - 9);
  }

  // 试压后：真实扩展裂缝（沿真实场预测，加粗示意，角度做可视化放大）
  if (state.test.ran && state.test.actual) {
    const a = state.test.actual;
    const tip = a.tip === "A" ? TIP_A : TIP_B;
    const sign = a.tip === "A" ? 1 : -1;
    const visual = rad(a.kink * 3.2) * sign;
    const len = 92;
    ctx.strokeStyle = "#ff6b57";
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y);
    ctx.lineTo(tip.x + Math.cos(visual) * len * sign, tip.y + Math.sin(visual) * len);
    ctx.stroke();
    ctx.fillStyle = "#ff8a78";
    ctx.font = "bold 13px sans-serif";
    ctx.fillText(
      `实测扩展：${a.tip} 先裂 · 偏转 ${a.kink}°`,
      tip.x - 20,
      tip.y + (a.tip === "A" ? 28 : -16),
    );
  } else if (predictionRay) {
    // 收敛后给出的唯一预测方向（虚线）
    const tip = predictionRay.tip === "A" ? TIP_A : TIP_B;
    const sign = predictionRay.tip === "A" ? 1 : -1;
    const visual = rad(predictionRay.kink * 3.2) * sign;
    const len = 86;
    ctx.strokeStyle = "rgba(231,255,150,0.85)";
    ctx.lineWidth = 2;
    ctx.setLineDash([7, 6]);
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y);
    ctx.lineTo(tip.x + Math.cos(visual) * len * sign, tip.y + Math.sin(visual) * len);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = "#e7ff96";
    ctx.font = "12px sans-serif";
    ctx.fillText(
      `唯一预测：${predictionRay.tip} 先裂 · 偏转 ${predictionRay.kink}°（示意放大）`,
      tip.x - 30,
      tip.y + (predictionRay.tip === "A" ? 26 : -14),
    );
  }

  drawClamps(ctx, state);
  drawProbes(ctx, state);
}

function drawClamps(ctx: CanvasRenderingContext2D, state: BenchState) {
  const jaws: { x: number; y: number; side: "A" | "B"; shift: number }[] = [
    { x: SHEET.x0 - 26, y: 330 + state.clampA, side: "A", shift: state.clampA },
    { x: SHEET.x1 + 26, y: 270 + state.clampB, side: "B", shift: state.clampB },
  ];
  for (const jaw of jaws) {
    ctx.fillStyle = "#54624f";
    ctx.strokeStyle = "#b7c3a0";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(jaw.x - 12, jaw.y - 26, 24, 52, 4);
    ctx.fill();
    ctx.stroke();
    // 夹头螺杆
    ctx.strokeStyle = "#8fa07d";
    ctx.beginPath();
    ctx.moveTo(jaw.x + (jaw.side === "A" ? 12 : -12), jaw.y);
    ctx.lineTo(
      jaw.side === "A" ? SHEET.x0 : SHEET.x1,
      jaw.y,
    );
    ctx.stroke();
    ctx.fillStyle = "#d7e0c2";
    ctx.font = "11px sans-serif";
    ctx.fillText(
      `可调夹头${jaw.side}`,
      jaw.x - 26,
      jaw.y + 44,
    );
  }
}

function drawProbes(ctx: CanvasRenderingContext2D, state: BenchState) {
  const taken = new Set(
    state.readings
      .filter((r) => r.step === state.step)
      .map((r) => r.probeId),
  );
  for (const probe of PROBES) {
    const isTaken = taken.has(probe.id);
    ctx.beginPath();
    ctx.arc(probe.x, probe.y, isTaken ? 6.5 : 5.4, 0, Math.PI * 2);
    ctx.fillStyle = isTaken ? "#e7ff96" : "rgba(242,241,232,0.35)";
    ctx.fill();
    ctx.strokeStyle = isTaken ? "#f4f8e9" : "#cdd6ba";
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.fillStyle = "#dfe7cf";
    ctx.font = "bold 11px monospace";
    ctx.fillText(probe.id, probe.x + 9, probe.y - 8);
    if (probe.baseline) {
      ctx.fillStyle = "#9fb08a";
      ctx.font = "10px sans-serif";
      ctx.fillText("基线", probe.x + 9, probe.y + 5);
    }
  }
}

export function probeAt(point: Point): string | null {
  for (const probe of PROBES) {
    if (Math.hypot(point.x - probe.x, point.y - probe.y) <= 12)
      return probe.id;
  }
  return null;
}
