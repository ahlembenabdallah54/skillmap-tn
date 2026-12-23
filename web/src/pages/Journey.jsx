import { useState } from "react";
import { achievementsOf, plural, progressOf } from "../journey.js";
import { colourOf, islandOf, planetOf } from "../world.js";
import Icon from "../components/Icon.jsx";
import Mappy from "../mappy/MappyCharacter.jsx";
import MappyDock from "../mappy/MappySpeechBubble.jsx";

const day = (date) => new Date(date).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });

function SavedRoute({ route, onOpen, onRemove }) {
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState("");
  const progress = progressOf(route.roadmap, route.learned, route.hours_per_week);

  return (
    <li className="logbook" style={{ "--line": colourOf(route.category) }}>
      <img src={planetOf(route.category)} alt="" />
      <div>
        <h3>{route.role}</h3>
        <p>{progress.learned} of {plural(progress.total, "skill")} learned. {progress.current
          ? `Next station: ${progress.current.skill}, ${plural(progress.weeksLeft, "week")} left.` : "You have arrived."}</p>
        <div className="progress" role="progressbar" aria-label={`Progress to ${route.role}`} aria-valuemin="0" aria-valuemax="100" aria-valuenow={Math.round(progress.ratio * 100)}>
          {route.roadmap.map((step) => <span key={step.skill} title={step.skill} style={{ flexGrow: step.hours }}
            className={route.learned.includes(step.skill) ? "done" : step === progress.current ? "now" : ""} />)}
        </div>
        <p className="small">Saved on {day(route.approved_at)}, from {route.offers} offers.</p>
        {error && <p className="notice error" role="alert">{error}</p>}
      </div>
      <div className="actions">
        <button type="button" className="button" onClick={onOpen}>Open on the map</button>
        {confirming ? (
          <p>Delete this route and its progress?
            <button type="button" className="quiet" onClick={() => onRemove().catch((e) => setError(e.message))}>Delete it</button>
            <button type="button" className="quiet" onClick={() => setConfirming(false)}>Keep it</button></p>
        ) : <button type="button" className="quiet" onClick={() => setConfirming(true)}>Delete this route</button>}
      </div>
    </li>
  );
}

export default function Journey({ user, options, routes, setShown, removeRoute }) {
  const achievements = achievementsOf(routes, options.skill_types);
  const learned = [...new Set(routes.flatMap((route) => route.learned))];
  const best = routes.map((route) => ({ route, ...progressOf(route.roadmap, route.learned, route.hours_per_week) }));
  const active = best.find((item) => item.current) ?? best[0];
  const open = (id) => { setShown(id); window.location.hash = "map"; };

  if (!routes.length) {
    return (
      <main className="page waiting" tabIndex={-1}>
        <Mappy pose="curious" size={15}>
          <h1>Your log is still blank, {user.username}</h1>
          <p>Approve a route on the map and it will appear here, with your progress.</p>
          <a className="button" href="#scanner">Open the Skill Scanner</a>
        </Mappy>
      </main>
    );
  }

  return (
    <main className="page journey-page" tabIndex={-1}>
      <h1>My Journey</h1>
      <p className="lead">{learned.length ? `${plural(learned.length, "skill")} learned on ${plural(routes.length, "route")}.` : "Your first station is waiting."}</p>
      <MappyDock mood={!active.current ? "celebrate" : learned.length ? "encourage" : "welcome"}
        title={!active.current ? `You made it to ${active.route.role}, ${user.username}!` : learned.length ? `${plural(active.learned, "station")} behind you, ${user.username}.` : `Ready for your first station, ${user.username}?`}
        actions={active.current && <button type="button" className="button small" onClick={() => open(active.route.id)}>Continue my journey<Icon name="go" /></button>}>
        <p>{!active.current ? "Every skill of this route is learned. Another career could be your next adventure."
          : learned.length ? `${active.current.skill} comes next on the way to ${active.route.role}. ${plural(active.weeksLeft, "week")} of study left.`
            : `${active.current.skill} opens the way to ${active.route.role}. One step is enough to begin.`}</p>
      </MappyDock>
      <section>
        <h2>My routes</h2>
        <ul>{routes.map((route) => <SavedRoute key={route.id} route={route} onOpen={() => open(route.id)} onRemove={() => removeRoute(route.id)} />)}</ul>
      </section>
      <section>
        <h2>Skills I learned</h2>
        {learned.length ? (
          <ul className="collection">{learned.map((skill) => <li key={skill}><img src={islandOf(skill, options.skill_types).image} alt="" /><strong>{skill}</strong><span>{islandOf(skill, options.skill_types).name}</span></li>)}</ul>
        ) : <p>When you mark a station as learned on the map, its island joins your collection.</p>}
      </section>
      <section>
        <h2>Achievements</h2>
        <ul className="badges">
          {achievements.map((item) => (
            <li key={item.name} className={item.earned ? "earned" : ""}>
              <span className="medal"><Icon name={item.icon} /></span>
              <div><strong>{item.name}</strong><p>{item.rule}</p><p>{item.earned ? "Earned" : `${item.count} of ${item.goal}`}</p></div>
            </li>
          ))}
        </ul>
        <p className="small">Achievements only count the skills you marked as learned.</p>
      </section>
    </main>
  );
}
