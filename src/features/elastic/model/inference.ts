import type {
  BenchState,
  Evaluation,
  HypStatus,
  Reading,
  Step,
} from "../types";
import {
  globalChecks,
  HYPOTHESES,
  hypothesisReading,
  predictCrack,
  probeById,
  readingMatches,
} from "./photoelastic";

const BASELINE_STEPS: Step[] = [0, 1];
const BASELINE_IDS = ["P1", "P5"];

/** 初始基线读数（真实场在 P1/P5、S0/S1 上的条纹与主轴） */
export function baselineReadings(): Reading[] {
  const out: Reading[] = [];
  for (const step of BASELINE_STEPS) {
    for (const id of BASELINE_IDS) {
      const probe = probeById(id);
      const o = hypothesisReading(HYPOTHESES[0], probe, step);
      out.push({
        probeId: id,
        step,
        order: o.order,
        frac: o.frac,
        axis: o.axis,
        kills: [],
        at: new Date(0).toISOString(),
      });
    }
  }
  return out;
}

export function initialBenchState(): BenchState {
  return {
    step: 0,
    readings: baselineReadings(),
    clampA: 0,
    clampB: 0,
    layers: { iso: true, axis: true },
    test: { ran: false, actual: null, eliminated: [], unresolved: [], doorOpen: false },
  };
}

/** 全局解释筛选：所有读数 + 已知加载 + 边缘受力 + 片内平衡 */
export function evaluate(state: BenchState): Evaluation {
  const statuses: HypStatus[] = HYPOTHESES.map((h) => {
    const globalFail = !globalChecks(h).pass;
    const failedReadings = state.readings.filter((r) => {
      const probe = probeById(r.probeId);
      return !readingMatches(h, r, probe, r.step).pass;
    });
    const alive = !globalFail && failedReadings.length === 0;
    let reason: string;
    if (globalFail) reason = h.violates;
    else if (failedReadings.length > 0)
      reason = `与读数 ${failedReadings
        .map((r) => `${r.probeId}@S${r.step}`)
        .join("、")} 不符`;
    else reason = "与现有读数及全部约束相容";
    return { id: h.id, alive, reason, prediction: predictCrack(h) };
  });
  const survivors = statuses.filter((s) => s.alive).map((s) => s.id);
  const buckets = [
    ...new Set(
      statuses
        .filter((s) => s.alive)
        .map((s) => s.prediction.bucket),
    ),
  ];
  return {
    statuses,
    survivors,
    buckets,
    uniqueBucket: buckets.length === 1 ? buckets[0] : null,
    testable: buckets.length === 1,
  };
}

/** 新增一处读数，记录它当场排除了哪些解释 */
export function addReading(
  state: BenchState,
  probeId: string,
  observed: { order: number; frac: number; axis: number },
): BenchState {
  if (state.test.ran) return state;
  const exists = state.readings.some(
    (r) => r.probeId === probeId && r.step === state.step,
  );
  if (exists) return state;
  const before = new Set(evaluate(state).survivors);
  const reading: Reading = {
    probeId,
    step: state.step,
    order: observed.order,
    frac: observed.frac,
    axis: observed.axis,
    kills: [],
    at: new Date().toISOString(),
  };
  const next: BenchState = { ...state, readings: [...state.readings, reading] };
  const after = new Set(evaluate(next).survivors);
  reading.kills = [...before].filter((id) => !after.has(id));
  return { ...next, readings: [...next.readings] };
}

/** 真实夹头试压：按客观真实场扩展裂缝，淘汰预测不一致者；方向一致但条纹级次
 *  仍有歧义的解释保留为“未确定”，随档案留档。 */
export function runPressureTest(
  state: BenchState,
  evaluation: Evaluation,
): BenchState {
  if (!evaluation.testable || state.test.ran) return state;
  const actual = evaluation.statuses.find((s) => s.id === "H1")!.prediction;
  const living = evaluation.statuses.filter((s) => s.alive);
  const eliminated = living
    .filter((s) => s.prediction.bucket !== actual.bucket)
    .map((s) => s.id);
  const unresolved = living
    .filter((s) => s.prediction.bucket === actual.bucket && s.id !== "H1")
    .map((s) => s.id);
  return {
    ...state,
    step: 2,
    test: { ran: true, actual, eliminated, unresolved, doorOpen: true },
  };
}
