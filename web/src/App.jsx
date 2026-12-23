import { useCallback, useEffect, useRef, useState } from "react";
import { destinationOf, homeOf, isPrivate, mayOpen, openPage, pageOf, PAGES, setGuard } from "./access.js";
import * as api from "./api.js";
import { useTheme } from "./theme.js";
import { achievementsOf } from "./journey.js";
import Header from "./components/Header.jsx";
import Icon from "./components/Icon.jsx";
import Mappy from "./mappy/MappyCharacter.jsx";
import { MappyProvider } from "./mappy/MappyContext.jsx";
import MappyLive from "./mappy/MappyLive.jsx";
import LogoutDialog from "./components/LogoutDialog.jsx";
import { LockedPage, UnlockDialog } from "./components/Unlock.jsx";
import Account from "./pages/Account.jsx";
import Admin from "./pages/Admin.jsx";
import Enter from "./pages/Enter.jsx";
import Faculty from "./pages/Faculty.jsx";
import Home from "./pages/Home.jsx";
import Journey from "./pages/Journey.jsx";
import MapPage from "./pages/MapPage.jsx";
import Radar from "./pages/Radar.jsx";
import Scanner from "./pages/Scanner.jsx";

/** Shared by the chat, the form and the other pages. learn: skills to learn. beginner: said "no skill yet". */
const EMPTY_PROFILE = { role: "", skills: [], learn: [], hours: null, beginner: false };
const OLD_ADDRESSES = { route: "scanner", market: "radar", space: "journey" };
/** "#radar/Data Scientist" opens the radar on this profession. */
const readAddress = () => {
  const [name, ...rest] = window.location.hash.slice(1).split("/");
  let detail = "";
  try { detail = decodeURIComponent(rest.join("/")); } catch { /* damaged address */ }
  return { name: PAGES.includes(name) ? name : OLD_ADDRESSES[name] ?? "home", detail };
};

/** Page shown for an address. "locked": a visitor needs an account. "forbidden": the account has another role. */
function resolve(page, user) {
  if (user?.must_change) return "account";
  if (page === "login" || page === "register") return user ? homeOf(user.role) : page;
  if (!user && page === "account") return "login";
  if (mayOpen(page, user)) return page;
  return user ? "forbidden" : "locked";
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

  const [profile, setProfile] = useState(EMPTY_PROFILE);
  const [analysis, setAnalysis] = useState(null);       // last answer of the agents
  const [plan, setPlan] = useState(null);               // { roadmap, report, approved } for this analysis
  const [routes, setRoutes] = useState([]);             // routes saved in the account
  const [shown, setShown] = useState(null);             // on the map: "proposal" or the id of a saved route
  const [cheer, setCheer] = useState(null);
  const [prompt, setPrompt] = useState(null);           // private page chosen by a visitor
  const [leaving, setLeaving] = useState(false);        // the logout waits for a confirmation
  const [ended, setEnded] = useState(false);            // the session expired, the login page says it
  const [toast, setToast] = useState("");
  const visit = useRef(0);                              // changes at each login and logout: late answers are ignored
  const current = useRef({});
  const wanted = useRef("");                            // kept while a temporary password is replaced
  const [courses, setCourses] = useState(null);         // faculty: { taught, demand }

  useEffect(() => {
    const report = (e) => setError(e.message);
    api.getMe().then(setUser).catch(report).finally(() => setReady(true));
    api.getOptions().then(setOptions).catch(report);
    api.getNetwork().then(setNetwork).catch(report);
    const follow = () => {
      const address = readAddress();
      setAsked(address);
      setPrompt(null);
      if (address.name !== "login") setEnded(false);
      window.scrollTo(0, 0);
    };
    // A visitor who chooses a private page gets a prompt, and stays where they are
    setGuard((page) => {
      const locked = current.current.ready && !current.current.user && isPrivate(page) && page !== "account";
      if (locked) setPrompt(page);
      return locked;
    });
    const choose = (event) => {
      const link = event.target.closest?.('a[href^="#"]');
      if (!link || event.defaultPrevented || event.button || event.ctrlKey || event.metaKey || link.classList.contains("skip")) return;
      event.preventDefault();
      openPage(link.getAttribute("href"));
    };
    const expire = () => { if (current.current.user) current.current.sessionEnded(); };
    // Coming back to this tab: the session may have been closed in another one
    const verify = () => { if (!document.hidden && current.current.user) api.getMe().then((found) => { if (!found) expire(); }).catch(() => {}); };
    // A page restored by the Back button of the browser is read again
    const restored = (event) => { if (event.persisted) window.location.reload(); };
    window.addEventListener("hashchange", follow);
    window.addEventListener("skillmap-session-ended", expire);
    window.addEventListener("pageshow", restored);
    document.addEventListener("visibilitychange", verify);
    document.addEventListener("click", choose);
    return () => {
      window.removeEventListener("hashchange", follow);
      window.removeEventListener("skillmap-session-ended", expire);
      window.removeEventListener("pageshow", restored);
      document.removeEventListener("visibilitychange", verify);
      document.removeEventListener("click", choose);
    };
  }, []);

  // A returning student finds their routes, their role and their skills
  const student = user?.role === "student" && !user.must_change ? user.username : null;
  useEffect(() => {
    if (!student) return;
    const mine = visit.current;
    api.getRoutes().then((saved) => {
      if (mine !== visit.current) return;
      setRoutes(saved);
      setProfile((current) => ({
        ...current,
        role: current.skills.length || !saved.length ? current.role : saved[0].role,
        skills: current.skills.length ? current.skills : user.skills,
        hours: current.hours ?? saved[0]?.hours_per_week ?? null,
      }));
    }).catch((e) => setError(e.message));
  }, [student]);

  useEffect(() => {
    if (!cheer) return;
    const timer = setTimeout(() => setCheer(null), 8000);
    return () => clearTimeout(timer);
  }, [cheer]);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(""), 6000);
    return () => clearTimeout(timer);
  }, [toast]);

  const scan = useCallback(async (asking, onStep) => {
    const mine = visit.current;
    const result = await api.analyze({ role: asking.role, skills: asking.skills, hours_per_week: asking.hours }, onStep);
    if (mine !== visit.current) return null;
    setAnalysis(result);
    setPlan({ roadmap: result.roadmap, report: result.report, approved: false });
    setShown("proposal");
    return result;
  }, []);

  async function save(kept) {
    const mine = visit.current;
    const { id } = await api.saveRoute(analysis.id, kept);
    const saved = await api.getRoutes();
    if (mine !== visit.current) return;
    setRoutes(saved);
    setShown(id);
    setPlan(null);
    setAnalysis(null);
  }

  /** Keep some skills of the proposal. Approving it also saves it for a signed-in student. */
  async function changePlan(kept, approved = false) {
    const mine = visit.current;
    const updated = await api.updatePlan(analysis.id, kept, approved);
    if (mine !== visit.current) return;
    setPlan(updated);
    if (approved && student) await save(kept);
  }

  async function toggleLearned(route, skill) {
    const adding = !route.learned.includes(skill);
    const mine = visit.current;
    const before = achievementsOf(routes, options.skill_types);
    const changed = await api.setLearned(route.id, adding ? [...route.learned, skill] : route.learned.filter((s) => s !== skill));
    if (mine !== visit.current) return;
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

  /** Remove everything that belongs to the account from this page. */
  function forget() {
    visit.current += 1;
    setUser(null);
    setProfile(EMPTY_PROFILE);
    setAnalysis(null);
    setPlan(null);
    setRoutes([]);
    setShown(null);
    setCheer(null);
    setCourses(null);
    setLeaving(false);
    setPrompt(null);
    setError("");
    try { localStorage.removeItem("skillmap-seen"); } catch { /* storage refused */ }
  }

  /** onClosed: the session is closed on the server, Mappy says goodbye before the page changes. */
  async function logOut(onClosed) {
    await api.logOut();
    visit.current += 1;                                 // answers still on their way are ignored from now on
    await onClosed();
    forget();
    window.location.hash = "home";
    setToast("You've been logged out successfully. See you soon!");
  }

  /** After the login: the page the visitor asked for, else the page of their role. */
  function enter(entered) {
    visit.current += 1;
    if (asked.name === "login" || asked.name === "register") wanted.current = asked.detail;
    setUser(entered);
    setEnded(false);
    if (entered.must_change) {
      window.location.hash = "account";
      return;
    }
    // The login page leaves the history: the Back button does not return to it
    window.location.replace(`#${destinationOf(entered, wanted.current)}`);
    wanted.current = "";
  }

  current.current = { ready, user, sessionEnded: () => {
    forget();
    if (isPrivate(asked.name)) {
      setEnded(true);
      window.location.hash = `login/${asked.name}`;
    } else setToast("Your session has ended. Log in again to continue.");
  } };

  const page = resolve(asked.name, user);
  // Faculty: the courses are read again when the overview opens, they may have changed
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
    <MappyProvider user={user}>
      <a className="skip" href="#content" onClick={(e) => { e.preventDefault(); document.querySelector("main")?.focus(); }}>Skip to the content</a>
      <Header page={page} user={user} ready={ready} theme={theme} onTheme={toggleTheme} onLeave={() => setLeaving(true)} notices={noticesOf(user, proposal, routes, courses)} />
      {error && (
        <div className="page">
          <Mappy pose="concerned" size={9}><p role="alert">{error}</p></Mappy>
        </div>
      )}
      {options && ready ? (
        <>
          {page === "home" && <Home {...world} />}
          {page === "radar" && <Radar key={asked.detail} focus={asked.detail} {...world} />}
          {/* The form keeps what the student typed when they look at another page */}
          {mayOpen("scanner", user) && <div hidden={page !== "scanner"}><Scanner key={user.username} {...world} /></div>}
          {page === "map" && <MapPage {...world} />}
          {page === "journey" && <Journey {...world} />}
          {page === "account" && <Account user={user} onChange={(changed) => (user.must_change ? enter(changed) : setUser(changed))} />}
          {(page === "login" || page === "register") && (
            <Enter creating={page === "register"} wanted={PAGES.includes(asked.detail) ? asked.detail : ""} theme={theme} ended={ended} onEnter={enter} />
          )}
          {page === "locked" && <LockedPage page={asked.name} />}
          {page === "forbidden" && (
            <main className="page waiting" tabIndex={-1}>
              <Mappy pose="concerned" size={14}>
                <h1>This page is not for your account</h1>
                <p>You are logged in as {user.username}, and this page is for {{ admin: "administrators", faculty: "faculty members" }[asked.name] ?? "students"}.</p>
                <a className="button" href={`#${homeOf(user.role)}`}>Go to my page</a>
              </Mappy>
            </main>
          )}
          {page === "faculty" && <Faculty network={network} options={options} />}
          {page === "admin" && <Admin user={user} network={network} />}
        </>
      ) : !error && <main className="page waiting"><Mappy pose="loading" size={12}><p role="status">Opening the Skillverse…</p></Mappy></main>}
      {page !== "login" && page !== "register" && <footer className="page">
        <strong>SKILLMAP TN. Beyond Your Skills.</strong>
        <p>A student project, Master 2 Data Science. It shows trends in the offers we collected, not the whole Tunisian
          market, and it does not promise a job.</p>
      </footer>}
      {prompt && <UnlockDialog key={prompt} page={prompt} onClose={() => setPrompt(null)} />}
      {leaving && <LogoutDialog onStay={() => setLeaving(false)} onLeave={logOut} />}
      <div className="toasts" role="status">
        {toast && <p className="toast"><Icon name="check" />{toast}<button type="button" className="round" aria-label="Close" onClick={() => setToast("")}><Icon name="close" /></button></p>}
      </div>
      {cheer && (
        <div className="cheer" role="status">
          <MappyLive mood="celebrate" size={7.5} />
          <div>
            <strong>{cheer.next ? `${cheer.skill} is yours.` : `You reached ${cheer.role}.`}</strong>
            <p>{cheer.next ? `Next station: ${cheer.next}.` : "Every skill of this route is learned."}</p>
            {cheer.earned.length > 0 && <p>New achievement: {cheer.earned.join(" and ")}.</p>}
          </div>
          <button type="button" className="round" aria-label="Close" onClick={() => setCheer(null)}>×</button>
        </div>
      )}
    </MappyProvider>
  );
}
