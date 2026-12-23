/** Meaning of the colours of the stations. */
export default function Legend({ personal, shared = "Shared by several careers" }) {
  const items = personal ? [["known", "You know it"], ["next", "Recommended next"], ["missing", "Missing"], ["selected", "Selected"], ["shared", shared]]
    : [["selected", "Selected"], ["shared", shared]];
  return <ul className="legend-stations">{items.map(([name, text]) => <li key={name} className={name}>{text}</li>)}</ul>;
}
