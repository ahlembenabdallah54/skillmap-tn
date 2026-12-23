import { useMemo, useState } from "react";
import { plural } from "../journey.js";
import { tourOf } from "../mappy/dialogue.js";
import GuestTourGuide from "../mappy/GuestTourGuide.jsx";
import { useMappy } from "../mappy/MappyContext.jsx";
import { fieldsOf, layoutOf, rolesOf } from "../network.js";
import { colourOf, islandOf } from "../world.js";
import CareerMap, { samePlace } from "./CareerMap.jsx";
import { radarLink } from "./City.jsx";
import Icon from "./Icon.jsx";
import Legend from "./Legend.jsx";

const INVITED = "skillmap-invited";
const wasInvited = () => { try { return sessionStorage.getItem(INVITED) === "yes"; } catch { return false; } };
const ENOUGH = { stations: 4, lines: 2 };

/** Public facts about a station, a destination or the central station. */
function Details({ network, options, place, onPlace, onMap }) {
  const skill = place.skill ?? (place.field ? null : network.hub);
  if (!skill) {
    const field = network.fields.find((item) => item.name === place.field);
    return (
      <section className="advice place-card">
        <h2>{field.name}</h2>
        <p>{plural(field.offers, "offer")} in this field.</p>
        <h3>Professions</h3>
        <ul className="ways">{network.roles.filter((role) => role.field === field.name).map((role) => (
          <li key={role.name}><a href={radarLink(role.name)}>{role.name}<Icon name="open" /></a><span>{role.specific ? plural(role.offers, "offer") : "same offers as the field"}</span></li>))}</ul>
      </section>
    );
  }
  const island = islandOf(skill, options.skill_types);
  const fields = fieldsOf(network, skill);
  const roles = rolesOf(network, skill);
  return (
    <section className="advice place-card">
      <header><div><p>{island.name}</p><h2>{skill}</h2></div><img src={island.image} alt="" /></header>
      {options.skill_notes[skill] && <p><strong>To learn it:</strong> {options.skill_notes[skill]}</p>}
      <h3>{fields.length > 1 ? `Requested in ${fields.length} fields` : "Requested in one field"}</h3>
      <ul className="ways">
        {fields.map((row) => {
          const target = { field: row.field, skill };
          const reachable = onMap(target) && !samePlace(place, target);
          return (
            <li key={row.field} style={{ "--line": colourOf(row.field) }}>
              {reachable ? <button type="button" className="quiet" onClick={() => onPlace(target)}>{row.field}</button> : <strong>{row.field}</strong>}
              <span>{row.offers} of {row.total} offers</span>
            </li>
          );
        })}
      </ul>
      {roles.length > 0 && (
        <><h3>Professions that ask for it</h3>
          <p className="roles">{roles.map((role) => <a key={role.name} className="chip" href={radarLink(role.name)}>{role.name}</a>)}</p></>
      )}
    </section>
  );
}

/**
 * The map of the job fields, open to everybody. stateOf and role are given for a student who scanned their skills.
 */
export default function CareerExplorer({ network, options, stateOf, role }) {
  const { mode, quiet } = useMappy();
  const [place, setPlace] = useState({});
  const [moving, setMoving] = useState(false);
  const [seen, setSeen] = useState([]);              // stations opened by the visitor, on this page only
  const [tour, setTour] = useState(null);
  const [invited, setInvited] = useState(wasInvited);
  const [finished, setFinished] = useState(false);
  const { lines } = useMemo(() => layoutOf(network), [network]);
  const onMap = (target) => lines.some((line) => line.item.name === target.field && line.stops.some((stop) => stop.skill === target.skill));

  function go(target) {
    if (samePlace(target, place)) return;
    setPlace(target);
    setMoving(true);
    if (target.skill) setSeen((all) => (all.some((item) => samePlace(item, target)) ? all : [...all, target]));
  }
  function visit(target) {
    setTour(null);                                   // a click on the map leaves the tour
    go(target);
  }
  function guide(index, done = false) {
    if (index === null) {
      setTour(null);
      if (done) setFinished(true);
      return;
    }
    const steps = tour?.steps ?? tourOf(network, lines);
    setTour({ steps, index });
    go(steps[index].place);
  }
  function closeInvitation() {
    try { sessionStorage.setItem(INVITED, "yes"); } catch { /* only for this page */ }
    setInvited(true);
  }
  const visited = new Set(seen.map((item) => item.field));
  const explored = finished || (seen.length >= ENOUGH.stations && visited.size >= ENOUGH.lines);

  return (
    <div className="explorer-page" style={{ "--line": colourOf(place.field) }}>
      <GuestTourGuide network={network} place={place} moving={moving} stateOf={stateOf} role={role} unseen={network.fields.length - visited.size}
        tour={tour} onTour={guide} invite={mode === "guide" && explored && !invited && !moving && !quiet} onInvited={closeInvitation} />
      <div className="line-chooser" role="group" aria-label="Metro lines">
        {lines.map(({ item, stops }) => (
          <button type="button" key={item.name} className="chip" aria-pressed={place.field === item.name} style={{ "--line": colourOf(item.name) }}
            onClick={() => visit(stops[0] ? { field: item.name, skill: stops[0].skill } : { field: item.name })}>{item.name}</button>
        ))}
      </div>
      <div className="explorer-grid">
        <div className="sky-map">
          <CareerMap network={network} place={place} stateOf={stateOf} onPlace={visit} onArrive={() => setMoving(false)} />
          <Legend personal={Boolean(stateOf)} />
        </div>
        <Details network={network} options={options} place={place} onPlace={visit} onMap={onMap} />
      </div>
      <p className="small">The offers come from one source, and most of them are final-year internships. They do not represent the whole Tunisian job market.</p>
    </div>
  );
}
