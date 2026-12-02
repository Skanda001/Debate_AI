import { Scale, Check, AlertCircle } from "lucide-react";

function ScoreBar({ score, isWinner }) {
  if (score == null) return null;
  const pct = Math.max(0, Math.min(100, score));
  const tone = isWinner
    ? "var(--winner)"
    : pct >= 70
      ? "var(--ink)"
      : pct >= 40
        ? "var(--accent)"
        : "var(--error)";
  return (
    <div className="score-bar-wrap">
      <div className="score-bar" style={{ width: `${pct}%`, background: tone }} />
    </div>
  );
}

function JudgePanel({ judge, judging, evaluations }) {
  return (
    <section className="judge-panel">
      <div className="judge-header">
        <div className="judge-eyebrow">
          <Scale size={13} />
          <span className="judge-label">ARBITER EVALUATION</span>
        </div>
        <h2>{judging ? "Evaluating candidate responses…" : "Evaluation Summary"}</h2>
      </div>

      {judging && !judge && (
        <div className="judging-state">
          <span className="status-pulse" />
          <p className="judging-text">
            Cross-checking factual accuracy, completeness, and edge-case coverage…
          </p>
        </div>
      )}

      {judge && (
        <>
          <div className="judge-summary-grid">
            <div className="judge-main-verdict">
              <div className="judge-verdict-title">
                <Check size={14} className="verdict-icon-pass" />
                <h3>Winning Rationale</h3>
              </div>
              <p className="judge-reason">{judge.reason}</p>
            </div>

            {judge.why_others_lost && (
              <div className="judge-why-others-card">
                <div className="why-others-header">
                  <AlertCircle size={14} className="verdict-icon-fail" />
                  <h4>Runner-Up Shortfalls</h4>
                </div>
                <p className="why-others-text">{judge.why_others_lost}</p>
              </div>
            )}
          </div>

          {judge.consensus && (
            <div className="judge-consensus">
              <span className="consensus-tag">CONSENSUS</span>
              <p>{judge.consensus}</p>
            </div>
          )}

          {evaluations && evaluations.length > 0 && (
            <div className="eval-list">
              <div className="eval-list-head">
                <h4 className="eval-list-title">Model Scorecard</h4>
                <span className="eval-list-scale">0 — 100 RUBRIC</span>
              </div>
              <div className="eval-rows">
                {evaluations.map((e) => {
                  const isWinner = e.model === judge.winner_model_id;
                  return (
                    <div
                      className={`eval-row${isWinner ? " winner-eval" : ""}`}
                      key={e.model}
                    >
                      <div className="eval-head">
                        <div className="eval-model-name">
                          <span>{e.display_name || e.model}</span>
                          {isWinner && <span className="eval-winner-tag">WINNER</span>}
                        </div>
                        <span className="eval-score">
                          {e.score != null ? `${e.score} / 100` : "—"}
                        </span>
                      </div>

                      <ScoreBar score={e.score} isWinner={isWinner} />

                      {e.verdict && <p className="eval-verdict">{e.verdict}</p>}

                      {e.why_not_winner && !isWinner && (
                        <div className="eval-why-not-box">
                          <span className="why-not-tag">DEFICIT</span>
                          <span className="why-not-text">{e.why_not_winner}</span>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </>
      )}
    </section>
  );
}

export default JudgePanel;