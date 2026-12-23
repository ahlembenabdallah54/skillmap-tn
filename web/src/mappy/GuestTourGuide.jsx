import Icon from "../components/Icon.jsx";
import { aboutPlace } from "./dialogue.js";
import { useMappy } from "./MappyContext.jsx";
import MappyDock from "./MappySpeechBubble.jsx";

/**
 * Mappy beside the map of the fields. For a visitor he is a tour guide, with an optional tour.
 * tour: null or { steps, index }. invite: true once, when the visitor has explored enough.
 */
export default function GuestTourGuide({ network, place, moving, stateOf, role, unseen, tour, onTour, invite, onInvited }) {
  const { mode, name } = useMappy();
  const step = tour?.steps[tour.index];
  const last = tour && tour.index === tour.steps.length - 1;
  const quiet = (label, action, icon) => <button type="button" className="quiet" onClick={action}>{icon && <Icon name={icon} />}{label}</button>;

  if (invite && !tour) {
    return (
      <MappyDock mood="celebrate" title="Imagine having a career map built just for you!"
        actions={<><a className="button small" href="#register/scanner">Create my personal journey<Icon name="go" /></a>{quiet("Continue exploring", onInvited)}</>}>
        <p>With a free account, the agents compare your own skills with these offers and draw your route.</p>
      </MappyDock>
    );
  }
  if (step) {
    return (
      <MappyDock mood={moving ? "travel" : step.mood ?? "explain"} title={step.title}
        actions={<>
          <span className="tour-steps" aria-label={`Step ${tour.index + 1} of ${tour.steps.length}`}>{tour.steps.map((_, i) => <i key={i} className={i <= tour.index ? "on" : ""} />)}</span>
          {tour.index > 0 && quiet("Previous station", () => onTour(tour.index - 1), "back")}
          <button type="button" className="button small" onClick={() => onTour(last ? null : tour.index + 1, last)}>{last ? "Finish tour" : "Next station"}{!last && <Icon name="next" />}</button>
          {!last && quiet("Skip tour", () => onTour(null))}
        </>}>
        <p>{step.text}</p>
      </MappyDock>
    );
  }

  const start = !place.field;
  const words = aboutPlace(network, place, { stateOf, role });
  const hello = mode === "guide" ? "Hey! I'm Mappy, your career tour guide." : mode === "coach" ? `Let's look around, ${name}.` : "Welcome to the map of the job fields.";
  return (
    <MappyDock mood={moving ? "travel" : start ? "welcome" : "explain"} title={start ? hello : words.title}
      actions={mode === "guide" && quiet(start ? "Start tour" : "Take the guided tour", () => onTour(0), "map")}>
      <p>{start ? "Choose a metro line and let's discover where it leads!" : words.text}
        {!start && unseen > 0 && unseen < network.fields.length && ` ${unseen === 1 ? "One line is" : `${unseen} lines are`} still waiting for you.`}</p>
    </MappyDock>
  );
}
