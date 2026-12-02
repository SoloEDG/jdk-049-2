import { FlaskConical, RotateCcw, SlidersHorizontal } from "lucide-react";
import type { BenchState, Evaluation, LayerKey } from "../types";

interface Props {
  state: BenchState;
  evaluation: Evaluation;
  onStep: (step: 0 | 1 | 2) => void;
  onClamp: (side: "A" | "B", value: number) => void;
  onLayer: (layer: LayerKey) => void;
  onTest: () => void;
  onReset: () => void;
}

const STEPS = [
  { id: 0 as const, label: "S0 初载", force: "F=1" },
  { id: 1 as const, label: "S1 加倍", force: "F=2" },
  { id: 2 as const, label: "S2 再加压", force: "F=3（试压）" },
];

export function LoadControls({
  state,
  evaluation,
  onStep,
  onClamp,
  onLayer,
  onTest,
  onReset,
}: Props) {
  return (
    <section className="control-section">
      <div className="section-heading">
        <h2>
          <SlidersHorizontal size={17} /> 加载与夹头
        </h2>
        <button
          type="button"
          className="icon-button"
          onClick={onReset}
          title="复位读片台"
          aria-label="复位读片台"
        >
          <RotateCcw size={16} />
        </button>
      </div>

      <div className="segmented" role="group" aria-label="加载步">
        {STEPS.map((s) => {
          const blocked = (s.id === 2 && !state.test.ran) || state.test.ran;
          return (
            <button
              key={s.id}
              onClick={() => !blocked && onStep(s.id)}
              disabled={blocked}
              aria-pressed={state.step === s.id}
              title={
                s.id === 2 && !state.test.ran
                  ? "S2 只能通过真实夹头试压进入"
                  : s.force
              }
            >
              {s.label}
            </button>
          );
        })}
      </div>

      <div className="el-clamps">
        <label className="range-row">
          <span>夹头A</span>
          <input
            type="range"
            min={-24}
            max={24}
            value={state.clampA}
            disabled={state.test.ran}
            onChange={(e) => onClamp("A", Number(e.currentTarget.value))}
            aria-label="左可调夹头位移"
          />
          <output>{state.clampA > 0 ? "+" : ""}{state.clampA}</output>
        </label>
        <label className="range-row">
          <span>夹头B</span>
          <input
            type="range"
            min={-24}
            max={24}
            value={state.clampB}
            disabled={state.test.ran}
            onChange={(e) => onClamp("B", Number(e.currentTarget.value))}
            aria-label="右可调夹头位移"
          />
          <output>{state.clampB > 0 ? "+" : ""}{state.clampB}</output>
        </label>
      </div>

      <div className="el-layers">
        {(
          [
            { key: "iso" as const, text: "等色线条纹（颜色周期重复）" },
            { key: "axis" as const, text: "等倾线主轴（缺口两侧转向）" },
          ]
        ).map((l) => (
          <label key={l.key} className="el-check">
            <input
              type="checkbox"
              checked={state.layers[l.key]}
              onChange={() => onLayer(l.key)}
            />
            {l.text}
          </label>
        ))}
      </div>

      <button
        className="scan-button el-test"
        onClick={onTest}
        disabled={!evaluation.testable || state.test.ran}
        title={
          evaluation.testable
            ? "所有存活解释首裂方向一致，可试压确认"
            : "存活解释仍给出不同首裂方向，需先补读数"
        }
      >
        <FlaskConical size={16} />
        {state.test.ran
          ? "试压完成 · 后门已开启"
          : evaluation.testable
            ? "真实夹头试压（进入 S2）"
            : "首裂方向未收敛，禁止试压"}
      </button>
      {!evaluation.testable && !state.test.ran && (
        <p className="hint">
          存活解释对下一次加载给出不同首裂位置，判定保留待定。请新增一处读数继续排除。
        </p>
      )}
    </section>
  );
}
