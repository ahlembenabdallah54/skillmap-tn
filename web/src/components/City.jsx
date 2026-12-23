import { useEffect, useRef, useState } from "react";
import { openPage } from "../access.js";
import { cityOf } from "../world.js";
import Icon from "./Icon.jsx";
import Mappy from "../mappy/MappyCharacter.jsx";
import { useMappy } from "../mappy/MappyContext.jsx";

/** The building of each profession. The numbers and the skills come from the offers. */
const ADDRESS = {
  "Data Scientist": "dome-amber",
  "Machine Learning Engineer": "dome-blue",
  "Software Developer": "tower",
  "Cybersecurity Analyst": "gate",
  "DevOps / Cloud Engineer": "spire",
  "Data Engineer": "library",
  "Data Analyst": "garden",
  "Mobile Developer": "lab",
  "Embedded & IoT Engineer": "works",
  "Network & Systems Engineer": "station",
};
const CARD = { width: 232, height: 116 };
const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
// Phones and small computers get a simpler drawing; city.js also simplifies by itself when it is slow
const modest = () => (navigator.hardwareConcurrency ?? 8) <= 4 && matchMedia("(pointer: coarse)").matches;

export const radarLink = (role) => `#radar/${encodeURIComponent(role)}`;

/**
 * Floating city in 3D. Each building opens a profession in the Career Radar, the school opens `school`.
 * school: { title, text, href }; messages: what Mappy says, one at a time.
 * onAsk: reserved for an assistant. When it is given, a click on Mappy calls it instead of showing a message.
 */
export default function City({ theme, roles, school, messages, onAsk }) {
  const { quiet, setQuiet } = useMappy();
  const canvas = useRef(null);
  const city = useRef(null);
  const nodes = useRef({});
  const touched = useRef(null);                      // building shown when the finger came down
  const [state, setState] = useState("loading");     // loading, ready or image (no 3D on this computer)
  const [active, setActive] = useState("dome-amber");
  const [said, setSaid] = useState({ index: -1, shown: false });

  const doors = [
    ...roles.filter((role) => ADDRESS[role.name]).map((role) => ({ id: ADDRESS[role.name], title: role.name, href: radarLink(role.name),
      text: role.specific ? `${role.offers} offers` : `${role.offers} offers in the field`, skills: role.skills })),
    { id: "school", skills: [], ...school },
  ];
  const door = doors.find((item) => item.id === active) ?? doors[0];
  const live = useRef({});
  live.current = { doors, active, messages, onAsk, quiet };

  const speak = () => setSaid((current) => ({ index: (current.index + 1) % live.current.messages.length, shown: true }));

  useEffect(() => {
    let gone = false;
    const act = {
      hover: (id) => { if (id && live.current.doors.some((item) => item.id === id)) setActive(id); },
      pick: (id, pointer) => {
        const target = live.current.doors.find((item) => item.id === id);
        if (!target) return;
        // On a touch screen, the first touch shows the card
        if (pointer !== "mouse" && live.current.active !== id) setActive(id);
        else openPage(target.href);
      },
      mappy: (pressed) => {
        if (pressed && live.current.onAsk) live.current.onAsk();
        else if (pressed || !live.current.quiet) speak();
      },
      frame: ({ marks, mappy, width, height }) => {
        const { card, line, bubble } = nodes.current;
        marks.forEach(([id, x, y]) => {
          const mark = nodes.current[id];
          if (mark) mark.style.transform = `translate(${x}px, ${y}px)`;
          if (id !== live.current.active || !card || width < 600) return;
          const right = x > width * 0.5;
          const left = right ? Math.min(x + 64, width - CARD.width - 8) : Math.max(x - CARD.width - 60, 34);
          const top = Math.max(18, Math.min(y - CARD.height * 0.8, height - CARD.height - 20));
          card.style.transform = `translate(${left}px, ${top}px)`;
          const [edge, middle] = [right ? left : left + CARD.width, top + CARD.height * 0.4];
          const bend = Math.abs(edge - x) > 50 ? `L${edge + (right ? -26 : 26)} ${middle}` : "";
          line.setAttribute("d", `M${x} ${y}${bend}L${edge} ${middle}`);
        });
        if (bubble) bubble.style.transform = `translate(${Math.max(4, Math.min(mappy[0] - 40, width - 260))}px, calc(${mappy[1]}px - 100%))`;
      },
    };
    let watch;
    let visible = true;
    const follow = () => city.current?.play(visible && !document.hidden);
    import("../scene/city.js").then(({ createCity }) => {
      if (gone) return;
      city.current = createCity(canvas.current, { dark: document.documentElement.dataset.theme === "dark", still: calm(), light: modest(),
        onHover: act.hover, onPick: act.pick, onMappy: act.mappy, onFrame: act.frame });
      city.current.setActive(live.current.active);
      watch = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; follow(); });
      watch.observe(canvas.current);
      document.addEventListener("visibilitychange", follow);
      setState("ready");
    }).catch(() => { if (!gone) setState("image"); });
    return () => {
      gone = true;
      watch?.disconnect();
      document.removeEventListener("visibilitychange", follow);
      city.current?.dispose();
      city.current = null;
    };
  }, []);

  useEffect(() => { city.current?.setDark(theme === "dark"); }, [theme, state]);
  useEffect(() => { city.current?.setActive(active); }, [active, state, roles]);
  // He introduces himself once, when the city is there
  useEffect(() => {
    if (state !== "ready" || live.current.quiet) return undefined;
    const timer = setTimeout(speak, 900);
    return () => clearTimeout(timer);
  }, [state]);
  useEffect(() => {
    if (!said.shown) return;
    const timer = setTimeout(() => setSaid((current) => ({ ...current, shown: false })), 7000);
    return () => clearTimeout(timer);
  }, [said]);

  const card = (
    <a className="door" href={door.href} ref={(node) => { nodes.current.card = node; }}>
      <strong>{door.title}<Icon name="open" /></strong>
      <span>{door.text}</span>
      {door.skills.length > 0 && <span className="skills">{door.skills.slice(0, 2).map((skill) => <em key={skill}>{skill}</em>)}</span>}
    </a>
  );

  if (state === "image") {
    return (
      <div className="stage flat">
        <img src={cityOf(theme)} alt="" width="1700" height="1056" />
        <Mappy pose="welcome" size={11} bubble="top">{messages[0]}</Mappy>
        {card}
      </div>
    );
  }
  return (
    <div className={`stage ${state}`}>
      <div className="view">
        <canvas ref={canvas} aria-hidden="true" />
        <svg className="thread" aria-hidden="true"><path ref={(node) => { nodes.current.line = node; }} /></svg>
        <ul className="marks">
          {doors.map((item) => (
            <li key={item.id} ref={(node) => { nodes.current[item.id] = node; }}>
              <a href={item.href} className={item.id === active ? "on" : ""} aria-label={`${item.title}, ${item.text}`}
                onPointerDown={() => { touched.current = active; }} onFocus={() => setActive(item.id)} onPointerEnter={(event) => { if (event.pointerType === "mouse") setActive(item.id); }}
                onClick={(event) => { if (event.nativeEvent.pointerType === "touch" && item.id !== touched.current) { event.preventDefault(); setActive(item.id); } }} />
            </li>
          ))}
        </ul>
        <div className="says" ref={(node) => { nodes.current.bubble = node; }} aria-live="polite">
          {said.shown && (
            <p className="speech">{messages[said.index % messages.length]}
              <button type="button" className="hush" title={quiet ? "Let Mappy speak" : "Mute Mappy"} aria-label={quiet ? "Let Mappy speak" : "Mute Mappy"}
                onClick={() => { setQuiet(!quiet); if (!quiet) setSaid((now) => ({ ...now, shown: false })); }}><Icon name={quiet ? "bell" : "mute"} /></button></p>
          )}
        </div>
        <button type="button" className="ask" onClick={() => (onAsk ? onAsk() : speak())}>Ask Mappy</button>
      </div>
      {card}
    </div>
  );
}
