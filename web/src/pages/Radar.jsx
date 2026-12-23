import { useEffect, useState } from "react";
import { getMarket } from "../api.js";
import { colourOf } from "../world.js";
import CareerRadar from "../components/CareerRadar.jsx";
import Demand from "../components/Demand.jsx";
import Mappy from "../mappy/MappyCharacter.jsx";
import SkillNetwork from "../components/SkillNetwork.jsx";

/** Job Intelligence: what the offers ask for, by field or by profession. */
export default function Radar({ network, options, profile, focus }) {
  const [view, setView] = useState(focus ? `role:${focus}` : "");              // "", "field:<name>" or "role:<name>"
  const [compared, setCompared] = useState("");
  const [market, setMarket] = useState(null);        // all the IT offers together
  const [selected, setSelected] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => { getMarket("").then(setMarket).catch((e) => setError(e.message)); }, []);

  if (error) return <main className="page" tabIndex={-1}><Mappy pose="concerned" size={11}><p role="alert">{error}</p></Mappy></main>;
  if (!market || !network) return <main className="page waiting" tabIndex={-1}><Mappy pose="loading" size={12}><p role="status">Reading the job offers…</p></Mappy></main>;

  const [kind, name] = [view.split(":")[0], view.slice(view.indexOf(":") + 1)];
  const role = kind === "role" ? network.roles.find((item) => item.name === name) : null;
  const field = role?.field ?? (kind === "field" ? name : "");
  const source = role ?? (field ? network.fields.find((item) => item.name === field) : { demand: market.demand, offers: market.selected_offers });
  const other = role && compared && compared !== role.name ? network.roles.find((item) => item.name === compared) : null;
  const rows = source?.demand ?? [];
  const chosen = rows.find((row) => row.skill === selected) ?? rows[0];
  const title = role ? role.name : field || "All IT jobs";
  const pick = (value) => { setView(value); setSelected(null); };

  return (
    <main className="page radar-page" tabIndex={-1} style={{ "--line": colourOf(field) }}>
      <header className="intro">
        <div>
          <h1>Career Radar</h1>
          <p className="lead">{network.total_offers} real offers analyzed, {market.selected_offers} of them for IT jobs.
            See which skills they ask for, by field or by profession.</p>
        </div>
        <Mappy pose="analyzing" size={11} bubble="left">
          {chosen && <><strong>{chosen.skill}</strong>: {chosen.offers} of {chosen.total} offers.</>}
        </Mappy>
      </header>

      <div className="filters">
        <label>Show
          <select value={view} onChange={(e) => pick(e.target.value)}>
            <option value="">All IT jobs</option>
            <optgroup label="Fields">{network.fields.map((item) => <option key={item.name} value={`field:${item.name}`}>{item.name}</option>)}</optgroup>
            <optgroup label="Professions">{network.roles.map((item) => <option key={item.name} value={`role:${item.name}`}>{item.name}</option>)}</optgroup>
          </select>
        </label>
        {role && (
          <label>Compare with
            <select value={compared} onChange={(e) => setCompared(e.target.value)}>
              <option value="">No other profession</option>
              {network.roles.filter((item) => item.name !== role.name).map((item) => <option key={item.name}>{item.name}</option>)}
            </select>
          </label>
        )}
      </div>

      {rows.length ? (
        <div className="station-deck">
          <div className="scope"><CareerRadar rows={rows} known={profile.skills} selected={chosen.skill} onSelect={setSelected} />
            <p>The closer to the centre, the more offers ask for the skill.</p></div>
          <section>
            <h2>{title}</h2>
            <p className="lead">{source.offers} offers.{role && !role.specific && ` Too few offers name this profession, so these are all the ${field} offers.`}</p>
            {other && <p className="legend"><span className="first">{role.name}</span><span className="second">{other.name}</span></p>}
            <Demand rows={rows} known={profile.skills} other={other} selected={chosen.skill} onSelect={setSelected} />
          </section>
        </div>
      ) : <Mappy pose="curious" size={10}>There are not enough offers in this field.</Mappy>}

      <section>
        <h2>How the fields connect</h2>
        <p className="lead">Each line is a job field, each stop one of its main skills. {network.hub} is a main skill
          of {network.hub_fields === network.fields.length ? "every field" : `${network.hub_fields} fields`}. Choose a line to filter the radar.</p>
        <div className="scroll"><SkillNetwork network={network} field={field} known={profile.skills} onPick={(value) => { pick(`field:${value}`); window.scrollTo({ top: 0, behavior: "smooth" }); }} /></div>
      </section>

      <div className="two">
        <section>
          <h2>Offers by field</h2>
          <ul className="fields-list">
            {market.categories.map((item) => (
              <li key={item.name} style={{ "--line": options.categories.includes(item.name) ? colourOf(item.name) : "var(--soft)" }}>
                <span>{item.name === "Non-IT" ? "Not IT, left out of the radar" : item.name}</span>
                <span className="track"><span style={{ width: `${(item.offers / market.categories[0].offers) * 100}%` }} /></span>
                <strong>{item.offers}</strong>
              </li>
            ))}
          </ul>
        </section>
        <section className="about-data">
          <h2>About this data</h2>
          <p>The offers come from one source, and most of them are final-year internship topics (PFE). They show trends in
            this collection. They do not represent the whole Tunisian job market.</p>
          <p>{market.source}</p>
          <p>A skill counts once per offer. The field of each offer is predicted by a classifier, which can be wrong.</p>
        </section>
      </div>
    </main>
  );
}
