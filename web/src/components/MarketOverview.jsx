import { useEffect, useRef, useState } from "react";
import { getMarketOverview } from "../api.js";
import Icon from "./Icon.jsx";

const PERIODS = [["all", "All offers"], ["7", "Last 7 days"], ["30", "Last 30 days"], ["90", "Last 3 months"], ["365", "Last year"]];
const day = (date) => new Date(date).toLocaleDateString("en-GB", { day: "numeric", month: "short" });

/** True once the element has been on the screen. */
function useSeen() {
  const node = useRef(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const watch = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      setSeen(true);
      watch.disconnect();
    });
    watch.observe(node.current);
    return () => watch.disconnect();
  }, []);
  return [node, seen];
}

/** Number that counts up to its value. */
function Count({ value, start, unit = "" }) {
  const [shown, setShown] = useState(0);
  const from = useRef(0);
  useEffect(() => {
    if (!start) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) { setShown(value); return; }
    const first = from.current;
    const begin = performance.now();
    let frame;
    const step = (now) => {
      const t = Math.min(1, Math.max(0, now - begin) / 900);
      from.current = Math.round(first + (value - first) * (1 - (1 - t) ** 3));
      setShown(from.current);
      if (t < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [value, start]);
  return <><span aria-hidden="true">{shown}{unit}</span><span className="hidden-text">{value}{unit}</span></>;
}

/** Running total, one point per day of publication. The distance between two points is the real one. */
function Spark({ series, field, name }) {
  if (series.length < 2) return <p className="no-line">{series.length ? `All published on ${day(series[0].date)}.` : "No offer was published in this period."}</p>;
  const times = series.map((item) => new Date(item.date).getTime());
  const top = series.at(-1)[field];
  const points = series.map((item, i) => [((times[i] - times[0]) / (times.at(-1) - times[0])) * 290 + 3, 62 - (item[field] / top) * 52]);
  const line = points.map(([x, y], i) => {
    if (!i) return `M${x} ${y}`;
    const [px, py] = points[i - 1];
    const half = (px + x) / 2;
    return `C${half} ${py} ${half} ${y} ${x} ${y}`;
  }).join("");
  const [lx, ly] = points.at(-1);
  return (
    <figure className="spark">
      <svg viewBox="0 0 300 66" preserveAspectRatio="none" role="img" aria-label={`${name}: from ${series[0][field]} on ${day(series[0].date)} to ${top} on ${day(series.at(-1).date)}`}>
        <defs><linearGradient id={`fill-${field}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="currentColor" stopOpacity=".42" /><stop offset="1" stopColor="currentColor" stopOpacity="0" /></linearGradient></defs>
        <path className="area" d={`${line}V66H${points[0][0]}Z`} fill={`url(#fill-${field})`} />
        <path className="line" d={line} pathLength="1" />
      </svg>
      <span className="tip" style={{ left: `${(lx / 300) * 100}%`, top: `${(ly / 66) * 100}%` }} />
      <figcaption><span>{day(series[0].date)}</span><span>{day(series.at(-1).date)}</span></figcaption>
    </figure>
  );
}

function Ring({ share, start }) {
  return (
    <svg className="ring-chart" viewBox="0 0 100 100" aria-hidden="true">
      <circle cx="50" cy="50" r="41" />
      <circle className="value" cx="50" cy="50" r="41" pathLength="1" style={{ strokeDashoffset: start ? 1 - share : 1 }} />
      <text x="50" y="57" textAnchor="middle">{Math.round(share * 100)}%</text>
    </svg>
  );
}

/** match: { title, share, text } or { title, text, href, action } when there is nothing to compare yet. */
export default function MarketOverview({ match }) {
  const [period, setPeriod] = useState("all");
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [node, seen] = useSeen();

  useEffect(() => {
    let old = false;
    setError("");
    getMarketOverview(period).then((answer) => { if (!old) setData(answer); }).catch((e) => { if (!old) setError(e.message); });
    return () => { old = true; };
  }, [period]);

  const cards = data && [
    { key: "offers", name: "Job offers", icon: "offers", tone: "blue" },
    { key: "skills", name: "Skills identified", icon: "layers", tone: "mint" },
    { key: "companies", name: "Companies", icon: "companies", tone: "violet" },
  ];
  return (
    <section className="overview" ref={node}>
      <div className="heading">
        <h2>Market overview</h2>
        <label className="period"><span className="hidden-text">Period</span>
          <select value={period} onChange={(e) => setPeriod(e.target.value)}>
            {PERIODS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </label>
      </div>
      {error && <p className="notice error" role="alert">{error}</p>}
      <div className={`stats${seen ? " seen" : ""}`} aria-busy={!data}>
        {cards ? cards.map((card) => (
          <article key={card.key} className={`stat ${card.tone}`}>
            <span className="badge"><Icon name={card.icon} /></span>
            <h3>{card.name}</h3>
            <p className="big"><Count value={data[card.key]} start={seen} /></p>
            <Spark key={period} series={data.series} field={card.key} name={card.name} />
          </article>
        )) : !error && [1, 2, 3].map((i) => <div key={i} className="stat waiting-card" />)}
        <article className={`stat mint match${match.share === undefined ? " none" : ""}`}>
          <span className="badge"><Icon name="faculty" /></span>
          <h3>{match.title}</h3>
          {match.share === undefined ? (
            <p className="no-line">{match.text} {match.href && <a href={match.href}>{match.action}</a>}</p>
          ) : (
            <>
              <p className="big"><Count value={Math.round(match.share * 100)} start={seen} unit="%" /></p>
              <p className="no-line">{match.text}</p>
              <Ring share={match.share} start={seen} />
            </>
          )}
        </article>
      </div>
      {data && (
        <p className="small">{period === "all"
          ? `The lines add up the ${data.with_date} offers that have a publication date. The other ${data.total - data.with_date} have none.`
          : `Only the ${data.with_date} offers with a publication date can be placed in a period, out of ${data.total}.`} Company names are read in the text of the offers.</p>
      )}
    </section>
  );
}
