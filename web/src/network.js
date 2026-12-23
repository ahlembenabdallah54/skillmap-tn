// The map of the job fields: where the lines and the stations are drawn, and what they share.
import { FIELD_ORDER } from "./world.js";

export const WIDTH = 900;
const ROW = 112;
const TOP = 70;
export const HUB_X = 60;
export const SIGN = { width: 156, x: 740 };
const STOPS_END = 650;

/** Line from the hub: a 45 degree branch, then a horizontal run with the stops. */
function lineOf(field, index, count, hub) {
  const middle = TOP + ((count - 1) / 2) * ROW;
  const y = TOP + index * ROW;
  const turn = HUB_X + Math.abs(y - middle);
  const bend = Math.sign(y - middle) * 16;
  const path = y === middle
    ? `M${HUB_X} ${y}H${SIGN.x + 20}`
    : `M${HUB_X} ${middle}L${turn - 16} ${y - bend}Q${turn} ${y} ${turn + 24} ${y}H${SIGN.x + 20}`;

  const start = Math.max(turn + 66, HUB_X + 112);
  const skills = field.demand.filter((row) => row.skill !== hub).slice(0, start > 290 ? 4 : 5);
  const gap = skills.length > 1 ? (STOPS_END - start) / (skills.length - 1) : 0;
  return { path, y, stops: skills.map((row, i) => ({ skill: row.skill, x: start + i * gap, above: i % 2 === 0 })) };
}

/** Everything to draw, for any number of fields. */
export function layoutOf(network) {
  const fields = [...network.fields].sort((a, b) => FIELD_ORDER.indexOf(a.name) - FIELD_ORDER.indexOf(b.name));
  const height = TOP * 2 + (fields.length - 1) * ROW;
  return { height, middle: height / 2, lines: fields.map((item, index) => ({ item, ...lineOf(item, index, fields.length, network.hub) })) };
}

/** Long names are written on two lines. */
export function linesOf(name) {
  const cut = name.length > 14 ? name.lastIndexOf(" ") : -1;
  return cut > 0 ? [name.slice(0, cut), name.slice(cut + 1)] : [name];
}

/** Fields that have this skill among their main skills, most requested first: [{ field, offers, total, share }]. */
export const fieldsOf = (network, skill) => network.fields
  .flatMap((field) => field.demand.filter((row) => row.skill === skill).map((row) => ({ field: field.name, ...row })))
  .sort((a, b) => b.share - a.share);
/** Professions that have this skill among their main skills. */
export const rolesOf = (network, skill) => network.roles.filter((role) => role.demand.some((row) => row.skill === skill));
export const isShared = (network, skill) => fieldsOf(network, skill).length > 1;

/** Each profession compared with what the student knows, the closest first. It counts main skills, it does not measure a level. */
export const matchesOf = (network, known) => network.roles.filter((role) => role.demand.length).map((role) => {
  const has = role.demand.filter((row) => known.includes(row.skill)).map((row) => row.skill);
  return { role, has, missing: role.demand.filter((row) => !known.includes(row.skill)).map((row) => row.skill), share: has.length / role.demand.length };
}).sort((a, b) => b.share - a.share || b.role.offers - a.role.offers);
