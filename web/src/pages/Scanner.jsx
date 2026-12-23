import { useRef, useState } from "react";
import { understand } from "../api.js";
import { plural, withArticle } from "../journey.js";
import { colourOf, planetOf } from "../world.js";
import Mappy from "../mappy/MappyCharacter.jsx";
import MappyLive from "../mappy/MappyLive.jsx";
import SkillPicker from "../components/SkillPicker.jsx";

function Diagnosis({ analysis, declared }) {
  const { demand, matched, missing, roadmap, unknown } = analysis;
  const offers = new Map(demand.map((row) => [row.skill, row]));
  const others = declared.filter((skill) => !matched.includes(skill) && !unknown.includes(skill));
  // Prerequisites that are neither declared by the student nor planned in the roadmap
  const toCheck = [...new Set(roadmap.flatMap((step) => step.check_first))]
    .map((skill) => ({ skill, before: roadmap.filter((step) => step.check_first.includes(skill)).map((step) => step.skill) }));

  return (
    <section className="diagnosis" style={{ "--line": colourOf(analysis.scope.category) }}>
      <div className="score">
        <img src={planetOf(analysis.scope.category)} alt="" />
        <div>
          <h2>You have {matched.length} of the {demand.length} main skills for {withArticle(analysis.role)}</h2>
          <ol aria-label="Main skills, most requested first">
            {demand.map((row) => <li key={row.skill} className={matched.includes(row.skill) ? "on" : ""} title={`${row.skill}: ${matched.includes(row.skill) ? "you have it" : "missing"}`} />)}
          </ol>
        </div>
      </div>
      <p className="explanation">{analysis.explanation}</p>
      {analysis.scope.note && <p className="notice warning">{analysis.scope.note}</p>}

      <div className="groups">
        <div className="group have">
          <h3>You already have</h3>
          {matched.length ? <ul>{matched.map((skill) => <li key={skill}><strong>{skill}</strong><span>{offers.get(skill).offers} of {offers.get(skill).total} offers</span></li>)}</ul>
            : <p>None of the main skills yet. Every explorer starts somewhere.</p>}
          {others.length > 0 && <p>Also in your profile, but not a main skill for this role: {others.join(", ")}.</p>}
          {unknown.length > 0 && <p>Not in our dictionary, so not compared: {unknown.join(", ")}.</p>}
        </div>
        <div className="group check">
          <h3>Check these first</h3>
          {toCheck.length ? <ul>{toCheck.map(({ skill, before }) => <li key={skill}><strong>{skill}</strong><span>needed for {before.join(", ")}</span></li>)}</ul>
            : <p>No prerequisite is missing from your profile.</p>}
          {toCheck.length > 0 && <p>You did not list these foundations. Refresh them if you are not sure.</p>}
        </div>
        <div className="group missing">
          <h3>You are missing</h3>
          {missing.length ? <ul>{missing.map((skill) => <li key={skill}><strong>{skill}</strong><span>{offers.get(skill).offers} of {offers.get(skill).total} offers</span></li>)}</ul>
            : <p>Nothing. You declared every main skill.</p>}
        </div>
      </div>

      {roadmap.length > 0 && (
        <div className="onward">
          <Mappy pose="guiding" size={10}>I drew a route of {plural(roadmap.length, "station")} and {plural(roadmap.at(-1).end_week, "week")}. You decide what stays on it.</Mappy>
          <a className="button" href="#map">Open my route on the map</a>
        </div>
      )}

      <details className="method">
        <summary>How this result was produced</summary>
        <div className="scroll">
          <table>
            <thead><tr><th>Agent</th><th>Tool</th><th>Status</th><th>Time</th></tr></thead>
            <tbody>{analysis.trace.map((entry) => <tr key={entry.tool}><td>{entry.agent}</td><td>{entry.tool}</td><td>{entry.status}</td><td>{entry.ms} ms</td></tr>)}</tbody>
          </table>
        </div>
        <p>{analysis.explanation_source === "llm" ? "The summary was worded by an LLM and checked against these results."
          : "The summary was written by fixed rules, without an LLM."}</p>
        <p>{analysis.source}</p>
      </details>
    </section>
  );
}

/** Career Diagnosis: the profile of the student and the answer of the agents. */
export default function Scanner({ options, profile, setProfile, proposal, scan }) {
  const [sentence, setSentence] = useState("");
  const [message, setMessage] = useState(null);
  const [busy, setBusy] = useState("");
  const [scanned, setScanned] = useState([]);
  const result = useRef(null);
  const set = (change) => setProfile((current) => ({ ...current, ...change }));

  async function readSentence(event) {
    event.preventDefault();
    if (!sentence.trim()) return;
    setBusy("reading");
    setMessage(null);
    try {
      const found = await understand(sentence);
      set({ skills: found.skills, ...(found.role && { role: found.role }) });
      setMessage(found.role
        ? { mood: "encourage", text: "I filled in your profile. Check it, and remove any skill you do not have." }
        : { mood: "think", text: "I do not know this role yet. Choose the closest one in the list." });
    } catch (e) {
      setMessage({ mood: "sorry", text: e.message, failed: true });
    }
    setBusy("");
  }

  async function submit(event) {
    event.preventDefault();
    setBusy("scanning");
    setMessage(null);
    try {
      const found = await scan(profile);
      setScanned(profile.skills);
      if (found) {
        const [first] = found.missing;
        setMessage({ mood: first ? "explain" : "celebrate", text: `You have ${found.matched.length} of the ${found.demand.length} main skills.${first ? ` ${first} is the most requested one you miss.` : ""}` });
      }
      requestAnimationFrame(() => result.current?.focus());
    } catch (e) {
      setMessage({ mood: "sorry", text: e.message, failed: true });
    }
    setBusy("");
  }

  const mood = busy ? "think" : message?.mood ?? (profile.skills.length ? "encourage" : "welcome");
  const says = busy === "scanning" ? "Three agents are at work: they read the offers, compare your skills, then draw your route…"
    : busy === "reading" ? "Reading your sentence…"
      : message?.text ?? (profile.skills.length ? `${plural(profile.skills.length, "skill")} ready to scan.` : "Tell me what you already know.");

  return (
    <main className="page scanner" tabIndex={-1}>
      <div className="bay">
        <div className="controls">
          <h1>Skill Scanner</h1>
          <form onSubmit={submit}>
            <div className="field"><label htmlFor="role">I want to become</label>
              <select id="role" value={profile.role} onChange={(e) => set({ role: e.target.value })}>
                {options.roles.map((name) => <option key={name}>{name}</option>)}
              </select></div>
            <div className="field"><label htmlFor="skills">I already know</label>
              <SkillPicker all={options.skills} value={profile.skills} onChange={(skills) => set({ skills })} /></div>
            <div className="field"><label htmlFor="hours">I can study <strong>{plural(profile.hours, "hour")}</strong> a week</label>
              <input id="hours" type="range" min="1" max="40" value={profile.hours} onChange={(e) => set({ hours: Number(e.target.value) })} /></div>
            <button className="button" disabled={busy !== ""}>{busy === "scanning" ? "Scanning…" : "Scan my skills"}</button>
          </form>
          <details className="sentence">
            <summary>Or say it in one sentence</summary>
            <form onSubmit={readSentence}>
              <label htmlFor="sentence">What do you know, and what do you want to become?</label>
              <input id="sentence" value={sentence} maxLength={500} onChange={(e) => setSentence(e.target.value)}
                placeholder="I know Python and Excel but not SQL, I want to become a data analyst" />
              <button className="button second" disabled={busy !== "" || !sentence.trim()}>Fill in my profile</button>
              {options.llm && <p>An external AI service reads this sentence, your role and your skills. Leave out personal details.</p>}
            </form>
          </details>
        </div>
        <div className={`booth ${busy ? "working" : ""}`}>
          <div className="beam" aria-hidden="true" />
          <div className="booth-guide"><p className="speech" role={message?.failed ? "alert" : "status"}>{says}</p><MappyLive mood={mood} side={-1} size={20} /></div>
        </div>
      </div>
      {proposal && <div ref={result} tabIndex={-1}><Diagnosis key={proposal.analysis.id} analysis={proposal.analysis} declared={scanned} /></div>}
    </main>
  );
}
