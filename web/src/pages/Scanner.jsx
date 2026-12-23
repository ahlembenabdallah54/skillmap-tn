import { useEffect, useRef, useState } from "react";
import { getCoach, talk } from "../api.js";
import { plural, withArticle } from "../journey.js";
import { colourOf, planetOf } from "../world.js";
import Mappy from "../mappy/MappyCharacter.jsx";
import Icon from "../components/Icon.jsx";
import Modal from "../components/Modal.jsx";
import ChatPanel from "../scanner/ChatPanel.jsx";
import LabStage from "../scanner/LabStage.jsx";
import ManualForm from "../scanner/ManualForm.jsx";
import ProfileCard, { isComplete } from "../scanner/ProfileCard.jsx";
import ScanProgress from "../scanner/ScanProgress.jsx";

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

let messageId = 0;
const message = (from, content) => ({ id: (messageId += 1), from, ...content });
/** The profile in the words of the API, and back. */
const toDraft = ({ role, skills, learn, hours, beginner }) => ({ role: role || null, known: skills, learn, hours, beginner });
const fromDraft = ({ role, known, learn, hours, beginner }) => ({ role: role ?? "", skills: known, learn, hours, beginner });

/**
 * Career Diagnosis. Two ways to fill one profile: a conversation with Mappy, or a form.
 * This page stays in memory while the student looks at the others, so nothing typed is lost.
 */
export default function Scanner({ theme, user, options, network, profile, setProfile, proposal, routes, scan }) {
  const [mode, setMode] = useState("chat");
  const [messages, setMessages] = useState([]);
  const [draft, setDraft] = useState("");
  const [pending, setPending] = useState(false);
  const [status, setStatus] = useState("checking");
  const [service, setService] = useState(null);
  const [event, setEvent] = useState("welcome");       // last thing that happened, for Mappy
  const [listening, setListening] = useState(false);
  const [steps, setSteps] = useState(null);            // steps finished by the server during a scan
  const [scanned, setScanned] = useState(null);        // profile of the last scan
  const [failure, setFailure] = useState("");
  const [reviewing, setReviewing] = useState(false);
  const [open, setOpen] = useState(() => !matchMedia("(max-width: 1000px)").matches);
  const result = useRef(null);
  const talkId = useRef(0);                            // changes with a new conversation: late answers are ignored

  useEffect(() => {
    getCoach().then((found) => { setService(found.service); setStatus(found.llm ? "ready" : "basic"); }).catch(() => setStatus("offline"));
  }, []);
  useEffect(() => {                                    // a reaction lasts a moment, then Mappy is calm again
    const time = { welcome: 6000, joy: 1700, celebrate: 4200 }[event];
    if (!time) return undefined;
    const timer = setTimeout(() => setEvent(""), time);
    return () => clearTimeout(timer);
  }, [event]);

  const change = (next) => {
    if (next.skills.length + next.learn.length > profile.skills.length + profile.learn.length) setEvent("joy");
    setProfile(next);
  };

  async function ask(text) {
    const mine = talkId.current;
    const last = messages.findLast((item) => item.from === "mappy");
    setPending(true);
    setEvent("");
    try {
      const answer = await talk(text, toDraft(profile), last?.ask ?? null);
      if (mine !== talkId.current) return;
      setProfile(fromDraft(answer.profile));
      setMessages((all) => [...all, message("mappy", answer)]);
      setStatus(answer.degraded ? "degraded" : answer.source === "llm" ? "connected" : "basic");
      const { known, learn, role, hours } = answer.changes;
      setEvent(known.length || learn.length || role || hours ? "joy" : "");
    } catch (error) {
      if (mine !== talkId.current) return;
      setMessages((all) => [...all, message("error", { text: error.message, retry: text })]);
      setEvent("encourage");
    }
    setPending(false);
  }
  function send(text) {
    setMessages((all) => [...all.filter((item) => item.from !== "error"), message("me", { text })]);
    setDraft("");
    ask(text);
  }
  function retry() {
    const { retry: text } = messages.at(-1);
    setMessages((all) => all.filter((item) => item.from !== "error"));
    ask(text);
  }
  function clear(everything) {
    talkId.current += 1;
    setMessages([]);
    setPending(false);
    setEvent("welcome");
    if (everything) {
      setDraft("");
      setProfile({ role: "", skills: [], learn: [], hours: null, beginner: false });
    }
  }

  async function start(asking = profile) {
    setReviewing(false);
    setFailure("");
    setSteps([]);
    setEvent("");
    try {
      const found = await scan(asking, (step) => setSteps((all) => [...(all ?? []), step]));
      if (!found) return;                              // the student logged out meanwhile
      setScanned(asking);
      setEvent("celebrate");
      const [first] = found.missing;
      setMessages((all) => (all.length ? [...all, message("mappy", { ask: null, choices: [], comment: "", lines: [
        `Your scan is ready: you have ${found.matched.length} of the ${found.demand.length} main skills for ${found.role}.${first ? ` ${first} is the most requested one you miss.` : ""}`] })] : all));
      requestAnimationFrame(() => {
        result.current?.focus({ preventScroll: true });
        result.current?.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
      });
    } catch (error) {
      setFailure(error.message);
      setEvent("encourage");
    } finally {
      setSteps(null);
    }
  }

  const scanning = steps !== null;
  const mood = scanning ? "scan" : pending ? "think" : event || (listening && mode === "chat" ? "listen" : "idle");
  // The gaps of the last scan are shown only while they belong to this profile
  const current = scanned && scanned.role === profile.role && scanned.hours === profile.hours && scanned.skills.join() === profile.skills.join();
  const found = current && proposal ? proposal.analysis.missing.filter((skill) => !profile.learn.includes(skill)) : [];
  const ready = isComplete(profile);
  const remembered = routes[0] && profile.skills.length ? `I remember your route to ${routes[0].role}: your career, your skills and your time are already in your profile. Tell me what changed.` : "";
  const scanButton = (
    <button type="button" className="button" disabled={!ready || scanning || pending} onClick={() => start()}>
      {scanning ? <><span className="spinner" />Scanning…</> : <>Scan my skills<Icon name="go" /></>}</button>
  );

  return (
    <main className="page scanner" tabIndex={-1}>
      <header className="scanner-head">
        <div>
          <p className="gate-badge"><Icon name="magic" />AI-powered career analysis</p>
          <h1>Skill Scanner</h1>
          <p className="lead">Discover your strengths, identify missing skills and build your personalized career roadmap.</p>
        </div>
        <div className={`modes on-${mode}`} role="tablist" aria-label="How to fill my profile"
          onKeyDown={(press) => {
            if (press.key !== "ArrowLeft" && press.key !== "ArrowRight") return;
            const next = mode === "chat" ? "manual" : "chat";
            setMode(next);
            document.getElementById(`tab-${next}`).focus();
          }}>
          {[["manual", "Manual Scan", "form"], ["chat", "Chat with Mappy", "chat"]].map(([key, text, icon]) => (
            <button type="button" key={key} id={`tab-${key}`} role="tab" aria-selected={mode === key} aria-controls={`mode-${key}`} tabIndex={mode === key ? 0 : -1} onClick={() => setMode(key)}><Icon name={icon} />{text}</button>
          ))}
        </div>
      </header>

      <div className="workbench">
        <div className={`desk${scanning ? " busy" : ""}`}>
          <div id="mode-chat" role="tabpanel" aria-labelledby="tab-chat" hidden={mode !== "chat"}>
            <ChatPanel name={user.username} remembered={remembered} messages={messages} pending={pending} status={status} service={service} profile={profile} draft={draft} onDraft={setDraft}
              onSend={send} onRetry={retry} onClear={() => clear(false)} onRestart={() => clear(true)} onListen={setListening} onReview={() => setReviewing(true)} onScan={() => start()} scanning={scanning} />
          </div>
          <div id="mode-manual" role="tabpanel" aria-labelledby="tab-manual" hidden={mode !== "manual"}>
            <ManualForm profile={profile} onChange={change} options={options} network={network} busy={scanning || pending} onScan={start} onChat={() => setMode("chat")} />
          </div>
          {scanning && <ScanProgress done={steps} role={profile.role} />}
        </div>

        <div className="side">
          <LabStage theme={theme} mood={mood} skills={profile.skills} learn={profile.learn} types={options.skill_types} />
          <details className="profile-box" open={open} onToggle={(toggle) => setOpen(toggle.currentTarget.open)}>
            <summary><Icon name="user" /><strong>Your profile</strong><span>{ready ? "Ready to scan" : `${[profile.role, profile.skills.length || profile.beginner, profile.hours].filter(Boolean).length} of 3 completed`}</span><Icon name="down" /></summary>
            <ProfileCard profile={profile} onChange={change} options={options} found={found}>
              {failure && <p className="notice error" role="alert">{failure}</p>}
              {scanButton}
            </ProfileCard>
          </details>
        </div>
      </div>
      {failure && !open && <p className="notice error" role="alert">{failure} <button type="button" className="quiet" onClick={() => start()}>Try again</button></p>}

      {proposal && <div ref={result} tabIndex={-1}><Diagnosis key={proposal.analysis.id} analysis={proposal.analysis} declared={scanned?.skills ?? []} /></div>}
      {reviewing && (
        <Modal title="Is this right?" onClose={() => setReviewing(false)} className="review">
          <p>Correct anything I misunderstood. The scan uses your career, the skills you have and your time.</p>
          <ProfileCard prefix="review" profile={profile} onChange={change} options={options}>{scanButton}</ProfileCard>
        </Modal>
      )}
    </main>
  );
}
