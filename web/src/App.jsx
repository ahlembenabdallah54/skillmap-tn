import { useEffect, useState } from "react";
import { getOptions } from "./api.js";
import Planner from "./Planner.jsx";
import Market from "./Market.jsx";

const pageFromAddress = () => (window.location.hash === "#market" ? "market" : "route");

export default function App() {
  const [page, setPage] = useState(pageFromAddress);
  const [options, setOptions] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    getOptions().then(setOptions).catch((e) => setError(e.message));
    const follow = () => {
      setPage(pageFromAddress());
      window.scrollTo(0, 0);
    };
    window.addEventListener("hashchange", follow);
    return () => window.removeEventListener("hashchange", follow);
  }, []);

  return (
    <>
      <header className="bar">
        <a className="brand" href="#route">
          <svg viewBox="0 0 32 32" aria-hidden="true">
            <path d="M8 26V13a4 4 0 0 1 4-4h9" />
            <circle cx="23" cy="9" r="5" />
          </svg>
          SKILLMAP TN
        </a>
        <nav aria-label="Pages">
          <a href="#route" aria-current={page === "route" ? "page" : undefined}>My route</a>
          <a href="#market" aria-current={page === "market" ? "page" : undefined}>Job market</a>
        </nav>
      </header>
      {error && <p className="notice error page" role="alert">{error}</p>}
      {options && (
        <>
          {/* The route stays in memory while the student looks at the market */}
          <div hidden={page !== "route"}><Planner options={options} /></div>
          {page === "market" && <Market categories={options.categories} />}
        </>
      )}
    </>
  );
}
