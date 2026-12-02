import { Check, CircleX, HelpCircle } from "lucide-react";
import type { Evaluation, HypStatus } from "../types";
import { HYPOTHESES } from "../model/photoelastic";

export function HypothesisPanel({
  evaluation,
  testRan,
  unresolved,
}: {
  evaluation: Evaluation;
  testRan: boolean;
  unresolved: string[];
}) {
  return (
    <section className="control-section el-hyps">
      <div className="section-heading">
        <h2>
          <HelpCircle size={17} /> 应力解释筛选
        </h2>
        <span>
          {evaluation.survivors.length} / {HYPOTHESES.length} 存活
        </span>
      </div>
      <ul className="el-hyp-list">
        {evaluation.statuses.map((s: HypStatus) => {
          const meta = HYPOTHESES.find((h) => h.id === s.id)!;
          const held = testRan && s.alive && unresolved.includes(s.id);
          return (
            <li
              key={s.id}
              className={s.alive ? "el-hyp alive" : "el-hyp dead"}
            >
              <header>
                <span className="el-hyp-id">{s.id}</span>
                <strong>{meta.name}</strong>
                {held ? (
                  <span className="el-held">级次待定</span>
                ) : s.alive ? (
                  <Check size={15} aria-label="仍可能成立" />
                ) : (
                  <CircleX size={15} aria-label="已排除" />
                )}
              </header>
              <p>{meta.detail}</p>
              <div className="el-pred">
                预判首裂：
                <b>
                  裂尖 {s.prediction.tip} · 偏转 {s.prediction.kink}°（
                  {s.prediction.bucket}）
                </b>
              </div>
              <small>{s.reason}</small>
            </li>
          );
        })}
      </ul>
      <div className="el-verdict">
        {evaluation.uniqueBucket
          ? `首裂方向已收敛至唯一桶 ${evaluation.uniqueBucket}，可交真实试压确认。`
          : `首裂方向仍有 ${evaluation.buckets.join("、")} 等可能，保留待定。`}
      </div>
    </section>
  );
}
