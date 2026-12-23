import { createContext, useContext, useMemo, useState } from "react";

const QUIET = "skillmap-mappy-quiet";
const read = () => { try { return localStorage.getItem(QUIET) === "yes"; } catch { return false; } };
const Mappy = createContext(null);

/** guide: visitors. coach: students. staff: faculty and administrators, who keep their own pages. */
const modeOf = (user) => (!user ? "guide" : user.role === "student" && !user.must_change ? "coach" : "staff");

/**
 * What Mappy is on this page. The mode comes from the user confirmed by the server, so a login or a
 * logout changes it at once. Only "quiet" is kept on the computer: it says nothing about a person.
 */
export function MappyProvider({ user, children }) {
  const [quiet, setQuiet] = useState(read);
  const value = useMemo(() => ({
    mode: modeOf(user),
    name: user?.username ?? null,
    quiet,
    setQuiet(next) {
      try { localStorage.setItem(QUIET, next ? "yes" : "no"); } catch { /* only for this visit */ }
      setQuiet(next);
    },
  }), [user, quiet]);
  return <Mappy.Provider value={value}>{children}</Mappy.Provider>;
}
export const useMappy = () => useContext(Mappy);
