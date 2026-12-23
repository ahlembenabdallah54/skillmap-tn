import Icon from "../components/Icon.jsx";

/** The steps of the workflow (STEPS in src/api/app.py) and what each one does. */
const STEPS = [
  ["retrieve_jobs", "Reading the job offers"], ["classify_jobs", "Matching your target career"], ["analyze_market", "Analyzing market demand"],
  ["calculate_gap", "Identifying your skill gaps"], ["build_roadmap", "Drawing your route"], ["assemble_response", "Preparing your recommendations"],
];

/** done: steps the server has finished. The bar has no percentage: the time of a step is not known in advance. */
export default function ScanProgress({ done, role }) {
  const now = STEPS.findIndex(([step]) => !done.includes(step));
  return (
    <div className="scan-progress" role="status">
      <h2>Scanning for {role}</h2>
      <div className="scan-bar" aria-hidden="true"><i /></div>
      <ol>{STEPS.map(([step, text], i) => (
        <li key={step} className={done.includes(step) ? "done" : i === now ? "now" : ""}><span>{done.includes(step) ? <Icon name="check" /> : i === now ? <span className="spinner" /> : null}</span>{text}</li>
      ))}</ol>
    </div>
  );
}
