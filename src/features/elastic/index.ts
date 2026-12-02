export { BenchShell } from "./ui/BenchShell";
export {
  HYPOTHESES,
  PROBES,
  GROUND_TRUTH,
  FRINGE_VALUE,
  observe,
  predictCrack,
  actualCrack,
  globalChecks,
  readingMatches,
} from "./model/photoelastic";
export { evaluate, addReading, runPressureTest, initialBenchState } from "./model/inference";
export { loadBench, saveBench, benchReducer } from "./model/store";
export type {
  BenchState,
  Reading,
  Hypothesis,
  Evaluation,
  HypStatus,
  PressureTest,
  Step,
  HypId,
} from "./types";
