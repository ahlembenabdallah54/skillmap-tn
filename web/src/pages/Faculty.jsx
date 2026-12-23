import { useEffect, useState } from "react";
import { getFaculty, getMarket, setTaught } from "../api.js";
import { plural } from "../journey.js";
import { colourOf, islandOf } from "../world.js";
import Kimo from "../components/Kimo.jsx";

const SUGGESTIONS = 4;

/** For the teachers: what the internship offers ask for, compared with what the courses teach. */
export default function Faculty({ network, options }) {
  const [data, setData] = useState(null);
  const [market, setMarket] = useState(null);
  const [field, setField] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    Promise.all([getFaculty(), getMarket("")])
      .then(([faculty, all]) => { setData(faculty); setMarket(all); })
      .catch((e) => setError(e.message));
  }, []);

  if (error && !data) return <main className="page" tabIndex={-1}><Kimo pose="concerned" size={11}><p role="alert">{error}</p></Kimo></main>;
  if (!data || !network) return <main className="page waiting" tabIndex={-1}><Kimo pose="loading" size={12}><p role="status">Reading the internship offers…</p></Kimo></main>;

  const { taught, group } = data;
  const source = field ? network.fields.find((item) => item.name === field) : { demand: market.demand, offers: market.selected_offers };
  const rows = source.demand;
  const covered = rows.filter((row) => taught.includes(row.skill)).length;
  const missing = rows.filter((row) => !taught.includes(row.skill)).slice(0, SUGGESTIONS);
  const max = rows[0]?.share;
  const fieldsAsking = (skill) => network.fields.filter((item) => item.demand.some((row) => row.skill === skill)).map((item) => item.name);

  async function toggle(skill) {
    const before = taught;
    const next = taught.includes(skill) ? taught.filter((item) => item !== skill) : [...taught, skill];
    setError("");
    setData((current) => ({ ...current, taught: next }));
    try {
      await setTaught(next);
    } catch (e) {
      setData((current) => ({ ...current, taught: before }));
      setError(e.message);
    }
  }

  return (
    <main className="page plain faculty" tabIndex={-1} style={{ "--line": colourOf(field) }}>
      <h1>Skills for internships</h1>
      <p className="lead">What companies ask for in {market.selected_offers} IT offers, most of them final-year internships.
        Compare it with your courses to see what to add.</p>

      <div className="filters">
        <label>Field
          <select value={field} onChange={(e) => setField(e.target.value)}>
            <option value="">All IT fields</option>
            {network.fields.map((item) => <option key={item.name}>{item.name}</option>)}
          </select>
        </label>
      </div>

      <div className="syllabus">
        <section>
          <h2>Most requested skills</h2>
          <p>{plural(source.offers, "offer")}. Tick the skills that your courses already teach.</p>
          <ul className="taught">
            {rows.map((row) => (
              <li key={row.skill}>
                <label>
                  <input type="checkbox" checked={taught.includes(row.skill)} onChange={() => toggle(row.skill)} />
                  <span className="name">{row.skill}</span>
                  <span className="track"><span style={{ width: `${(row.share / max) * 100}%` }} /></span>
                  <span className="value"><strong>{Math.round(row.share * 100)}%</strong> {row.offers} of {row.total}</span>
                </label>
              </li>
            ))}
          </ul>
          {error && <p className="notice error" role="alert">{error}</p>}
        </section>

        <section className="advice" aria-live="polite">
          <h2>{missing.length ? "To consider for your courses" : "Your courses cover them all"}</h2>
          <p>You teach {covered} of these {rows.length} skills.{missing.length > 0 && " These are the most requested ones you did not tick:"}</p>
          <ul>
            {missing.map((row) => {
              const fields = fieldsAsking(row.skill);
              return (
                <li key={row.skill}>
                  <img src={islandOf(row.skill, options.skill_types).image} alt="" />
                  <div>
                    <h3>{row.skill}</h3>
                    <p>{row.offers} of {row.total} offers. {fields.length === network.fields.length ? "A main skill of every field."
                      : fields.length > 1 ? `A main skill of ${fields.length} fields: ${fields.join(", ")}.`
                        : fields.length ? `A main skill of ${fields[0]} only.` : ""}</p>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      </div>

      <section>
        <h2>What students want to learn</h2>
        {group.to_learn.length || group.roles.length ? (
          <>
            <div className="pair">
              {[["Skills in their routes", group.to_learn], ["Professions they chose", group.roles]].map(([title, items]) => (
                <div key={title}>
                  <h3>{title}</h3>
                  {items.length ? (
                    <ol className="totals">{items.map((row) => <li key={row.name}><span>{row.name}</span><strong>{plural(row.students, "student")}</strong></li>)}</ol>
                  ) : <p>No choice is shared by {group.minimum} students yet.</p>}
                </div>
              ))}
            </div>
            <p className="small">Totals only, without names. A choice made by fewer than {group.minimum} students is hidden.</p>
          </>
        ) : <p>A skill or a profession appears here when at least {group.minimum} students have it in a saved route, so that nobody can be recognized.</p>}
      </section>

      <section className="about-data">
        <h2>How to read these figures</h2>
        <p>The offers come from one source. They do not represent the whole Tunisian job market.</p>
        <p>Most offers have no publication date. This page shows what is requested most in the collection, not whether a skill is rising or falling.</p>
        <p>A skill counts once per offer. The field of each offer is predicted by a classifier, which can be wrong.</p>
      </section>
    </main>
  );
}
