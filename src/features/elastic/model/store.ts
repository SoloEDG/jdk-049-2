import type { BenchState, LayerKey, Step } from "../types";
import {
  addReading,
  evaluate,
  initialBenchState,
  runPressureTest,
} from "../model/inference";
import { GROUND_TRUTH, observe, probeById } from "../model/photoelastic";

const KEY = "jdk-049-photoelastic-bench-v1";

export function loadBench(): BenchState {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return initialBenchState();
    const data = JSON.parse(raw) as BenchState;
    if (
      !data ||
      !Array.isArray(data.readings) ||
      typeof data.step !== "number" ||
      !data.test ||
      !data.layers
    )
      return initialBenchState();
    return data;
  } catch {
    return initialBenchState();
  }
}

export function saveBench(state: BenchState): boolean {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

export type BenchAction =
  | { type: "step"; step: Step }
  | { type: "clamp"; side: "A" | "B"; value: number }
  | { type: "layer"; layer: LayerKey }
  | { type: "read"; probeId: string }
  | { type: "test" }
  | { type: "reset" };

export function benchReducer(state: BenchState, action: BenchAction): BenchState {
  switch (action.type) {
    case "step":
      if (state.test.ran) return state;
      if (action.step === 2) return state; // S2 只能由试压进入
      return { ...state, step: action.step };
    case "clamp":
      if (state.test.ran) return state;
      return action.side === "A"
        ? { ...state, clampA: action.value }
        : { ...state, clampB: action.value };
    case "layer":
      return {
        ...state,
        layers: { ...state.layers, [action.layer]: !state.layers[action.layer] },
      };
    case "read": {
      const probe = probeById(action.probeId);
      const force = state.step + 1;
      const o = observe(probe, GROUND_TRUTH, force);
      return addReading(state, action.probeId, {
        order: o.order,
        frac: o.frac,
        axis: o.axis,
      });
    }
    case "test":
      return runPressureTest(state, evaluate(state));
    case "reset":
      return initialBenchState();
    default:
      return state;
  }
}
