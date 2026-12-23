import { useCallback, useEffect, useState } from "react";
import * as api from "./api.js";
import { useTheme } from "./theme.js";
import { achievementsOf } from "./journey.js";
import Header from "./components/Header.jsx";
import Kimo from "./components/Kimo.jsx";
import Account from "./pages/Account.jsx";
import Admin from "./pages/Admin.jsx";
import Faculty from "./pages/Faculty.jsx";
import Home from "./pages/Home.jsx";
import Journey from "./pages/Journey.jsx";
import MapPage from "./pages/MapPage.jsx";
import Radar from "./pages/Radar.jsx";
import Scanner from "./pages/Scanner.jsx";

const PAGES = ["home", "radar", "scanner", "map", "journey", "account", "faculty", "admin"];
const OLD_ADDRESSES = { route: "scanner", market: "radar", space: "journey" };
/** "#radar/Data Scientist" opens the radar on this profession. */
const readAddress = () => {
  const [name, ...rest] = window.location.hash.slice(1).split("/");
  let detail = "";
  try { detail = decodeURIComponent(rest.join("/")); } catch { /* damaged address */ }
  return { name: PAGES.includes(name) ? name : OLD_ADDRESSES[name] ?? "home", detail };
};

/** Page this visitor may open. The server checks the rights again for each request. */
function allowed(page, user) {
  if (user?.must_change) return "account";
  if (page === "journey") return user?.role === "student" ? page : "account";
  if (page === "faculty" || page === "admin") return user?.role === page ? page : "account";
  return page;
}

/** Notifications: only facts of this account, nothing is sent by the server. */
function noticesOf(user, proposal, routes, courses) {
  if (user?.must_change) return [{ text: "Choose your own password.", href: "#account" }];
  if (user?.role === "student") {
    const next = routes[0]?.roadmap.find((step) => !routes[0].learned.includes(step.skill));
    return [
      proposal && { text: `Your route to ${proposal.analysis.role} is waiting for your approval.`, href: "#map" },
      next && { text: `Next station on your route to ${routes[0].role}: ${next.skill}.`, href: "#map" },
      !proposal && !routes.length && { text: "Scan your skills to get your first route.", href: "#scanner" },
    ].filter(Boolean);
  }
  if (user?.role === "faculty" && courses) {
    const missing = courses.demand.filter((row) => !courses.taught.includes(row.skill));
    if (!courses.taught.length) return [{ text: "Tick the skills that your courses teach to see your curriculum match.", href: "#faculty" }];
    if (missing.length) return [{ text: `${missing.length} of the ${courses.demand.length} most requested skills are not in your courses. First one: ${missing[0].skill}.`, href: "#faculty" }];
  }
  return [];
}

export default function App() {
  const [theme, toggleTheme] = useTheme();
  const [asked, setAsked] = useState(readAddress);
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(false);
  const [options, setOptions] = useState(null);
  const [network, setNetwork] = useState(null);
  const [error, setError] = useState("");

  const [profile, setProfile] = useState({ role: "Data Analyst", skills: [], hours: 8 });
  const [analysis, setAnalysis] = useState(null);       // last answer of the agents
  const [plan, setPlan] = useState(null);               // { roadmap, report, approved } for this analysis
  const [routes, setRoutes] = useState([]);             // routes saved in the account
  const [shown, setShown] = useState(null);             // on the map: "proposal" or the id of a saved route
  const [cheer, setCheer] = useState(null);
  const [courses, setCourses] = useState(null);         // faculty: { taught, demand }

  useEffect(() => {
    const report = (e) => setError(e.message);
    api.getMe().then(setUser).catch(report).finally(() => setReady(true));
    api.getOptions().then(setOptions).catch(report);
    api.getNetwork().then(setNetwork).catch(report);
    const follow = () => {
      setAsked(readAddress());
      window.scrollTo(0, 0);
    };
    window.addEventListener("hashchange", follow);
    return () => window.removeEventListener("hashchange", follow);
  }, []);

  // A returning student finds their routes, their role and their skills
  const student = user?.role === "student" && !user.must_change ? user.username : null;
  useEffect(() => {
    if (!student) return;
    api.getRoutes().then((saved) => {
      setRoutes(saved);
      setProfile((current) => ({
        ...current,
        role: current.skills.length || !saved.length ? current.role : saved[0].role,
        skills: current.skills.length ? current.skills : user.skills,
      }));
    }).catch((e) => setError(e.message));
  }, [student]);

  useEffect(() => {
    if (!cheer) return;
    const timer = setTimeout(() => setCheer(null), 8000);
    return () => clearTimeout(timer);
  }, [cheer]);

  const scan = useCallback(async (asking) => {
    const result = await api.analyze({ role: asking.role, skills: asking.skills, hours_per_week: asking.hours });
    setAnalysis(result);
    setPlan({ roadmap: result.roadmap, report: result.report, approved: false });
    setShown("proposal");
  }, []);

  async function save(kept) {
    const { id } = await api.saveRoute(analysis.id, kept);
    setRoutes(await api.getRoutes());
    setShown(id);
    setPlan(null);
    setAnalysis(null);
  }

  /** Keep some skills of the proposal. Approving it also saves it for a signed-in student. */
  async function changePlan(kept, approved = false) {
    setPlan(await api.updatePlan(analysis.id, kept, approved));
    if (approved && student) await save(kept);
  }

  async function toggleLearned(route, skill) {
    const adding = !route.learned.includes(skill);
    const before = achievementsOf(routes, options.skill_types);
    const changed = await api.setLearned(route.id, adding ? [...route.learned, skill] : route.learned.filter((s) => s !== skill));
    const updated = routes.map((item) => (item.id === changed.id ? changed : item));
    setRoutes(updated);
    api.getMe().then(setUser).catch(() => {});
    const next = changed.roadmap.find((step) => !changed.learned.includes(step.skill));
    const earned = achievementsOf(updated, options.skill_types).filter((item, i) => item.earned && !before[i].earned);
    setCheer(adding ? { skill, next: next?.skill, role: changed.role, earned: earned.map((item) => item.name) } : null);
  }

  async function removeRoute(id) {
    await api.deleteRoute(id);
    setRoutes(routes.filter((route) => route.id !== id));
    if (shown === id) setShown(null);
    api.getMe().then(setUser).catch(() => {});
  }

  async function leave() {
    await api.logOut().catch(() => {});
    // Start again from an empty page, so that nothing of this student stays on the screen
    window.location.hash = "";
    window.location.reload();
  }

  // Faculty: the courses are read again when the overview opens, they may have changed
  const page = allowed(asked.name, user);
  const teacher = user?.role === "faculty" && !user.must_change ? user.username : null;
  useEffect(() => {
    if (!teacher || page !== "home") return;
    Promise.all([api.getFaculty(), api.getMarket("")])
      .then(([{ taught }, { demand }]) => setCourses({ taught, demand })).catch((e) => setError(e.message));
  }, [teacher, page]);

  const proposal = analysis && plan ? { analysis, plan } : null;
  const world = { courses, theme, user, options, network, profile, setProfile, proposal, routes, shown, setShown,
    scan, changePlan, save, toggleLearned, removeRoute };

  return (
    <>
      <a className="skip" href="#content" onClick={(e) => { e.preventDefault(); document.querySelector("main")?.focus(); }}>Skip to the content</a>
      <Header page={page} user={user} ready={ready} theme={theme} onTheme={toggleTheme} onLeave={leave} notices={noticesOf(user, proposal, routes, courses)} />
      {error && (
        <div className="page">
          <Kimo pose="concerned" size={9}><p role="alert">{error}</p></Kimo>
        </div>
      )}
      {options && ready ? (
        <>
          {page === "home" && <Home {...world} />}
          {page === "radar" && <Radar key={asked.detail} focus={asked.detail} {...world} />}
          {/* The form keeps what the student typed when they look at another page */}
          <div hidden={page !== "scanner"}><Scanner {...world} /></div>
          {page === "map" && <MapPage {...world} />}
          {page === "journey" && <Journey {...world} />}
          {page === "account" && <Account user={user} onChange={setUser} />}
          {page === "faculty" && <Faculty network={network} options={options} />}
          {page === "admin" && <Admin user={user} network={network} />}
        </>
      ) : !error && <main className="page waiting"><Kimo pose="loading" size={12}><p role="status">Opening the Skillverse…</p></Kimo></main>}
      <footer className="page">
        <strong>SKILLMAP TN. Beyond Your Skills.</strong>
        <p>A student project, Master 2 Data Science. It shows trends in the offers we collected, not the whole Tunisian
          market, and it does not promise a job.</p>
      </footer>
      {cheer && (
        <div className="cheer" role="status">
          <Kimo pose="celebrating" size={8} />
          <div>
            <strong>{cheer.next ? `${cheer.skill} is yours.` : `You reached ${cheer.role}.`}</strong>
            <p>{cheer.next ? `Next station: ${cheer.next}.` : "Every skill of this route is learned."}</p>
            {cheer.earned.length > 0 && <p>New achievement: {cheer.earned.join(" and ")}.</p>}
          </div>
          <button type="button" className="round" aria-label="Close" onClick={() => setCheer(null)}>×</button>
        </div>
      )}
    </>
  );
}
