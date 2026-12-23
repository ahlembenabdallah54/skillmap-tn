import { useRef, useState } from "react";
import { analyze, understand } from "./api.js";
import SkillPicker from "./SkillPicker.jsx";
import Result from "./Result.jsx";

export default function Planner({ options }) {
  const [skills, setSkills] = useState([]);
  const [role, setRole] = useState("Data Analyst");
  const [hours, setHours] = useState(8);
  const [sentence, setSentence] = useState("");
  const [message, setMessage] = useState(null);
  const [busy, setBusy] = useState("");
  const [result, setResult] = useState(null);
  const resultRef = useRef(null);

  async function readSentence(event) {
    event.preventDefault();
    if (!sentence.trim()) return;
    setBusy("reading");
    setMessage(null);
    try {
      const found = await understand(sentence);
      setSkills(found.skills);
      if (found.role) setRole(found.role);
      setMessage(found.role
        ? { text: "Your route is filled in above. Check it and remove any skill you do not have." }
        : { kind: "warning", text: "This role is not on our map yet. Choose the closest one in the list above." });
    } catch (e) {
      setMessage({ kind: "error", text: e.message });
    }
    setBusy("");
  }

  async function build(event) {
    event.preventDefault();
    setBusy("building");
    setMessage(null);
    try {
      setResult(await analyze({ role, skills, hours_per_week: hours }));
      requestAnimationFrame(() => resultRef.current?.focus());
    } catch (e) {
      setResult(null);
      setMessage({ kind: "error", text: e.message });
    }
    setBusy("");
  }

  return (
    <main>
      <section className="sign">
        <div className="page">
          <h1>Find the skills between you and the job you want.</h1>
          <form className="trip" onSubmit={build}>
            <div className="stop from">
              <label htmlFor="skills">I already know</label>
              <SkillPicker all={options.skills} value={skills} onChange={setSkills} />
            </div>
            <div className="stop to">
              <label htmlFor="role">I want to become</label>
              <select id="role" value={role} onChange={(e) => setRole(e.target.value)}>
                {options.roles.map((name) => <option key={name}>{name}</option>)}
              </select>
            </div>
            <div className="pace">
              <label htmlFor="hours">I can study <strong>{hours} {hours === 1 ? "hour" : "hours"}</strong> a week</label>
              <input id="hours" type="range" min="1" max="40" value={hours} onChange={(e) => setHours(Number(e.target.value))} />
              <button className="primary" disabled={busy !== ""}>
                {busy === "building" ? "Building your route…" : "Build my route"}
              </button>
            </div>
          </form>
          <details className="sentence">
            <summary>Or say it in one sentence</summary>
            <form onSubmit={readSentence}>
              <label htmlFor="sentence">What do you know, and what do you want to become?</label>
              <div>
                <input id="sentence" value={sentence} maxLength={500} onChange={(e) => setSentence(e.target.value)}
                  placeholder="I know Python and Excel but not SQL, I want to become a data analyst" />
                <button disabled={busy !== "" || !sentence.trim()}>{busy === "reading" ? "Reading…" : "Fill in my route"}</button>
              </div>
              {options.llm && <p>An external AI service reads this sentence, your role and your skills. Leave out personal details.</p>}
            </form>
          </details>
          <div aria-live="polite">
            {message && <p className={`notice ${message.kind ?? ""}`}>{message.text}</p>}
          </div>
        </div>
      </section>
      {result && (
        <div ref={resultRef} tabIndex={-1} className="result">
          <Result key={result.id} result={result} />
        </div>
      )}
    </main>
  );
}
