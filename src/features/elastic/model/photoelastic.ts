import type {
  HypId,
  Hypothesis,
  KinkPrediction,
  Point,
  Probe,
  StressParams,
} from "../types";

export const SQRT2PI = Math.sqrt(2 * Math.PI);
export const FRINGE_VALUE = 6; // 一个颜色周期对应的应力差
const R_MIN = 6;
export const SHEET = { x0: 180, y0: 150, x1: 780, y1: 450 };
export const TIP_A: Point = { x: 270, y: 258 }; // 左缺口，局部 +x 朝右
export const TIP_B: Point = { x: 690, y: 342 }; // 右缺口，局部 +x 朝左
const AXIS_A = 0;
const AXIS_B = 180;
const PROCESS_RADIUS = 12;

/** 真实场参数（作为条纹生成与试压的客观基准，玩家不直接可见） */
export const GROUND_TRUTH: StressParams = { q: 4, t0: 1.6, kA: 44, kB: 38 };

export const PROBES: Probe[] = [
  { id: "P1", x: 300, y: 258, baseline: true, note: "A 裂尖正前（基线读数）" },
  { id: "P5", x: 660, y: 342, baseline: true, note: "B 裂尖正前（基线读数）" },
  { id: "P2", x: 306, y: 228, baseline: false, note: "A 裂尖上偏近场" },
  { id: "P3", x: 480, y: 300, baseline: false, note: "片中远场" },
  { id: "P4", x: 654, y: 372, baseline: false, note: "B 裂尖下偏近场" },
  { id: "P6", x: 480, y: 384, baseline: false, note: "片下中场" },
];

export const HYPOTHESES: Hypothesis[] = [
  {
    id: "H1",
    name: "完整场解释",
    detail: "远场剪拉 + 两个裂尖的 I 型集中场，满足片内平衡。",
    violates: "—",
    par: { ...GROUND_TRUTH },
    flip: false,
    scale: [1, 1, 1],
    equilibrium: true,
    clampLine: false,
  },
  {
    id: "H2",
    name: "逐区就近选色",
    detail: "每个区域单独挑颜色最接近的级次，各步缩放不一致。",
    violates: "违反已知加载比例与边缘受力区间",
    par: { ...GROUND_TRUTH },
    flip: false,
    scale: [0.85, 0.62, 0.55],
    equilibrium: false,
    clampLine: false,
  },
  {
    id: "H3",
    name: "B 裂尖主导（级次重指）",
    detail: "把重复色阶的高级次改指到 B 侧，B 裂尖应力强度更高。",
    violates: "颜色周期重复导致的级次歧义",
    par: { q: GROUND_TRUTH.q, t0: GROUND_TRUTH.t0, kA: 28, kB: 52 },
    flip: false,
    scale: [1, 1, 1],
    equilibrium: true,
    clampLine: false,
  },
  {
    id: "H4",
    name: "主轴转向判反",
    detail: "缺口两边等倾线转向读反，主轴角度整体取负。",
    violates: "主轴方向（等倾线）判读相反",
    par: { ...GROUND_TRUTH },
    flip: true,
    scale: [1, 1, 1],
    equilibrium: true,
    clampLine: false,
  },
  {
    id: "H5",
    name: "按夹头连线直推裂缝",
    detail: "忽略裂尖集中，直接把左夹头与 A 缺口连成直线。",
    violates: "忽略裂尖应力集中与片内平衡",
    par: { q: GROUND_TRUTH.q, t0: GROUND_TRUTH.t0, kA: 0, kB: 0 },
    flip: false,
    scale: [1, 1, 1],
    equilibrium: true,
    clampLine: true,
  },
  {
    id: "H6",
    name: "级次平移的双尖重指",
    detail: "整级次整体加一后重指，两裂尖强度都被抬高且次序互换。",
    violates: "颜色周期重复导致的另一组级次歧义",
    par: { q: GROUND_TRUTH.q, t0: GROUND_TRUTH.t0, kA: 50, kB: 48 },
    flip: false,
    scale: [1, 1, 1],
    equilibrium: true,
    clampLine: false,
  },
];

/** 容差：小数级次（循环包裹后）与主轴（90° 包裹后） */
export const TOL_FRAC = 0.18;
export const TOL_AXIS = 6;

export function deg(radians: number) {
  return (radians * 180) / Math.PI;
}
export function rad(degrees: number) {
  return (degrees * Math.PI) / 180;
}
export function wrap1(n: number) {
  return n - Math.round(n);
}
export function wrap90(a: number) {
  return ((((a + 45) % 90) + 90) % 90) - 45;
}

/** I 型裂尖场，按裂尖局部坐标计算后转回世界坐标 */
function tipField(
  tip: Point,
  axisDeg: number,
  K: number,
  px: number,
  py: number,
) {
  const ar = rad(axisDeg);
  const dx = px - tip.x;
  const dy = py - tip.y;
  const lx = Math.cos(-ar) * dx - Math.sin(-ar) * dy;
  const ly = Math.sin(-ar) * dx + Math.cos(-ar) * dy;
  let r = Math.hypot(lx, ly);
  if (r < R_MIN) r = R_MIN;
  const th = Math.atan2(ly, lx);
  const c = K / (SQRT2PI * Math.sqrt(r));
  const cth2 = Math.cos(th / 2);
  const lSx = c * cth2 * (1 - Math.sin(th / 2) * Math.sin((3 * th) / 2));
  const lSy = c * cth2 * (1 + Math.sin(th / 2) * Math.sin((3 * th) / 2));
  const lTxy = c * cth2 * Math.sin(th / 2) * Math.cos((3 * th) / 2);
  const cos = Math.cos(ar);
  const sin = Math.sin(ar);
  return {
    sx: cos * cos * lSx + sin * sin * lSy - 2 * sin * cos * lTxy,
    sy: sin * sin * lSx + cos * cos * lSy + 2 * sin * cos * lTxy,
    txy: sin * cos * (lSx - lSy) + (cos * cos - sin * sin) * lTxy,
  };
}

export function stressAt(p: Point, par: StressParams, force: number) {
  let sx = par.q * force;
  let sy = 0;
  let txy = par.t0 * force;
  if (par.kA > 0) {
    const a = tipField(TIP_A, AXIS_A, par.kA * force, p.x, p.y);
    sx += a.sx;
    sy += a.sy;
    txy += a.txy;
  }
  if (par.kB > 0) {
    const b = tipField(TIP_B, AXIS_B, par.kB * force, p.x, p.y);
    sx += b.sx;
    sy += b.sy;
    txy += b.txy;
  }
  return { sx, sy, txy };
}

export interface OpticalReading {
  order: number;
  frac: number;
  axis: number;
  delta: number;
}

export function observe(
  p: Point,
  par: StressParams,
  force: number,
  flip = false,
): OpticalReading {
  const { sx, sy, txy } = stressAt(p, par, force);
  const delta = Math.hypot(sx - sy, 2 * txy);
  const order = delta / FRINGE_VALUE;
  const axis = deg(0.5 * Math.atan2(2 * txy, sx - sy)) * (flip ? -1 : 1);
  return {
    order,
    frac: ((order % 1) + 1) % 1,
    axis,
    delta,
  };
}

export function hypothesisReading(h: Hypothesis, p: Point, step: 0 | 1 | 2) {
  const force = (step + 1) * h.scale[step];
  return observe(p, h.par, force, h.flip);
}

export function readingMatches(
  h: Hypothesis,
  observed: { order: number; axis: number },
  p: Point,
  step: 0 | 1 | 2,
) {
  const model = hypothesisReading(h, p, step);
  const dFrac = Math.abs(wrap1(model.order - observed.order));
  const dAxis = Math.abs(wrap90(model.axis - observed.axis));
  return {
    pass: dFrac <= TOL_FRAC && dAxis <= TOL_AXIS,
    dFrac,
    dAxis,
  };
}

/** 已知加载（步间严格 2 倍）、边缘受力区间、片内平衡三项整体约束 */
export function globalChecks(h: Hypothesis) {
  const ratio = h.scale[1] / h.scale[0];
  const knownLoading = Math.abs(ratio - 1) <= 0.05;
  const edgeBand = h.scale[0] * GROUND_TRUTH.q >= 3.2;
  return {
    knownLoading,
    edgeBand,
    equilibrium: h.equilibrium,
    pass: knownLoading && edgeBand && h.equilibrium,
  };
}

/** 预测下一次加压（S2，F=3）的首裂位置与裂尖偏转角 */
export function predictCrack(h: Hypothesis): KinkPrediction {
  if (h.clampLine) {
    const ang = deg(Math.atan2(TIP_A.y - 330, TIP_A.x - 120));
    return { tip: "A", kink: Math.round(ang), bucket: "A/-" };
  }
  const force = 3 * h.scale[2];
  const kA = h.par.kA * force;
  const kB = h.par.kB * force;
  const tau = h.par.t0 * force * (h.flip ? -1 : 1);
  const kinkA = deg(Math.atan2(2 * tau, kA));
  const kinkB = -deg(Math.atan2(2 * tau, kB));
  const tip: "A" | "B" = kA >= kB ? "A" : "B";
  const kink = tip === "A" ? kinkA : kinkB;
  return {
    tip,
    kink: Math.round(kink),
    bucket: `${tip}/${kink >= 0 ? "+" : "-"}`,
  };
}

/** 试压的客观结果：永远按真实场 H1 扩展 */
export function actualCrack(): KinkPrediction {
  const truth = HYPOTHESES.find((x) => x.id === "H1")!;
  return predictCrack(truth);
}

export function probeById(id: string): Probe {
  return PROBES.find((p) => p.id === id)!;
}

export function hypothesisById(id: HypId): Hypothesis {
  return HYPOTHESES.find((h) => h.id === id)!;
}

export const STEP_FORCE = [1, 2, 3];
export const PROCESS_ZONE_R = PROCESS_RADIUS;
