// 光弹读片台领域类型
export type Step = 0 | 1 | 2;
export type HypId = "H1" | "H2" | "H3" | "H4" | "H5" | "H6";
export type LayerKey = "iso" | "axis";

export interface Point {
  x: number;
  y: number;
}
export interface Probe {
  id: string;
  x: number;
  y: number;
  baseline: boolean;
  note: string;
}
export interface StressParams {
  q: number;
  t0: number;
  kA: number;
  kB: number;
}
export interface Hypothesis {
  id: HypId;
  name: string;
  detail: string;
  violates: string;
  par: StressParams;
  flip: boolean;
  /** 各加载步上的场强缩放，逐区选色解释会破坏加载比例 */
  scale: [number, number, number];
  equilibrium: boolean;
  clampLine: boolean;
}
export interface Reading {
  probeId: string;
  step: Step;
  order: number;
  frac: number;
  axis: number;
  /** 该读数在录入时排除的解释 */
  kills: HypId[];
  at: string;
}
export interface KinkPrediction {
  tip: "A" | "B";
  kink: number;
  bucket: string;
}
export interface HypStatus {
  id: HypId;
  alive: boolean;
  reason: string;
  prediction: KinkPrediction;
}
export interface Evaluation {
  statuses: HypStatus[];
  survivors: HypId[];
  buckets: string[];
  uniqueBucket: string | null;
  testable: boolean;
}
export interface PressureTest {
  ran: boolean;
  actual: KinkPrediction | null;
  eliminated: HypId[];
  unresolved: HypId[];
  doorOpen: boolean;
}
export interface BenchState {
  step: Step;
  readings: Reading[];
  clampA: number;
  clampB: number;
  layers: Record<LayerKey, boolean>;
  test: PressureTest;
}
