import { useEffect, useState } from "react";
import { getMarket } from "./api.js";
import Demand from "./Demand.jsx";

export default function Market({ categories }) {
  const [category, setCategory] = useState("");
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let current = true;                    // ignore the answer to an older choice
    setError("");
    getMarket(category)
      .then((answer) => current && setData(answer))
      .catch((e) => current && setError(e.message));
    return () => { current = false; };
  }, [category]);

  if (error) return <main className="page"><p className="notice error" role="alert">{error}</p></main>;
  if (!data) return <main className="page"><p className="lead" role="status">Reading the job offers…</p></main>;

  const count = (name) => data.categories.find((item) => item.name === name)?.offers ?? 0;
  const inIt = categories.reduce((sum, name) => sum + count(name), 0);

  return (
    <main className="page market">
      <h1>What {data.total_offers} job offers ask for</h1>
      <p className="lead">{inIt} offers are IT jobs. The other {data.total_offers - inIt} are in fields such as marketing or finance.</p>
      <div className="columns">
        <fieldset className="lines">
          <legend>Choose a field</legend>
          {["", ...categories].map((name) => (
            <label key={name}>
              <input type="radio" name="category" checked={category === name} onChange={() => setCategory(name)} />
              <span>{name || "All IT jobs"}</span>
              <strong>{name ? count(name) : inIt}</strong>
            </label>
          ))}
        </fieldset>
        <section aria-live="polite">
          <h2>Most requested skills</h2>
          {data.demand.length ? <Demand rows={data.demand} /> : <p>There are not enough offers in this field.</p>}
          <p className="small">{data.source} Only totals are shown, never personal data.</p>
        </section>
      </div>
    </main>
  );
}
