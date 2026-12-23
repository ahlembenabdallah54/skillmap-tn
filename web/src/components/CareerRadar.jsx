const R = 190;
const EDGE = 0.9;

/** Long names take two lines, so that they stay readable on a phone. */
const linesOf = (name) => {
  const cut = name.length > 10 ? name.indexOf(" ") : -1;
  return cut > 0 ? [name.slice(0, cut), name.slice(cut + 1)] : [name];
};

/**
 * Radar of the most requested skills. The closer to the centre, the more offers ask for the skill.
 * The bars next to it give the same figures.
 */
export default function CareerRadar({ rows, known, selected, onSelect }) {
  const max = rows[0].share;
  const radius = (share) => R * EDGE * (1 - (share / max) * 0.82);
  const rings = [1, 0.66, 0.33].map((part) => part * max);
  return (
    <svg className="radar" viewBox="-335 -245 670 490" role="img"
      aria-label={`Radar of the ${rows.length} most requested skills. ${rows[0].skill} is the closest to the centre.`}>
      <circle className="dish" r={R} />
      {rings.map((share) => (
        <g key={share} className="ring">
          <circle r={radius(share)} />
          <text x={radius(share) * 0.225} y={-radius(share) * 0.974 - 4} textAnchor="middle">{Math.round(share * 100)}%</text>
        </g>
      ))}
      <g className="sweep" key={rows.map((row) => row.skill).join()}><path d={`M0 0L0 ${-R}A${R} ${R} 0 0 1 ${R * 0.71} ${-R * 0.71}Z`} /></g>
      <circle className="core" r="6" />
      {rows.map((row, i) => {
        const angle = ((i * 360) / rows.length - 62) * (Math.PI / 180);
        const r = radius(row.share);
        const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
        const lines = linesOf(row.skill);
        const side = cos >= 0 ? 1 : -1;
        return (
          <g key={row.skill} className={`blip${known.includes(row.skill) ? " have" : ""}${selected === row.skill ? " chosen" : ""}`}
            onClick={() => onSelect(row.skill)}>
            <line x1={r * cos} y1={r * sin} x2={(R + 10) * cos} y2={(R + 10) * sin} />
            <circle cx={r * cos} cy={r * sin} r={6 + 8 * (row.share / max)} />
            <text y={(R + 18) * sin + (sin < -0.8 ? 5 - (lines.length - 1) * 20 : 5 - (lines.length - 1) * 8)}
              textAnchor={Math.abs(cos) < 0.18 ? "middle" : side > 0 ? "start" : "end"}>
              {lines.map((line, n) => <tspan key={line} x={(R + 18) * cos} dy={n ? "1.05em" : 0}>{line}</tspan>)}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
