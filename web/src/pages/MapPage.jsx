import { useEffect, useState } from "react";
import { openPage } from "../access.js";
import { plural, progressOf } from "../journey.js";
import { colourOf } from "../world.js";
import Mappy from "../mappy/MappyCharacter.jsx";
import CareerExplorer from "../components/CareerExplorer.jsx";
import Icon from "../components/Icon.jsx";
import Legend from "../components/Legend.jsx";
import MetroMap from "../components/MetroMap.jsx";
import MilestoneList from "../components/MilestoneList.jsx";
import StationPanel from "../components/StationPanel.jsx";
import { useMappy } from "../mappy/MappyContext.jsx";
import MappyLive from "../mappy/MappyLive.jsx";
import PersonalCareerCoach from "../mappy/PersonalCareerCoach.jsx";
import { isShared } from "../network.js";

const small = () => window.matchMedia("(max-width: 1000px)").matches;

function download(text) {
  const url = URL.createObjectURL(new Blob(["\ufeff", text], { type: "text/plain;charset=utf-8" }));
  Object.assign(document.createElement("a"), { href: url, download: "skillmap_route.txt" }).click();
  URL.revokeObjectURL(url);
}

/** One route on the map: the proposal of the agents, or a route saved in the account. */
function Expedition({ route, saved, theme, user, options, network, world }) {
  const { mode } = useMappy();
  const [compared, setCompared] = useState("");        // profession compared with the destination
  const { roadmap, learned } = route;
  const { current, ...progress } = progressOf(roadmap, learned, route.hours);
  const [view, setView] = useState(() => (window.matchMedia("(max-width: 700px)").matches ? "list" : "map"));
  const [selected, setSelected] = useState(() => (small() ? null : (current ?? roadmap[0])?.skill ?? null));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const step = roadmap.find((item) => item.skill === selected);
  const kept = roadmap.map((item) => item.skill);
  const approved = !saved && world.proposal.plan.approved;
  const skipped = saved ? [] : world.proposal.analysis.missing.filter((skill) => !kept.includes(skill));

  async function attempt(action) {
    setBusy(true);
    setError("");
    try {
      await action();
    } catch (e) {
      setError(e.message);
    }
    setBusy(false);
  }
  // Purple rings: skills shared with the compared profession, else with another job field
  const other = network.roles.find((item) => item.name === compared);
  const sharedSkill = (skill) => (other ? other.demand.some((row) => row.skill === skill) : isShared(network, skill));
  function changeDestination(role) {
    world.setProfile((profile) => ({ ...profile, role, skills: route.mine, learn: profile.learn.filter((skill) => !route.mine.includes(skill)) }));
    openPage("scanner");
  }
  const shared = { roadmap, learned, current, types: options.skill_types, selected, onSelect: setSelected };

  return (
    <div className="expedition" style={{ "--line": colourOf(route.field) }}>
      <header className="intro">
        <div>
          <h1>Route to {route.role}</h1>
          <p className="lead">{saved
            ? current ? `${progress.learned} of ${plural(progress.total, "skill")} learned, ${plural(progress.weeksLeft, "week")} left at ${plural(route.hours, "hour")} a week.` : "You have arrived. Every skill of this route is learned."
            : roadmap.length ? `${plural(roadmap.length, "station")}, ${plural(roadmap.at(-1).end_week, "week")} at ${plural(route.hours, "hour")} a week.` : "There is no station on this route."}</p>
        </div>
        <div className="switch" role="group" aria-label="View">
          <button type="button" aria-pressed={view === "map"} onClick={() => setView("map")}>Map</button>
          <button type="button" aria-pressed={view === "list"} onClick={() => setView("list")}>List</button>
        </div>
      </header>

      {!saved && (
        <div className="control">
          {approved ? (
            <>
              <p><strong>You approved this route.</strong> {user?.role === "student" && "Save it to follow your progress."}</p>
              {user?.role === "student" && <button type="button" className="button" disabled={busy} onClick={() => attempt(() => world.save(kept))}>Save in My Journey</button>}
              <button type="button" className="quiet" onClick={() => download(world.proposal.plan.report)}>Download my route</button>
              <button type="button" className="quiet" disabled={busy} onClick={() => attempt(() => world.changePlan(kept))}>Change my route</button>
            </>
          ) : world.proposal.analysis.missing.length > 0 ? (
            <>
              <p><strong>This is a proposal.</strong> Open a station to read it or skip it, then approve the route.</p>
              <button type="button" className="button" disabled={busy || !kept.length} onClick={() => attempt(() => world.changePlan(kept, true))}>Approve my route</button>
            </>
          ) : <p>You declared every main skill for this role, so the agents have nothing to add.</p>}
          {skipped.length > 0 && !approved && (
            <div className="skipped"><span>Skipped. Choose one to put it back:</span>
              {skipped.map((skill) => <button type="button" key={skill} className="chip" disabled={busy} onClick={() => attempt(() => world.changePlan([...kept, skill]))}>{skill}</button>)}</div>
          )}
        </div>
      )}
      {error && <p className="notice error" role="alert">{error}</p>}
      {mode === "coach" && (
        <PersonalCareerCoach route={route} saved={saved} current={current} network={network} options={options} busy={busy}
          compared={compared} onCompare={setCompared} onSelect={setSelected} onDestination={changeDestination} />
      )}

      <div className={`terrain ${step ? "with-panel" : ""}`}>
        <div className={view === "map" ? "sky-map" : ""}>
          {view === "map"
            ? <MetroMap {...shared} role={route.role} field={route.field} known={route.known} theme={theme} shared={sharedSkill} />
            : <MilestoneList {...shared} />}
          <Legend personal shared={other && `Shared with ${other.name}`} />
        </div>
        {step && (
          <StationPanel {...shared} step={step} onClose={() => setSelected(null)}>
            {saved ? (
              <button type="button" className={learned.includes(step.skill) ? "button second" : "button"} disabled={busy}
                onClick={() => attempt(async () => {
                  const adding = !learned.includes(step.skill);
                  await world.toggleLearned(saved, step.skill);
                  const following = roadmap.find((item) => item !== step && !learned.includes(item.skill));
                  if (adding && following && !small()) setSelected(following.skill);   // Mappy travels to the next station
                })}>
                {learned.includes(step.skill) ? "Mark as not learned" : "I learned this"}
              </button>
            ) : !approved && (
              <button type="button" className="button second" disabled={busy}
                onClick={() => attempt(async () => { await world.changePlan(kept.filter((skill) => skill !== step.skill)); setSelected(null); })}>
                Skip this station
              </button>
            )}
          </StationPanel>
        )}
      </div>
      <p className="small">This plan is a proposal based on trends observed in the analyzed offers. They do not represent the whole
        Tunisian market, and the plan does not guarantee a job. Study hours are our estimates.</p>
    </div>
  );
}

/** The fields and their skills, for everybody. The colours are personal only after a scan. */
function Careers({ title, lead, ...rest }) {
  return (
    <>
      <h1>{title}</h1>
      <p className="lead">{lead}</p>
      <CareerExplorer {...rest} />
    </>
  );
}

/** A student without a scan: Mappy proposes to begin, or to look around first. */
function StartingPoint({ onExplore }) {
  return (
    <main className="page waiting" tabIndex={-1}>
      <div className="starting-point">
        <MappyLive mood="welcome" size={15} />
        <h1>Let's discover your starting point!</h1>
        <p>Scan your skills first. The agents will draw your route from real offers, station by station.</p>
        <div className="modal-actions pair-actions">
          <a className="button" href="#scanner">Scan my skills<Icon name="go" /></a>
          <button type="button" className="button second" onClick={onExplore}>Explore manually</button>
        </div>
      </div>
    </main>
  );
}

export default function MapPage(world) {
  const { user, options, network, theme, profile, proposal, routes, shown, setShown } = world;
  const saved = routes.find((route) => route.id === shown) ?? (proposal ? null : routes[0]);
  const showProposal = proposal && !saved;

  useEffect(() => { if (saved && shown !== saved.id) setShown(saved.id); }, [saved, shown, setShown]);

  const { mode } = useMappy();
  const [view, setView] = useState("route");           // "route" or "careers"
  if (!network) return <main className="page waiting" tabIndex={-1}><Mappy pose="loading" size={12}><p role="status">Reading the job offers…</p></Mappy></main>;
  const facts = "Each line is a job field, each stop one of its main skills, read in real offers.";
  if (!saved && !showProposal) {
    if (mode === "coach" && view === "route") return <StartingPoint onExplore={() => setView("careers")} />;
    return (
      <main className="page" tabIndex={-1}>
        <Careers title="Skillverse Map" lead={facts} network={network} options={options} />
        {mode === "coach" && <p className="after-map"><a className="button" href="#scanner">Scan my skills<Icon name="go" /></a></p>}
      </main>
    );
  }

  const route = saved
    ? { role: saved.role, field: saved.category, hours: saved.hours_per_week, roadmap: saved.roadmap, learned: saved.learned, known: saved.declared.slice(0, 3),
      mine: [...new Set([...saved.declared, ...saved.learned])] }
    : { role: proposal.analysis.role, field: proposal.analysis.scope.category, hours: proposal.analysis.hours_per_week,
      roadmap: proposal.plan.roadmap, learned: [], known: proposal.analysis.matched.slice(0, 3),
      mine: [...new Set([...proposal.analysis.matched, ...profile.skills])] };
  const next = progressOf(route.roadmap, route.learned, route.hours).current?.skill;
  const stateOf = (skill) => (route.mine.includes(skill) ? "known" : skill === next ? "next" : "missing");

  return (
    <main className="page map-page" tabIndex={-1}>
      <div className="switch map-switch" role="group" aria-label="Map shown">
        <button type="button" aria-pressed={view === "route"} onClick={() => setView("route")}>My route</button>
        <button type="button" aria-pressed={view === "careers"} onClick={() => setView("careers")}>All careers</button>
      </div>
      {view === "route" && routes.length + (proposal ? 1 : 0) > 1 && (
        <label className="chooser">Route shown
          <select value={saved ? saved.id : "proposal"} onChange={(e) => setShown(e.target.value === "proposal" ? "proposal" : Number(e.target.value))}>
            {proposal && <option value="proposal">New proposal: {proposal.analysis.role}</option>}
            {routes.map((item) => <option key={item.id} value={item.id}>{item.role}, saved on {new Date(item.approved_at).toLocaleDateString("en-GB")}</option>)}
          </select>
        </label>
      )}
      {view === "careers" ? (
        <Careers title="All careers" lead={`${facts} The colours show what you know on the way to ${route.role}.`} network={network} options={options} stateOf={stateOf} role={route.role} />
      ) : <Expedition key={saved ? saved.id : proposal.analysis.id} route={route} saved={saved} theme={theme} user={user} options={options} network={network} world={world} />}
    </main>
  );
}
