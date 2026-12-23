// What Mappy says. Fixed rules on real figures: no text is generated, and no figure is invented.
import { plural } from "../journey.js";
import { fieldsOf, rolesOf } from "../network.js";

export const list = (items) => (items.length < 2 ? items.join("") : `${items.slice(0, -1).join(", ")} and ${items.at(-1)}`);

/** Steps of the guided tour, chosen from the current offers. */
export function tourOf(network, lines) {
  const onMap = lines.flatMap((line) => line.stops.map((stop) => ({ field: line.item.name, skill: stop.skill })));
  const first = [...lines].sort((a, b) => b.item.offers - a.item.offers)[0];
  const seen = onMap.filter((stop) => stop.field === first.item.name && stop.skill);
  // The skill that appears on the most lines of the map
  const count = (skill) => onMap.filter((stop) => stop.skill === skill).length;
  const shared = [...onMap].sort((a, b) => count(b.skill) - count(a.skill) || (b.field === first.item.name) - (a.field === first.item.name))[0];
  const twin = shared && count(shared.skill) > 1 ? onMap.find((stop) => stop.skill === shared.skill && stop.field !== shared.field) : null;
  return [
    { place: {}, title: "Hey! I'm Mappy, your career tour guide.", mood: "welcome",
      text: `We are at the central station, ${network.hub}. It is a main skill of ${network.hub_fields === network.fields.length ? "every field" : plural(network.hub_fields, "field")}, so all the lines start here.` },
    seen[0] && { place: seen[0], title: "Each station represents a skill employers look for.",
      text: `The closer to ${network.hub}, the more offers ask for it. First stop on the ${first.item.name} line: ${seen[0].skill}, in ${figure(network, seen[0])}.` },
    twin && { place: shared, title: "Some skills connect multiple career destinations.",
      text: `${shared.skill} is requested in ${list(fieldsOf(network, shared.skill).map((item) => item.field))}. A purple ring marks these stations.` },
    twin && { place: twin, title: "Same skill, another career.", text: `We changed lines, and ${twin.skill} came with us: here it is in ${figure(network, twin)}.` },
    { place: { field: (twin ?? first.item).field ?? first.item.name }, title: "Every line leads to a destination.",
      text: destination(network, (twin ?? {}).field ?? first.item.name) },
  ].filter(Boolean);
}

/** "42 of the 196 Software Development offers" */
export function figure(network, { field, skill }) {
  const row = fieldsOf(network, skill).find((item) => item.field === field);
  return row ? `${row.offers} of the ${row.total} ${field} offers` : "";
}
function destination(network, field) {
  const roles = network.roles.filter((role) => role.field === field).map((role) => role.name);
  const line = network.fields.find((item) => item.name === field);
  return `${field}: ${plural(line.offers, "offer")}${roles.length ? `, for professions like ${list(roles)}` : ""}.`;
}

/** Free exploration: { title, text } for a place. stateOf is empty for a visitor. */
export function aboutPlace(network, place, { stateOf = () => null, role } = {}) {
  if (!place.field) {
    return { title: `${network.hub}, the central station.`, text: "Choose a metro line and let's discover where it leads!" };
  }
  if (!place.skill) return { title: "You reached a destination.", text: `${destination(network, place.field)} Another line can surprise you too.` };
  const others = fieldsOf(network, place.skill).map((item) => item.field).filter((name) => name !== place.field);
  const connection = others.length ? `It also connects to ${list(others)}.` : `Only ${place.field} has it among its main skills.`;
  const state = stateOf(place.skill);
  if (state === "known") return { title: `You already know ${place.skill}.`, text: `It counts in ${figure(network, place)}. ${connection}` };
  if (state === "next") return { title: `${place.skill} is your recommended next skill.`, text: `It is the next station of your route to ${role}. ${connection}` };
  if (state === "missing") return { title: `${place.skill} is not in your profile yet.`, text: `It appears in ${figure(network, place)}. ${connection}` };
  return { title: others.length ? "This skill connects multiple career destinations." : `${place.skill} is a skill employers look for.`, text: `${place.skill} appears in ${figure(network, place)}. ${connection}` };
}

/** Why a step of the roadmap is recommended, with the figures of the agents. */
export function whyNext(network, step, role) {
  const others = rolesOf(network, step.skill).map((item) => item.name).filter((name) => name !== role);
  return [
    `${step.offers} of the ${step.total} offers for ${role} ask for it (priority: ${step.priority.toLowerCase()}).`,
    step.check_first.length ? `Check first that you know ${list(step.check_first)}.` : "",
    others.length ? `It is also a main skill for ${list(others.slice(0, 3))}${others.length > 3 ? ` and ${others.length - 3} more` : ""}.` : "",
  ].filter(Boolean).join(" ");
}
