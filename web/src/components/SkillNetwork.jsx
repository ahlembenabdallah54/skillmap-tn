import { colourOf, FIELD_ORDER } from "../world.js";

const WIDTH = 900;
const ROW = 112;
const TOP = 56;
const HUB_X = 60;
const SIGN = { width: 156, x: 740 };
const STOPS_END = 650;

/** Long names are written on two lines. */
function linesOf(name) {
  const cut = name.length > 14 ? name.lastIndexOf(" ") : -1;
  return cut > 0 ? [name.slice(0, cut), name.slice(cut + 1)] : [name];
}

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

/**
 * Map of the most requested skills. `field` is the highlighted line and
 * `known` the skills to mark. With `onPick`, a line can be chosen with the mouse.
 */
export default function SkillNetwork({ network, field, known = [], onPick }) {
  const fields = [...network.fields].sort((a, b) => FIELD_ORDER.indexOf(a.name) - FIELD_ORDER.indexOf(b.name));
  if (!fields.length) return null;
  const height = TOP * 2 + (fields.length - 1) * ROW;
  const middle = height / 2;
  // The highlighted line is drawn last, above the others
  const lines = fields
    .map((item, index) => ({ item, ...lineOf(item, index, fields.length, network.hub) }))
    .sort((a, b) => (a.item.name === field) - (b.item.name === field));
  const chosen = lines.find((line) => line.item.name === field);

  return (
    <svg className={`network${chosen ? " focused" : ""}`} viewBox={`0 0 ${WIDTH} ${height}`} role="img"
      aria-label={`Map of the most requested skills. ${network.hub} is among the main skills of ${network.hub_fields} fields.`}>
      {lines.map(({ item, path, y, stops }) => (
        <g key={item.name} className={`line${item.name === field ? " chosen" : ""}${onPick ? " pickable" : ""}`}
          style={{ "--line": colourOf(item.name) }} onClick={onPick && (() => onPick(item.name))}>
          {onPick && <path className="hit" d={path} />}
          <path className="rail" d={path} pathLength="1" />
          {stops.map(({ skill, x, above }) => (
            <g key={skill} className={known.includes(skill) ? "stop-on known" : "stop-on"}>
              <circle cx={x} cy={y} r="9" />
              <text x={x} y={above ? y - 21 : y + 33} textAnchor="middle">{skill}</text>
            </g>
          ))}
          <g className="end">
            <rect x={SIGN.x} y={y - 27} width={SIGN.width} height="54" rx="6" />
            {linesOf(item.name).map((text, i, all) => (
              <text key={text} x={SIGN.x + SIGN.width / 2} y={y + 6 + (i - (all.length - 1) / 2) * 20} textAnchor="middle">{text}</text>
            ))}
          </g>
        </g>
      ))}
      {chosen && (
        <rect key={field} className="train" x="-19" y="-7" width="38" height="14" rx="7"
          style={{ offsetPath: `path("${chosen.path}")` }} />
      )}
      <g className={known.includes(network.hub) ? "hub known" : "hub"}>
        <circle cx={HUB_X} cy={middle} r="23" />
        <text x={HUB_X - 8} y={middle + 52} textAnchor="middle">{network.hub}</text>
      </g>
    </svg>
  );
}
