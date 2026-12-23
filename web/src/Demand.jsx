/** Share of the offers that mention each skill. `known` marks the skills the student has. */
export default function Demand({ rows, known }) {
  const max = Math.max(...rows.map((row) => row.share));
  return (
    <ul className="demand">
      {rows.map((row) => {
        const have = known?.includes(row.skill);
        return (
          <li key={row.skill} className={have ? "have" : ""}>
            <span className="name">{row.skill}{have && <em>You know this</em>}</span>
            <span className="track"><span style={{ width: `${(row.share / max) * 100}%` }} /></span>
            <span className="value"><strong>{Math.round(row.share * 100)}%</strong> {row.offers} of {row.total} offers</span>
          </li>
        );
      })}
    </ul>
  );
}
