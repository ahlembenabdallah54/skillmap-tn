/**
 * Share of the offers that ask for each skill.
 * known: skills of the student; other: the same figures for a second role, to compare them.
 */
export default function Demand({ rows, known = [], other, selected, onSelect }) {
  const second = other && new Map(other.demand.map((row) => [row.skill, row]));
  const max = Math.max(...rows.map((row) => row.share), ...(other ? rows.map((row) => second.get(row.skill)?.share ?? 0) : []));
  const bar = (row, name) => (
    <span className={`gauge ${name}`}>
      <span className="track"><span style={{ width: `${(row.share / max) * 100}%` }} /></span>
      <span className="value"><strong>{Math.round(row.share * 100)}%</strong> {row.offers} of {row.total}</span>
    </span>
  );
  return (
    <ul className="demand">
      {rows.map((row) => (
        <li key={row.skill} className={`${known.includes(row.skill) ? "have" : ""}${selected === row.skill ? " chosen" : ""}`}
          onMouseEnter={onSelect && (() => onSelect(row.skill))}>
          <span className="name">{row.skill}{known.includes(row.skill) && <em>You know this</em>}</span>
          <span className="gauges">
            {bar(row, "first")}
            {other && (second.has(row.skill)
              ? bar(second.get(row.skill), "second")
              : <span className="gauge second none">Not among its {other.demand.length} main skills</span>)}
          </span>
        </li>
      ))}
    </ul>
  );
}
