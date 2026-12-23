import { useEffect, useState } from "react";
import { mayOpen } from "../access.js";
import { plural, progressOf } from "../journey.js";
import { colourOf } from "../world.js";
import Kimo from "../components/Kimo.jsx";
import Demand from "../components/Demand.jsx";
import Icon from "../components/Icon.jsx";
import MetroMap from "../components/MetroMap.jsx";
import MilestoneList from "../components/MilestoneList.jsx";
import SkillNetwork from "../components/SkillNetwork.jsx";
import StationPanel from "../components/StationPanel.jsx";

const small = () => window.matchMedia("(max-width: 1000px)").matches;

function download(text) {
  const url = URL.createObjectURL(new Blob(["\ufeff", text], { type: "text/plain;charset=utf-8" }));
  Object.assign(document.createElement("a"), { href: url, download: "skillmap_route.txt" }).click();
  URL.revokeObjectURL(url);
}

/** One route on the map: the proposal of the agents, or a route saved in the account. */
function Expedition({ route, saved, theme, user, options, world }) {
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

      <div className={`terrain ${step ? "with-panel" : ""}`}>
        <div className={view === "map" ? "sky-map" : ""}>
          {view === "map"
            ? <MetroMap {...shared} role={route.role} field={route.field} known={route.known} theme={theme} />
            : <MilestoneList {...shared} />}
        </div>
        {step && (
          <StationPanel {...shared} step={step} onClose={() => setSelected(null)}>
            {saved ? (
              <button type="button" className={learned.includes(step.skill) ? "button second" : "button"} disabled={busy}
                onClick={() => attempt(() => world.toggleLearned(saved, step.skill))}>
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

/** Public map: the job fields and their main skills. Nothing personal. */
function PublicMap({ network, user }) {
  const [field, setField] = useState("");
  const chosen = network?.fields.find((item) => item.name === field) ?? network?.fields[0];
  if (!chosen) return <main className="page waiting" tabIndex={-1}><Kimo pose="loading" size={12}><p role="status">Reading the job offers…</p></Kimo></main>;
  return (
    <main className="page" tabIndex={-1} style={{ "--line": colourOf(chosen.name) }}>
      <h1>Skillverse Map</h1>
      <p className="lead">Each line is a job field, each stop one of its main skills, read in real offers. Choose a line to see what it asks for.</p>
      <section><div className="scroll"><SkillNetwork network={network} field={chosen.name} known={[]} onPick={setField} /></div></section>
      <div className="syllabus">
        <section>
          <h2>{chosen.name}</h2>
          <p>{plural(chosen.offers, "offer")} in this field.</p>
          <Demand rows={chosen.demand} />
        </section>
        {!user && (
          <section className="advice">
            <h2>Draw your own route</h2>
            <p>With an account, the agents compare your skills with these offers and draw your personal route, station by station.</p>
            <a className="button" href="#scanner">Scan my skills<Icon name="go" /></a>
          </section>
        )}
      </div>
      <p className="small">The offers come from one source, and most of them are final-year internships. They do not represent the whole Tunisian job market.</p>
    </main>
  );
}

export default function MapPage(world) {
  const { user, options, network, theme, proposal, routes, shown, setShown } = world;
  const saved = routes.find((route) => route.id === shown) ?? (proposal ? null : routes[0]);
  const showProposal = proposal && !saved;

  useEffect(() => { if (saved && shown !== saved.id) setShown(saved.id); }, [saved, shown, setShown]);

  if (!mayOpen("scanner", user)) return <PublicMap network={network} user={user} />;
  if (!saved && !showProposal) {
    return (
      <main className="page waiting" tabIndex={-1}>
        <Kimo pose="curious" size={15}>
          <h1>The map is still empty</h1>
          <p>Scan your skills first. The agents will draw your route from real offers, station by station.</p>
          <a className="button" href="#scanner">Open the Skill Scanner</a>
        </Kimo>
      </main>
    );
  }

  const route = saved
    ? { role: saved.role, field: saved.category, hours: saved.hours_per_week, roadmap: saved.roadmap, learned: saved.learned, known: saved.declared.slice(0, 3) }
    : { role: proposal.analysis.role, field: proposal.analysis.scope.category, hours: proposal.analysis.hours_per_week,
      roadmap: proposal.plan.roadmap, learned: [], known: proposal.analysis.matched.slice(0, 3) };

  return (
    <main className="page map-page" tabIndex={-1}>
      {routes.length + (proposal ? 1 : 0) > 1 && (
        <label className="chooser">Route shown
          <select value={saved ? saved.id : "proposal"} onChange={(e) => setShown(e.target.value === "proposal" ? "proposal" : Number(e.target.value))}>
            {proposal && <option value="proposal">New proposal: {proposal.analysis.role}</option>}
            {routes.map((item) => <option key={item.id} value={item.id}>{item.role}, saved on {new Date(item.approved_at).toLocaleDateString("en-GB")}</option>)}
          </select>
        </label>
      )}
      <Expedition key={saved ? saved.id : proposal.analysis.id} route={route} saved={saved} theme={theme} user={user} options={options} network={network} world={world} />
    </main>
  );
}
