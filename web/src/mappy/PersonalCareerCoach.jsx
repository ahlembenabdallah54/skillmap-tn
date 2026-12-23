import { useEffect, useRef, useState } from "react";
import { radarLink } from "../components/City.jsx";
import Icon from "../components/Icon.jsx";
import { plural, weeksOf, withArticle } from "../journey.js";
import { matchesOf } from "../network.js";
import { list, whyNext } from "./dialogue.js";
import { useMappy } from "./MappyContext.jsx";
import MappyDock from "./MappySpeechBubble.jsx";

const ACTIONS = [["continue", "Continue my journey", "map"], ["next", "Find my next skill", "target"], ["gaps", "Show my skill gaps", "gaps"],
  ["compare", "Compare career paths", "compare"], ["change", "Change my destination", "flag"]];

/**
 * Mappy on the route of a student. Everything he says comes from the route saved by the server or from the last scan.
 * route: { role, roadmap, learned, mine } where mine are the skills declared or learned.
 */
export default function PersonalCareerCoach({ route, saved, current, network, options, busy, compared, onCompare, onSelect, onDestination }) {
  const { name } = useMappy();
  const { role, roadmap, learned, mine } = route;
  const [topic, setTopic] = useState("hello");
  const [goal, setGoal] = useState("");
  const [cheering, setCheering] = useState(false);
  const count = useRef(learned.length);
  const left = roadmap.filter((step) => !learned.includes(step.skill));
  const lastLearned = roadmap.filter((step) => learned.includes(step.skill)).at(-1);

  // He only celebrates when the student marks a skill as learned
  useEffect(() => {
    const more = learned.length > count.current;
    count.current = learned.length;
    if (!more) return;
    setTopic("hello");
    setCheering(true);
    const timer = setTimeout(() => setCheering(false), 3600);
    return () => clearTimeout(timer);
  }, [learned.length]);

  function choose(next) {
    setTopic(next);
    if (next !== "compare") onCompare("");
    if ((next === "continue" || next === "next") && current) onSelect(current.skill);
    if (next === "gaps") onSelect(null);
  }

  let mood = "encourage";
  let title;
  let body;
  if (topic === "continue" && current) {
    mood = "explain";
    title = lastLearned ? `${lastLearned.skill} is behind you.` : "This is where your journey starts.";
    body = <p>{current.skill} is your station now: {weeksOf(current).toLowerCase()}, about {current.hours} hours. {current.action}</p>;
  } else if (topic === "next" && current) {
    mood = "explain";
    title = `I recommend ${current.skill}.`;
    body = <p>{whyNext(network, current, role)}</p>;
  } else if (topic === "gaps" && left.length) {
    title = `${plural(left.length, "skill")} between you and ${role}.`;
    body = <p className="roles">{left.map((step) => <button type="button" key={step.skill} className="chip" onClick={() => onSelect(step.skill)}>{step.skill}<small>{step.offers} of {step.total}</small></button>)}</p>;
  } else if (topic === "compare") {
    const matches = matchesOf(network, mine);
    const other = matches.find((item) => item.role.name === compared);
    const common = other ? roadmap.filter((step) => other.role.demand.some((row) => row.skill === step.skill)).map((step) => step.skill) : [];
    title = other ? `${role} and ${other.role.name}` : "Which career is closest to what you know?";
    body = other ? (
      <>
        <p>You know {other.has.length} of the {other.role.demand.length} main skills of {withArticle(other.role.name)}{other.has.length > 0 && `: ${list(other.has)}`}.</p>
        <p>{common.length ? `Your current route already helps: ${list(common)} ${common.length === 1 ? "counts" : "count"} for both. The purple rings show ${common.length === 1 ? "it" : "them"}.` : "Your current route has no station in common with it."}</p>
        <div className="dock-actions">
          <button type="button" className="button small" onClick={() => onDestination(other.role.name)}>Make it my destination</button>
          <a className="quiet" href={radarLink(other.role.name)}>See its offers</a>
          <button type="button" className="quiet" onClick={() => onCompare("")}>All professions</button>
        </div>
      </>
    ) : (
      <>
        <ul className="matches">{matches.map(({ role: item, has }) => (
          <li key={item.name}>
            <button type="button" className="quiet" disabled={item.name === role} onClick={() => onCompare(item.name)}>{item.name}{item.name === role && " (your destination)"}</button>
            <span className="track"><span style={{ width: `${(has.length / item.demand.length) * 100}%` }} /></span>
            <span>{has.length} of {item.demand.length}</span>
          </li>))}</ul>
        <p className="small">Number of main skills you declared or learned. It does not measure your level.</p>
      </>
    );
  } else if (topic === "change") {
    title = "Where do you want to go now?";
    body = (
      <form className="goal" onSubmit={(event) => { event.preventDefault(); if (goal) onDestination(goal); }}>
        <label><span className="hidden-text">New destination</span>
          <select value={goal} onChange={(event) => setGoal(event.target.value)}>
            <option value="">Choose a profession</option>
            {options.roles.filter((item) => item !== role).map((item) => <option key={item}>{item}</option>)}
          </select></label>
        <button className="button small" disabled={!goal}>Scan for this destination<Icon name="go" /></button>
        <p>{saved ? "This route stays in My Journey." : "This proposal is not saved yet: approve it first if you want to keep it."} I keep your skills for the new scan.</p>
      </form>
    );
  } else if (!left.length) {
    mood = "celebrate";
    title = roadmap.length ? `You made it to ${role}, ${name}!` : `You already have the main skills, ${name}!`;
    body = <p>{roadmap.length ? "Every station of this route is learned. Compare other careers to find your next adventure." : `The agents found nothing to add for ${role}. Compare other careers to go further.`}</p>;
  } else if (cheering) {
    title = `Well done, ${name}! ${lastLearned?.skill} is yours.`;
    body = <p>{learned.length} of {plural(roadmap.length, "station")} learned. Next one: {current.skill}.</p>;
  } else if (saved) {
    mood = "welcome";
    title = `Good to see you, ${name}!`;
    body = <p>{lastLearned ? `Your last saved station is ${lastLearned.skill}. ` : "Your route is saved. "}{current.skill} is waiting for you on the way to {role}.</p>;
  } else {
    mood = "welcome";
    title = `Here is your personal map, ${name}.`;
    body = <p>I drew it from your scan: {plural(roadmap.length, "station")} to {role}. I would start with {current.skill}.</p>;
  }
  if (cheering) mood = "celebrate";
  if (busy) mood = "think";

  return (
    <MappyDock mood={mood} title={title} className="coach">
      {body}
      <div className="coach-actions" role="group" aria-label="Ask your coach">
        {ACTIONS.filter(([key]) => left.length || !["continue", "next", "gaps"].includes(key)).map(([key, label, icon]) => (
          <button type="button" key={key} className="chip" aria-pressed={topic === key} onClick={() => choose(key)}><Icon name={icon} />{label}</button>
        ))}
        {saved && <a className="chip" href="#journey"><Icon name="chart" />View my progress</a>}
      </div>
    </MappyDock>
  );
}
