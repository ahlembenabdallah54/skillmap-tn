import { useEffect, useState } from "react";
import { isPrivate } from "../access.js";
import Dropdown from "./Dropdown.jsx";
import Icon from "./Icon.jsx";

const SEEN = "skillmap-seen";
const read = () => { try { return localStorage.getItem(SEEN); } catch { return null; } };

const pagesOf = (role) => [
  ["home", "Overview", "home"],
  ["radar", "Career Radar", "radar"],
  ...(role === "faculty" ? [["faculty", "My Courses", "faculty"]] : [
    ["scanner", "Skill Scanner", "scan"],
    ["map", "Skillverse Map", "map"],
    role === "admin" ? ["admin", "Administration", "admin"] : ["journey", "My Journey", "journal"],
  ]),
];

/** notices: [{ text, href }], written from the data of this user. */
export default function Header({ page, user, ready, theme, onTheme, onLeave, notices }) {
  const [open, setOpen] = useState(false);          // menu of the small screens
  const [seen, setSeen] = useState(read);
  const news = `${user?.username}: ${notices.map((item) => item.text).join(" | ")}`;
  const unread = notices.length > 0 && seen !== news;

  useEffect(() => setOpen(false), [page]);

  function markSeen() {
    try { localStorage.setItem(SEEN, news); } catch { /* only for this visit */ }
    setSeen(news);
  }

  return (
    <header className={`bar${open ? " open" : ""}`}>
      <a className="brand" href="#home">
        <svg viewBox="0 0 34 32" aria-hidden="true"><path d="M5 24h6l9-14h3" /><circle cx="27" cy="10" r="5" /></svg>
        SKILLMAP TN
      </a>
      <nav aria-label="Main" id="main-menu">
        {pagesOf(user?.role).map(([name, label, icon]) => (
          <a key={name} href={`#${name}`} aria-current={page === name ? "page" : undefined} onClick={() => setOpen(false)}>
            <Icon name={icon} /><span>{label}</span>{ready && !user && isPrivate(name) && <><span className="padlock"><Icon name="lock" /></span><span className="hidden-text">, account needed</span></>}
          </a>
        ))}
        {ready && !user && page !== "login" && <a className="only-small" href="#login" onClick={() => setOpen(false)}><Icon name="user" /><span>Log in</span></a>}
      </nav>
      <div className="tools">
        <button type="button" className="round" onClick={onTheme} title={theme === "dark" ? "Light theme" : "Dark theme"}
          aria-label={theme === "dark" ? "Use the light theme" : "Use the dark theme"}>
          <Icon name={theme === "dark" ? "sun" : "moon"} />
        </button>
        {ready && (user ? (
          <>
            <Dropdown className="bell" label={unread ? "Notifications, new" : "Notifications"} onOpen={markSeen}
              button={<><Icon name="bell" />{unread && <span className="dot" />}</>}>
              <strong>Notifications</strong>
              {notices.length ? <ul>{notices.map((item) => <li key={item.text}><a href={item.href}>{item.text}</a></li>)}</ul> : <p>Nothing new for now.</p>}
            </Dropdown>
            <Dropdown className="who" label={`Account of ${user.username}`}
              button={<><span className="avatar">{user.username[0].toUpperCase()}</span><span className="name">{user.username}</span><Icon name="down" /></>}>
              <a href="#account"><Icon name="user" />My profile</a>
              {user.role === "student" && <a href="#journey"><Icon name="journal" />My journey</a>}
              <hr />
              <button type="button" onClick={onLeave}><Icon name="leave" />Log out</button>
            </Dropdown>
          </>
        ) : (
          <>
            {page !== "login" && <a className={`button small${page === "register" ? "" : " second log-in"}`} href="#login">Log in</a>}
            {page !== "register" && <a className="button small" href="#register">Get started</a>}
          </>
        ))}
        <button type="button" className="round burger" aria-expanded={open} aria-controls="main-menu" aria-label="Menu" onClick={() => setOpen(!open)}>
          <Icon name={open ? "close" : "menu"} />
        </button>
      </div>
    </header>
  );
}
