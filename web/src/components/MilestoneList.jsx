import { stateOf, weeksOf } from "../journey.js";
import { islandOf } from "../world.js";
import Icon from "./Icon.jsx";

const WORDS = { completed: "Learned", current: "Current station", upcoming: "Upcoming" };

/** The same roadmap as a structured list: easier on a phone or with a screen reader. */
export default function MilestoneList({ roadmap, learned, current, types, selected, onSelect }) {
  return (
    <ol className="milestones">
      {roadmap.map((step, i) => {
        const state = stateOf(step, learned, current);
        return (
          <li key={step.skill} className={state}>
            <button type="button" aria-pressed={selected === step.skill} onClick={() => onSelect(step.skill)}>
              <span className="stop-mark">{state === "completed" ? <Icon name="check" /> : i + 1}</span>
              <img src={islandOf(step.skill, types).image} alt="" />
              <span className="what"><strong>{step.skill}</strong><span>{WORDS[state]}, {weeksOf(step).toLowerCase()}</span></span>
              <Icon name="next" />
            </button>
          </li>
        );
      })}
    </ol>
  );
}
