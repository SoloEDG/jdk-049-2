import { Bookmark } from "lucide-react";
import type { BenchState, Evaluation } from "../types";
import { HYPOTHESES, probeById } from "../model/photoelastic";

interface Props {
  state: BenchState;
  evaluation: Evaluation;
}

export function ReadingArchive({ state, evaluation }: Props) {
  const sorted = [...state.readings].sort((a, b) => {
    const pa = probeById(a.probeId);
    const pb = probeById(b.probeId);
    return a.step - b.step || pa.x - pb.x;
  });
  const pending = evaluation.survivors
    .map((id) => HYPOTHESES.find((h) => h.id === id)!.name)
    .join("、");

  return (
    <section className="control-section el-archive" aria-label="读数档案">
      <div className="section-heading">
        <h2>
          <Bookmark size={17} /> 原始条纹档案
        </h2>
        <span>{state.readings.length} 条读数</span>
      </div>
      <ul className="el-read-list">
        {sorted.map((r) => {
          const probe = probeById(r.probeId);
          return (
            <li key={`${r.probeId}-${r.step}`}>
              <header>
                <b>{r.probeId}</b>
                <span>
                  S{r.step} · {probe.note}
                </span>
              </header>
              <p>
                条纹级次 N={r.order.toFixed(2)}（小数 {r.frac.toFixed(2)}
                ，整级次不可由颜色定）· 主轴 {r.axis.toFixed(1)}°
              </p>
              {r.kills.length > 0 && (
                <small className="el-kills">
                  本读数排除：{r.kills.join("、")}
                </small>
              )}
            </li>
          );
        })}
      </ul>
      <div className="el-pending">
        未确定范围：
        {state.test.ran
          ? state.test.unresolved.length
            ? `首裂方向已闭合；条纹级次仍有歧义 — ${state.test.unresolved
                .map((id) => HYPOTHESES.find((h) => h.id === id)!.name)
                .join("、")}（仅靠颜色无法区分，留档）`
            : "试压后已完全闭合"
          : `仍相容解释 — ${pending}`}
      </div>
      {state.test.ran && state.test.actual && (
        <div className="el-door">
          后门开启依据：真实夹头试压中 {state.test.actual.tip} 先裂（
          {state.test.actual.bucket}）与收敛后的唯一首裂方向一致；错误预测
          {state.test.eliminated.length
            ? ` ${state.test.eliminated.join("、")} 被实测排除`
            : "在试压前已由读数排除"}
          。参与判定的原始条纹读数与未确定范围均已留档。
        </div>
      )}
    </section>
  );
}
