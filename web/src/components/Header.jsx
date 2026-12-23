import Icon from "./Icon.jsx";

export default function Header({ page, user, ready, theme, onTheme, onLeave }) {
  const pages = [
    ["home", "Home Base", "home"],
    ["radar", "Career Radar", "radar"],
    ...(user?.role === "faculty" ? [["faculty", "Faculty", "faculty"]] : [
      ["scanner", "Skill Scanner", "scan"],
      ["map", "Skillverse Map", "map"],
      user?.role === "admin" ? ["admin", "Administration", "admin"] : ["journey", "My Journey", "journal"],
    ]),
  ];
  return (
    <header className="bar">
      <a className="brand" href="#home">
        <svg viewBox="0 0 34 32" aria-hidden="true"><path d="M5 24h6l9-14h3" /><circle cx="27" cy="10" r="5" /></svg>
        SKILLMAP TN
      </a>
      <nav aria-label="Main">
        {pages.map(([name, label, icon]) => (
          <a key={name} href={`#${name}`} aria-current={page === name ? "page" : undefined}>
            <Icon name={icon} /><span>{label}</span>
          </a>
        ))}
      </nav>
      <div className="tools">
        <button type="button" className="round" onClick={onTheme}
          aria-label={theme === "dark" ? "Use the light theme" : "Use the dark theme"}>
          <Icon name={theme === "dark" ? "sun" : "moon"} />
        </button>
        {ready && (user ? (
          <>
            <a className="who" href="#account" aria-current={page === "account" ? "page" : undefined}><Icon name="user" /><span>{user.username}</span></a>
            <button type="button" className="quiet" onClick={onLeave}>Log out</button>
          </>
        ) : <a className="button small" href="#account">Log in</a>)}
      </div>
    </header>
  );
}
