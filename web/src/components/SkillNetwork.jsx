import { HUB_X, layoutOf, linesOf, SIGN, WIDTH } from "../network.js";
import { colourOf } from "../world.js";

/**
 * Map of the most requested skills. `field` is the highlighted line and
 * `known` the skills to mark. With `onPick`, a line can be chosen with the mouse.
 */
export default function SkillNetwork({ network, field, known = [], onPick }) {
  if (!network.fields.length) return null;
  const { height, middle, lines: all } = layoutOf(network);
  // The highlighted line is drawn last, above the others
  const lines = [...all].sort((a, b) => (a.item.name === field) - (b.item.name === field));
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
