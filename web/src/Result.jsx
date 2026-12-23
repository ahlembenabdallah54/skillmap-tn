import { useState } from "react";
import { updatePlan } from "./api.js";
import Demand from "./Demand.jsx";

const weeks = (step) => (step.start_week === step.end_week
  ? `Week ${step.start_week}` : `Weeks ${step.start_week} to ${step.end_week}`);

function download(text) {
  const url = URL.createObjectURL(new Blob(["\ufeff", text], { type: "text/plain;charset=utf-8" }));
  const link = Object.assign(document.createElement("a"), { href: url, download: "skillmap_route.txt" });
  link.click();
  URL.revokeObjectURL(url);
}

export default function Result({ result }) {
  const [plan, setPlan] = useState({ roadmap: result.roadmap, report: result.report, approved: false });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const kept = plan.roadmap.map((step) => step.skill);
  const removed = result.missing.filter((skill) => !kept.includes(skill));
  const total = plan.roadmap.at(-1)?.end_week ?? 0;

  async function change(skills, approved = false) {
    setBusy(true);
    setError("");
    try {
      setPlan(await updatePlan(result.id, skills, approved));
    } catch (e) {
      setError(e.message);
    }
    setBusy(false);
  }

  return (
    <div className="page">
      <h2>Your route to {result.role}</h2>
      <p className="explanation">{result.explanation}</p>
      {result.scope.note && <p className="notice warning">{result.scope.note}</p>}
      {result.unknown.length > 0 && (
        <p className="notice">Not in our dictionary, so not compared with the offers: {result.unknown.join(", ")}.</p>
      )}

      <div className="columns">
        <section aria-label="Route">
          <ol className="route" key={plan.approved}>
            {result.matched.map((skill) => (
              <li className="station passed" key={skill}>
                <span className="when">Done</span>
                <div><h3>{skill}</h3></div>
              </li>
            ))}
            {plan.roadmap.map((step, index) => (
              // The space between two stops grows with the study time
              <li className="station" key={step.skill} style={{ "--hours": step.hours }}>
                <span className="when">{weeks(step)}</span>
                <div>
                  <details open={index === 0}>
                    <summary>
                      <h3>{step.skill}</h3>
                      <span>{step.offers} of {step.total} offers, about {step.hours} hours</span>
                    </summary>
                    <p>{step.action}</p>
                    <p><strong>Practice project:</strong> {step.project}</p>
                    {step.check_first.length > 0 && <p><strong>Make sure you know first:</strong> {step.check_first.join(", ")}</p>}
                  </details>
                  {!plan.approved && (
                    <button className="quiet" disabled={busy} aria-label={`Skip ${step.skill}`}
                      onClick={() => change(kept.filter((skill) => skill !== step.skill))}>Skip</button>
                  )}
                </div>
              </li>
            ))}
            <li className="terminus"><span className="when" /><div><h3>{result.role}</h3></div></li>
          </ol>
        </section>

        <aside>
          <div className="ticket">
            <p className="length"><strong>{total}</strong> {total === 1 ? "week" : "weeks"}</p>
            <p>{plan.roadmap.length} {plan.roadmap.length === 1 ? "skill" : "skills"} to learn at {result.hours_per_week} {result.hours_per_week === 1 ? "hour" : "hours"} a week.</p>
            {removed.length > 0 && !plan.approved && (
              <div className="skipped">
                <p>Skipped. Choose one to put it back:</p>
                {removed.map((skill) => (
                  <button key={skill} className="chip" disabled={busy} onClick={() => change([...kept, skill])}>{skill}</button>
                ))}
              </div>
            )}
            {plan.approved ? (
              <>
                <p className="approved" role="status">You approved this route.</p>
                <button className="primary" onClick={() => download(plan.report)}>Download my route</button>
                <button className="quiet" disabled={busy} onClick={() => change(kept)}>Change my route</button>
              </>
            ) : result.missing.length > 0 && (
              <>
                <p>This is a proposal. Skip what you do not want, then approve it.</p>
                <button className="primary" disabled={busy || !kept.length} onClick={() => change(kept, true)}>Approve my route</button>
              </>
            )}
            {error && <p className="notice error" role="alert">{error}</p>}
          </div>
          <p className="small">{result.limits} Study hours are our estimates.</p>
        </aside>
      </div>

      <section>
        <h2>What the offers ask for</h2>
        <p className="lead">{result.total_offers} {result.scope.category} offers match this role.</p>
        <Demand rows={result.demand} known={result.matched} />
        <p className="small">{result.source}</p>
      </section>

      <details className="method">
        <summary>How this result was produced</summary>
        <div className="scroll">
          <table>
            <thead><tr><th>Agent</th><th>Tool</th><th>Status</th><th>Time</th></tr></thead>
            <tbody>
              {result.trace.map((entry) => (
                <tr key={entry.tool}><td>{entry.agent}</td><td>{entry.tool}</td><td>{entry.status}</td><td>{entry.ms} ms</td></tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="small">
          {result.explanation_source === "llm"
            ? "The summary was worded by an LLM and checked against these results."
            : "The summary was written by fixed rules, without an LLM."}
        </p>
      </details>
    </div>
  );
}
