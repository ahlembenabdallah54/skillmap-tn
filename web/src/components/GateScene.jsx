import { useEffect, useRef, useState } from "react";
import Icon from "./Icon.jsx";
import Mappy from "../mappy/MappyCharacter.jsx";

const SKILLS = [["Python", "code"], ["SQL", "database"], ["AI", "brain"], ["Cloud", "cloud"], ["Development", "terminal"]];
const POSES = { idle: "welcome", shy: "welcome", sad: "concerned", cheer: "celebrating" };   // when there is no 3D
const asks = (query) => matchMedia(query).matches;

/**
 * Mappy on his island. mood: idle, shy (hands on his eyes), sad or cheer.
 * gaze: { element, along } to look at, or null. It never receives what is typed.
 */
export default function GateScene({ theme, mood, gaze }) {
  const root = useRef(null);
  const canvas = useRef(null);
  const scene = useRef(null);
  const [state, setState] = useState("loading");

  useEffect(() => {
    let gone = false;
    let visible = true;
    let watch;
    const follow = () => scene.current?.play(visible && !document.hidden);
    const drift = (event) => {
      root.current?.style.setProperty("--px", ((event.clientX / window.innerWidth) * 2 - 1).toFixed(3));
      root.current?.style.setProperty("--py", ((event.clientY / window.innerHeight) * 2 - 1).toFixed(3));
    };
    const still = asks("(prefers-reduced-motion: reduce)");
    import("../scene/gate.js").then(({ createGate }) => {
      if (gone) return;
      scene.current = createGate(canvas.current, { dark: document.documentElement.dataset.theme === "dark", still,
        light: (navigator.hardwareConcurrency ?? 8) <= 4 && asks("(pointer: coarse)"), compact: asks("(max-width: 1000px)") });
      watch = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; follow(); });
      watch.observe(canvas.current);
      document.addEventListener("visibilitychange", follow);
      if (!still) window.addEventListener("pointermove", drift, { passive: true });
      setState("ready");
    }).catch(() => { if (!gone) setState("image"); });
    return () => {
      gone = true;
      watch?.disconnect();
      document.removeEventListener("visibilitychange", follow);
      window.removeEventListener("pointermove", drift);
      scene.current?.dispose();
      scene.current = null;
    };
  }, []);
  useEffect(() => { scene.current?.setDark(theme === "dark"); }, [theme, state]);
  useEffect(() => { scene.current?.setMood(mood); }, [mood, state]);
  useEffect(() => { scene.current?.lookAt(gaze?.element, gaze?.along); }, [gaze, state]);

  return (
    <div className={`gate-scene ${state}`} ref={root} aria-hidden="true">
      {state === "image" ? <Mappy pose={POSES[mood]} size={18} /> : <canvas ref={canvas} />}
      <ul className="orbit">{SKILLS.map(([name, icon]) => <li key={name}><span><Icon name={icon} />{name}</span></li>)}</ul>
    </div>
  );
}
