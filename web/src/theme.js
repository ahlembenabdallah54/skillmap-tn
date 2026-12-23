import { useEffect, useState } from "react";

/** ["light" | "dark", toggle]. The first value is set in index.html, before the first paint. */
export function useTheme() {
  const [theme, setTheme] = useState(() => document.documentElement.dataset.theme);

  useEffect(() => { document.documentElement.dataset.theme = theme; }, [theme]);

  function toggle() {
    const next = theme === "dark" ? "light" : "dark";
    try { localStorage.setItem("skillmap-theme", next); } catch { /* the choice lasts for this visit only */ }
    setTheme(next);
  }
  return [theme, toggle];
}
