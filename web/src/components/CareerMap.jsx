import { useEffect, useMemo, useRef } from "react";
import { calm, lengthAt, travel } from "../mappy/MetroPathAnimator.js";
import { HUB_X, isShared, layoutOf, linesOf, SIGN, WIDTH } from "../network.js";
import { colourOf } from "../world.js";
import guiding from "../assets/mappy-guiding.webp";
import welcome from "../assets/mappy-welcome.webp";

const BODY = { width: 56, height: 62 };
const WORDS = { known: "you know it", next: "recommended next", missing: "missing from your profile" };

/** A place is { field, skill } for a station, { field } for a destination, or {} for the central station. */
export const samePlace = (a, b) => a.field === b.field && a.skill === b.skill;

/**
 * Map of the job fields that can be explored. Mappy travels to `place`, along the rails.
 * stateOf(skill): "known", "next", "missing" or null when nothing is known about the visitor.
 */
export default function CareerMap({ network, place, stateOf = () => null, onPlace, onArrive }) {
  const { height, middle, lines } = useMemo(() => layoutOf(network), [network]);
  const paths = useRef({});
  const body = useRef(null);
  const trail = useRef(null);
  const scroller = useRef(null);
  const where = useRef({ field: lines[0].item.name, length: 0, lift: -24 - BODY.height });

  // His feet are on the side of the rail without the name of the station
  const liftOf = (target) => {
    if (!target.field) return -24 - BODY.height;
    if (!target.skill) return -30 - BODY.height;
    return lines.find((line) => line.item.name === target.field)?.stops.find((stop) => stop.skill === target.skill)?.above ? 13 : -13 - BODY.height;
  };

  useEffect(() => {
    const now = where.current;
    const line = lines.find((item) => item.item.name === place.field);
    const path = paths.current[place.field ?? now.field];
    const stop = line?.stops.find((item) => item.skill === place.skill);
    const goal = !line ? 0 : lengthAt(path, stop ? stop.x : SIGN.x + SIGN.width / 2 - 60);
    const legs = !line || now.field === place.field ? [{ field: now.field, path: paths.current[now.field], from: now.length, to: goal }]
      : [{ field: now.field, path: paths.current[now.field], from: now.length, to: 0 }, { field: place.field, path, from: 0, to: goal }];
    const [from, to] = [now.lift, liftOf(place)];

    return travel(legs, {
      onMove({ x, y, progress, leg, length, trail: points }) {
        const lift = from + (to - from) * progress;
        where.current = { field: leg.field, length, lift };
        body.current.setAttribute("transform", `translate(${x - BODY.width / 2} ${y + lift})`);
        trail.current.setAttribute("points", points);
      },
      onEnd() {
        const view = scroller.current;
        const x = (Number(body.current.getAttribute("transform").match(/[-\d.]+/)[0]) / WIDTH) * view.scrollWidth;
        if (view.scrollWidth > view.clientWidth) view.scrollTo({ left: x - view.clientWidth / 2, behavior: calm() ? "auto" : "smooth" });
        onArrive?.(place);
      },
    });
  }, [place, lines]);

  const press = (target) => ({
    role: "button", tabIndex: 0, "aria-pressed": samePlace(place, target),
    onClick: () => onPlace(target),
    onKeyDown: (event) => {
      if (event.key !== "Enter" && event.key !== " ") return;
      event.preventDefault();
      onPlace(target);
    },
  });
  const twins = place.skill ? lines.flatMap((line) => line.stops.filter((stop) => stop.skill === place.skill).map((stop) => ({ x: stop.x, y: line.y, field: line.item.name }))) : [];
  const chosen = twins.find((twin) => twin.field === place.field);
  const ordered = [...lines].sort((a, b) => (a.item.name === place.field) - (b.item.name === place.field));

  return (
    <div className="scroll career-map" ref={scroller}>
      <svg className={`network explore${place.field ? " focused" : ""}`} viewBox={`0 0 ${WIDTH} ${height}`} role="group" aria-label="Map of the job fields">
        {/* All the rails first, then the stations: no line covers a name */}
        {ordered.map(({ item, path }) => (
          <g key={item.name} className={`line${item.name === place.field ? " chosen" : ""}`} style={{ "--line": colourOf(item.name) }}>
            <path className="rail" d={path} ref={(node) => { paths.current[item.name] = node; }} />
          </g>
        ))}
        {lines.map(({ item, y, stops }) => (
          <g key={item.name} className={`line${item.name === place.field ? " chosen" : ""}`} style={{ "--line": colourOf(item.name) }}>
            {stops.map(({ skill, x, above }) => {
              const state = stateOf(skill);
              const shared = isShared(network, skill);
              return (
                <g key={skill} className={`stop-on ${state ?? ""}${place.skill === skill && place.field === item.name ? " here" : ""}`}
                  {...press({ field: item.name, skill })} aria-label={`${skill}, ${item.name} line${state ? `, ${WORDS[state]}` : ""}${shared ? ", shared by several careers" : ""}`}>
                  <circle className="touch" cx={x} cy={y} r="27" />
                  {shared && <circle className="shared-ring" cx={x} cy={y} r="16" />}
                  <circle className="dot-stop" cx={x} cy={y} r="10" />
                  <text x={x} y={above ? y - 24 : y + 36} textAnchor="middle">{skill}</text>
                </g>
              );
            })}
            <g className="end" {...press({ field: item.name })} aria-label={`${item.name}, destination of this line`}>
              <rect x={SIGN.x} y={y - 27} width={SIGN.width} height="54" rx="10" />
              {linesOf(item.name).map((text, i, all) => (
                <text key={text} x={SIGN.x + SIGN.width / 2} y={y + 6 + (i - (all.length - 1) / 2) * 20} textAnchor="middle">{text}</text>
              ))}
            </g>
          </g>
        ))}
        {chosen && twins.filter((twin) => twin !== chosen).map((twin) => {
          const side = Math.max(chosen.x, twin.x) + 46;
          return <path key={twin.field} className="link" d={`M${chosen.x} ${chosen.y}C${side} ${chosen.y} ${side} ${twin.y} ${twin.x} ${twin.y}`} />;
        })}
        <g className={`hub ${stateOf(network.hub) ?? ""}${place.field ? "" : " here"}`} {...press({})} aria-label={`${network.hub}, central station`}>
          <circle cx={HUB_X} cy={middle} r="23" />
          <text x={HUB_X - 4} y={middle + 52} textAnchor="middle">{network.hub}</text>
        </g>
        <polyline className="light-trail" ref={trail} points="" />
        <g className="explorer" ref={body}><image href={place.field ? guiding : welcome} width={BODY.width} height={BODY.height} /></g>
      </svg>
    </div>
  );
}
