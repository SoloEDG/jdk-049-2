import { useEffect, useMemo, useReducer, useState } from "react";
import { benchReducer, loadBench, saveBench } from "../model/store";
import { evaluate } from "../model/inference";
import { BenchCanvas } from "./BenchCanvas";
import { LoadControls } from "./LoadControls";
import { HypothesisPanel } from "./HypothesisPanel";
import { ReadingArchive } from "./ReadingArchive";

export function BenchShell() {
  const [state, dispatch] = useReducer(benchReducer, undefined, loadBench);
  const [saved, setSaved] = useState(true);
  const evaluation = useMemo(() => evaluate(state), [state]);
  const prediction = evaluation.uniqueBucket
    ? evaluation.statuses.find((s) => s.alive)!.prediction
    : null;

  useEffect(() => {
    setSaved(saveBench(state));
  }, [state]);

  return (
    <main className="layout el-layout">
      <aside className="left-rail el-left">
        <section className="control-section el-brief">
          <div className="section-heading">
            <h2>读片规程</h2>
          </div>
          <ol className="el-rules">
            <li>颜色周期会重复：同一条青线可对应不同整级次，只记录小数级次。</li>
            <li>主轴只定 mod 90°，缺口两侧等倾线可能转向，不可整体取反。</li>
            <li>同时核对已知加载（S1=2×S0）、边缘受力区间与片内平衡。</li>
            <li>禁止逐区挑最接近颜色，禁止直接按夹头位置画裂缝。</li>
            <li>仅当所有存活解释给出同一首裂方向才可试压；否则新增读数。</li>
          </ol>
          <p className="el-save">{saved ? "档案已本地留档" : "留档失败"}</p>
        </section>
        <ReadingArchive state={state} evaluation={evaluation} />
      </aside>

      <section className="work">
        <header className="room-title">
          <div>
            <p>新增工位 · 光弹读片台</p>
            <h2>缺口树脂片应力推断</h2>
          </div>
          <span className="material">
            透明环氧树脂 · 双可调夹头 · 圆偏振光场
          </span>
        </header>
        <BenchCanvas
          state={state}
          prediction={state.test.ran ? null : prediction}
          onPick={(probeId) => dispatch({ type: "read", probeId })}
        />
        <footer className="stage-footer">
          <span>
            <i className={evaluation.uniqueBucket ? "ready-dot" : ""} />
            {state.test.ran
              ? "试压完成，裂口已按真实场扩展"
              : evaluation.uniqueBucket
                ? `首裂方向收敛：${evaluation.uniqueBucket}`
                : "首裂方向待定，存活解释尚未收敛"}
          </span>
          <span className="el-step-tag">当前加载步 S{state.step}（F={state.step + 1}）</span>
        </footer>
      </section>

      <aside className="instrument">
        <LoadControls
          state={state}
          evaluation={evaluation}
          onStep={(step) => dispatch({ type: "step", step })}
          onClamp={(side, value) => dispatch({ type: "clamp", side, value })}
          onLayer={(layer) => dispatch({ type: "layer", layer })}
          onTest={() => dispatch({ type: "test" })}
          onReset={() => dispatch({ type: "reset" })}
        />
        <HypothesisPanel
          evaluation={evaluation}
          testRan={state.test.ran}
          unresolved={state.test.unresolved}
        />
      </aside>
    </main>
  );
}
