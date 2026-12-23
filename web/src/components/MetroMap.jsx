import { useLayoutEffect, useRef, useState } from "react";
import { stateOf, weeksOf } from "../journey.js";
import { cityOf, islandOf, planetOf } from "../world.js";
import Icon from "./Icon.jsx";
import Kimo from "./Kimo.jsx";

const PAD = 0.66;                       // height of the landing pad in the island images
const columnsFor = (width) => (width >= 1080 ? 5 : width >= 820 ? 4 : width >= 560 ? 3 : 2);

/** Position of `count` stops on a line that turns at the end of each row. */
function layout(count, width) {
  const columns = Math.min(columnsFor(width), count);
  const cell = width / columns;
  const size = Math.min(cell * 1.02, 250);
  const row = size * 1.12 + 34;
  const stops = Array.from({ length: count }, (_, i) => {
    const line = Math.floor(i / columns);
    const step = i % columns;
    const column = line % 2 ? columns - 1 - step : step;
    const wave = [0, 26, -6, 30, 8][i % 5];             // the islands float at different heights
    // A planet alone on the last row goes in the middle
    const alone = i === count - 1 && step === 0 && line > 0;
    return { x: alone ? width / 2 : (column + 0.5) * cell, y: line * row + size * PAD + 14 + wave, line };
  });
  return { stops, size, cell, height: Math.max(...stops.map((stop) => stop.y)) + 88 };
}

/** Curve from one stop to the next. */
function curve(from, to, cell) {
  if (from.line !== to.line) {
    const out = (from.line % 2 ? -1 : 1) * cell * 0.62;
    return `C${from.x + out} ${from.y} ${from.x + out} ${to.y} ${to.x} ${to.y}`;
  }
  const half = (to.x - from.x) / 2;
  return `C${from.x + half} ${from.y} ${to.x - half} ${to.y} ${to.x} ${to.y}`;
}

/**
 * The roadmap of the agents, drawn as a metro line between islands.
 * Works for any number of steps: one stop per step, between the city and the planet of the role.
 */
export default function MetroMap({ roadmap, learned, current, role, field, known, types, theme, selected, onSelect }) {
  const frame = useRef(null);
  const [width, setWidth] = useState(0);

  useLayoutEffect(() => {
    const measure = () => setWidth(frame.current.clientWidth);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(frame.current);
    return () => observer.disconnect();
  }, []);

  const { stops, size, cell, height } = layout(roadmap.length + 2, Math.max(width, 280));
  const place = (stop, scale = 1) => ({ left: stop.x, top: stop.y, "--size": `${size * scale}px` });
  const pieces = stops.slice(1).map((stop, i) => `M${stops[i].x} ${stops[i].y}${curve(stops[i], stop, cell)}`);
  const states = roadmap.map((step) => stateOf(step, learned, current));
  // A section is open when both of its ends are reached: the city and the learned skills always are
  const reached = [true, ...states.map((state) => state === "completed"), !current && roadmap.length > 0];
  const home = stops[0];
  const end = stops.at(-1);

  return (
    <div className="metro" ref={frame} style={{ height }}>
      {width > 0 && (
        <>
          <div className="place city" style={place(home, 1.2)}>
            <img src={cityOf(theme)} alt="" />
            <p className="plate"><strong>Home Base</strong><span>{known.length ? `You know ${known.join(", ")}` : "Your starting point"}</span></p>
          </div>
          <div className={`place planet ${current ? "" : "arrived"}`} style={place(end)}>
            <img src={planetOf(field)} alt="" />
            <p className="plate"><strong>{role}</strong><span>{current ? "Your destination" : "You have arrived"}</span></p>
          </div>
          {roadmap.map((step, i) => (
            <img key={step.skill} className={`island ${states[i]}`} style={place(stops[i + 1])} src={islandOf(step.skill, types).image} alt="" />
          ))}
          <svg className="rails" width={width} height={height} aria-hidden="true">
            {pieces.map((d, i) => <path key={i} className="bed" d={d} />)}
            {pieces.map((d, i) => <path key={i} className={reached[i] && reached[i + 1] ? "rail open" : reached[i] ? "rail next" : "rail"} d={d} />)}
          </svg>
          <span className="stop-mark start" style={place(home)} />
          <span className="stop-mark finish" style={place(end)}><Icon name="flag" /></span>
          <ol>
            {roadmap.map((step, i) => (
              <li key={step.skill}>
                <button type="button" className={`station ${states[i]}`} style={place(stops[i + 1])}
                  aria-pressed={selected === step.skill} onClick={() => onSelect(step.skill)}>
                  <span className="stop-mark">{states[i] === "completed" ? <Icon name="check" /> : i + 1}</span>
                  <span className="plate"><strong>{step.skill}</strong><span>{states[i] === "completed" ? "Learned" : weeksOf(step)}</span></span>
                </button>
              </li>
            ))}
          </ol>
          {current && (() => {
            const stop = stops[roadmap.indexOf(current) + 1];
            return <div className="traveller" style={place(stop)}><Kimo pose="guiding" size={size / 16 * 0.5} /></div>;
          })()}
        </>
      )}
    </div>
  );
}
