import { plural, progressOf, withArticle } from "../journey.js";
import { cityOf, colourOf, FIELD_ORDER, islandOf, planetOf } from "../world.js";
import Icon from "../components/Icon.jsx";
import Kimo from "../components/Kimo.jsx";

const go = (page) => { window.location.hash = page; };
const day = (date) => new Date(date).toLocaleDateString("en-GB", { day: "numeric", month: "long" });

export default function Home({ theme, user, options, network, profile, setProfile, proposal, routes, setShown }) {
  const teacher = user?.role === "faculty";
  const route = routes[0];
  const role = route?.role ?? proposal?.analysis.role ?? profile.role;
  const field = network?.roles.find((item) => item.name === role)?.field;
  const roadmap = route?.roadmap ?? proposal?.plan.roadmap;
  const learned = route?.learned ?? [];
  const progress = roadmap && progressOf(roadmap, learned, route?.hours_per_week ?? proposal.analysis.hours_per_week);
  const next = progress?.current;

  function carryOn() {
    if (!roadmap) return go("scanner");
    setShown(route ? route.id : "proposal");
    go("map");
  }
  function choose(name) {
    setProfile((current) => ({ ...current, role: name }));
    go("scanner");
  }

  const activity = [
    proposal && !route && { text: `You scanned your skills for ${proposal.analysis.role}. The plan is waiting for your approval.` },
    ...routes.map((item) => {
      const state = progressOf(item.roadmap, item.learned, item.hours_per_week);
      return { text: `Route to ${item.role}: ${state.learned} of ${state.total} skills learned`, when: `Saved on ${day(item.approved_at)}` };
    }),
  ].filter(Boolean);

  return (
    <main tabIndex={-1}>
      <section className="hero sky">
        <div className="hero-text">
          <h1>Hey, {user?.username ?? "Explorer"}! {teacher ? "See what companies ask of your students." : next && route
            ? `${next.skill} is your next discovery.`
            : progress && !next ? `You made it to ${role}.` : `Ready to discover what it takes to become ${withArticle(role)}?`}</h1>
          <p>{teacher ? "Compare the skills in the internship offers with your courses." : route ? `${plural(progress.weeksLeft, "week")} of study left on your route to ${role}.`
            : "Discover your potential. Explore your career. Build your future."}</p>
          <div className="buttons">
            {teacher ? <a className="button" href="#faculty">Compare with my courses</a>
              : <button type="button" className="button" onClick={carryOn}>{roadmap ? "Continue My Journey" : "Start My Journey"}</button>}
            <a className="button second" href="#radar">{teacher ? "Open the Career Radar" : "Explore Career Paths"}</a>
          </div>
        </div>
        <img className="hero-city" src={cityOf(theme)} alt="" width="1700" height="1056" />
        <Kimo pose="welcome" size={15} bubble="top">
          {roadmap ? (next ? <>Next station: <strong>{next.skill}</strong></> : "Every station is open. Well done!")
            : network ? <>I read <strong>{network.total_offers} job offers</strong> for you.</> : "Welcome to the Skillverse."}
        </Kimo>
      </section>

      <div className="page">
        {!teacher && <section className={progress ? "mission" : "mission empty"} style={{ "--line": colourOf(field) }}>
          <img src={planetOf(field)} alt="" />
          <div className="destination">
            <h2>{role}</h2>
            <p>{roadmap ? "Your destination" : "Suggested destination"}{field && `, on the ${field} planet`}</p>
          </div>
          {progress ? (
            <>
              <div className="figure"><strong>{progress.learned}</strong><span>{progress.learned === 1 ? "skill" : "skills"} learned</span></div>
              <div className="figure"><strong>{progress.total - progress.learned}</strong><span>still to learn</span></div>
              <div className="progress" role="progressbar" aria-label={`Progress to ${role}`} aria-valuemin="0" aria-valuemax="100"
                aria-valuenow={Math.round(progress.ratio * 100)}>
                {roadmap.map((step) => <span key={step.skill} title={step.skill} style={{ flexGrow: step.hours }}
                  className={learned.includes(step.skill) ? "done" : step === next ? "now" : ""} />)}
              </div>
            </>
          ) : (
            <p className="invite">No route yet. Tell the Skill Scanner what you already know, and the agents will draw one from real offers.
              {" "}<a href="#scanner">Open the Skill Scanner</a></p>
          )}
        </section>}

        <section>
          <h2>{teacher ? "Three agents work for your students" : "Three agents work for you"}</h2>
          <ul className="agents">
            <li><a href="#radar"><img src={islandOf("Power BI", options.skill_types).image} alt="" />
              <h3>Job Intelligence</h3><p>Reads the offers, sorts them by field and counts the skills they ask for.</p><span>Open the Career Radar</span></a></li>
            <li><a href="#scanner"><img src={islandOf("Machine Learning", options.skill_types).image} alt="" />
              <h3>Career Diagnosis</h3><p>Compares what you know with what the offers ask for.</p><span>Open the Skill Scanner</span></a></li>
            <li><a href="#map"><img src={islandOf("Agile/Scrum", options.skill_types).image} alt="" />
              <h3>Career Planning</h3><p>Puts the missing skills in order, with a project and a duration for each.</p><span>Open the Skillverse Map</span></a></li>
          </ul>
        </section>

        {!teacher && <section>
          <h2>Recent activity</h2>
          {activity.length ? (
            <ul className="activity">{activity.map((item) => <li key={item.text}><Icon name="map" /><span>{item.text}</span>{item.when && <time>{item.when}</time>}</li>)}</ul>
          ) : <p className="lead">Your scans and your saved routes will appear here.</p>}
        </section>}
      </div>

      {network && !teacher && (
        <section className="galaxy">
          <div className="page">
            <h2>Choose a destination in the galaxy</h2>
            <p>Each planet is a job field. Pick one of the {network.roles.length} roles to scan your skills for it.</p>
            <ul>
              {FIELD_ORDER.map((name) => (
                <li key={name}>
                  <img src={planetOf(name)} alt="" loading="lazy" />
                  <h3>{name}</h3>
                  {network.roles.filter((item) => item.field === name).map((item) => (
                    <button type="button" key={item.name} aria-pressed={item.name === role} onClick={() => choose(item.name)}>
                      {item.name}<small>{item.offers} {item.specific ? "offers" : "offers in the field"}</small>
                    </button>
                  ))}
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}
    </main>
  );
}
