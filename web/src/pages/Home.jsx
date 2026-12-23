import { openPage } from "../access.js";
import { plural, progressOf, withArticle } from "../journey.js";
import { colourOf, FIELD_ORDER, islandOf, planetOf } from "../world.js";
import City from "../components/City.jsx";
import Icon from "../components/Icon.jsx";
import MarketOverview from "../components/MarketOverview.jsx";

const day = (date) => new Date(date).toLocaleDateString("en-GB", { day: "numeric", month: "long" });

export default function Home({ courses, theme, user, options, network, profile, setProfile, proposal, routes, setShown }) {
  const teacher = user?.role === "faculty";
  const route = routes[0];
  const role = route?.role ?? proposal?.analysis.role ?? (profile.role || "Data Analyst");
  const field = network?.roles.find((item) => item.name === role)?.field;
  const roadmap = route?.roadmap ?? proposal?.plan.roadmap;
  const learned = route?.learned ?? [];
  const progress = roadmap && progressOf(roadmap, learned, route?.hours_per_week ?? proposal.analysis.hours_per_week);
  const next = progress?.current;

  function carryOn() {
    if (!roadmap) return openPage("scanner");
    setShown(route ? route.id : "proposal");
    openPage("map");
  }
  function choose(name) {
    setProfile((current) => ({ ...current, role: name }));
    openPage("scanner");
  }

  const activity = [
    proposal && !route && { text: `You scanned your skills for ${proposal.analysis.role}. The plan is waiting for your approval.` },
    ...routes.map((item) => {
      const state = progressOf(item.roadmap, item.learned, item.hours_per_week);
      return { text: `Route to ${item.role}: ${state.learned} of ${state.total} skills learned`, when: `Saved on ${day(item.approved_at)}` };
    }),
  ].filter(Boolean);

  const known = [...new Set([...profile.skills, ...routes.flatMap((item) => item.learned)])];
  const demand = network?.roles.find((item) => item.name === role)?.demand ?? [];
  const share = (skills, rows) => rows.filter((row) => skills.includes(row.skill)).length;
  let match;
  if (teacher) {
    const covered = courses && share(courses.taught, courses.demand);
    match = !courses ? { title: "Curriculum match", text: "Reading your courses…" }
      : courses.taught.length ? { title: "Curriculum match", share: covered / courses.demand.length, text: `You teach ${covered} of the ${courses.demand.length} most requested skills.` }
        : { title: "Curriculum match", text: "Tick the skills you teach to see it.", href: "#faculty", action: "Open My Courses" };
  } else {
    match = known.length && demand.length ? { title: "Skill match", share: share(known, demand) / demand.length, text: `You have ${share(known, demand)} of the ${demand.length} main skills of ${withArticle(role)}.` }
      : { title: "Skill match", text: "Tell us what you know to see it.", href: "#scanner", action: "Scan my skills" };
  }

  // What Mappy says: he introduces the platform to a visitor, and welcomes a user who comes back
  const offers = network && `I've analyzed ${network.total_offers} job offers for you!`;
  const messages = (!user ? ["Hey! I'm Mappy, your career tour guide.", offers, "Choose a building: each one is a profession."]
    : teacher ? [`Good to see you, ${user.username}!`, offers, "Let's discover which skills your students need."]
      : user.role === "admin" ? [`Good to see you, ${user.username}!`, offers]
        : [`Good to see you, ${user.username}!`,
          route ? (next ? `Your next station is ${next.skill}. Shall we go?` : `You made it to ${route.role}!`) : "Let's discover your starting point!", offers]).filter(Boolean);
  const action = teacher ? { label: "Analyze my courses", href: "#faculty" }
    : roadmap ? { label: "Continue my journey", run: carryOn } : { label: "Scan my skills", href: "#scanner" };

  return (
    <main tabIndex={-1} className="home">
      <section className="hero">
        <div className="hero-text">
          <p className="hello"><Icon name="star" />{user ? `Welcome back, ${user.username}` : "Welcome to SkillMap TN"}</p>
          <h1><span>Bridge the gap </span><span>between <em>education</em> </span><span>and <em>industry.</em></span></h1>
          <p className="promise">{teacher ? "Compare your courses with the skills employers want in Tunisia."
            : next && route ? `${next.skill} is your next step to ${role}. ${plural(progress.weeksLeft, "week")} of study left.`
              : "Compare what you know with the skills employers want in Tunisia."}</p>
          <div className="buttons">
            {action.href ? <a className="button" href={action.href}>{action.label}<Icon name="go" /></a>
              : <button type="button" className="button" onClick={action.run}>{action.label}<Icon name="go" /></button>}
            <a className="button second" href="#radar"><Icon name="radar" />Career Radar</a>
          </div>
        </div>
        <City theme={theme} roles={network?.roles ?? []} messages={messages.length ? messages : ["Welcome to the Skillverse."]}
          school={teacher ? { title: "My Courses", text: "Compare them with the offers", href: "#faculty" }
            : { title: "Skill Scanner", text: "Compare your skills with the offers", href: "#scanner" }} />
      </section>

      <div className="page">
        <MarketOverview match={match} />
      </div>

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
            {(() => {
              const content = (
                <><img src={islandOf("Machine Learning", options.skill_types).image} alt="" />
                  <h3>Career Diagnosis</h3><p>Compares what a student knows with what the offers ask for.</p></>
              );
              return <li>{teacher ? <div>{content}</div> : <a href="#scanner">{content}<span>Open the Skill Scanner</span></a>}</li>;
            })()}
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
