import { stateOf, weeksOf } from "../journey.js";
import { islandOf } from "../world.js";
import Icon from "./Icon.jsx";

/** Everything the Career Planning agent returned for one station. */
export default function StationPanel({ step, roadmap, learned, current, types, onSelect, onClose, children }) {
  const index = roadmap.indexOf(step);
  const state = stateOf(step, learned, current);
  const island = islandOf(step.skill, types);
  return (
    <section className={`panel ${state}`} aria-label={`Station ${step.skill}`}>
      <header>
        <div>
          <p>{island.name}</p>
          <h2>{step.skill}</h2>
        </div>
        <img src={island.image} alt="" />
      </header>
      <button type="button" className="round close" aria-label="Close this station" onClick={onClose}><Icon name="close" /></button>
      <dl>
        <div><dt>State</dt><dd>{{ completed: "Learned", current: "Current station", upcoming: "Upcoming" }[state]}</dd></div>
        <div><dt>When</dt><dd>{weeksOf(step)}, about {step.hours} hours</dd></div>
        <div><dt>Why it matters</dt><dd>{step.offers} of the {step.total} offers for this role ask for it. Priority: {step.priority.toLowerCase()}.</dd></div>
        <div><dt>What to learn</dt><dd>{step.action}</dd></div>
        <div><dt>Practice project</dt><dd>{step.project}</dd></div>
        {step.check_first.length > 0 && <div className="warn"><dt>Check first</dt><dd>Make sure you know {step.check_first.join(" and ")}.</dd></div>}
      </dl>
      <div className="actions">{children}</div>
      <nav aria-label="Stations">
        <button type="button" className="quiet" disabled={index === 0} onClick={() => onSelect(roadmap[index - 1].skill)}><Icon name="back" />Previous</button>
        <span>{index + 1} of {roadmap.length}</span>
        <button type="button" className="quiet" disabled={index === roadmap.length - 1} onClick={() => onSelect(roadmap[index + 1].skill)}>Next<Icon name="next" /></button>
      </nav>
    </section>
  );
}
