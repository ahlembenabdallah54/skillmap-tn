import { useEffect, useRef, useState } from "react";
import Icon from "../components/Icon.jsx";
import { MOODS } from "../mappy/animations.js";
import Mappy from "../mappy/MappyCharacter.jsx";
import { skillIcon } from "../world.js";

const WORDS = { welcome: "Mappy says hello", listen: "Mappy is listening", think: "Mappy is thinking", joy: "New information noted", scan: "Scanning your profile",
  celebrate: "Your results are ready", encourage: "Mappy is here to help", idle: "Mappy is ready" };

/** Mappy in his laboratory. mood follows what really happens in the page. skills and learn are shown around him. */
export default function LabStage({ theme, mood, skills, learn, types }) {
  const canvas = useRef(null);
  const lab = useRef(null);
  const [state, setState] = useState("loading");
  const { live, pose, sparkles } = MOODS[mood];

  useEffect(() => {
    let gone = false;
    let visible = true;
    let watch;
    const follow = () => lab.current?.play(visible && !document.hidden);
    import("../scene/lab.js").then(({ createLab }) => {
      if (gone) return;
      lab.current = createLab(canvas.current, { dark: document.documentElement.dataset.theme === "dark", still: matchMedia("(prefers-reduced-motion: reduce)").matches,
        light: (navigator.hardwareConcurrency ?? 8) <= 4 && matchMedia("(pointer: coarse)").matches });
      // The page stays in memory when it is hidden: nothing is drawn then
      watch = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; follow(); });
      watch.observe(canvas.current);
      document.addEventListener("visibilitychange", follow);
      setState("ready");
    }).catch(() => { if (!gone) setState("image"); });
    return () => {
      gone = true;
      watch?.disconnect();
      document.removeEventListener("visibilitychange", follow);
      lab.current?.dispose();
      lab.current = null;
    };
  }, []);
  useEffect(() => { lab.current?.setDark(theme === "dark"); }, [theme, state]);
  useEffect(() => {
    lab.current?.setMood(live, -1);
    lab.current?.setScanning(mood === "scan");
  }, [live, mood, state]);

  const badges = [...skills.map((name) => ({ name, kind: "have" })), ...learn.map((name) => ({ name, kind: "learn" }))].slice(-6);
  return (
    <div className={`lab ${state}${mood === "scan" ? " scanning" : ""}`}>
      <div className="lab-view" aria-hidden="true">
        {state === "image" ? <Mappy pose={pose} size={17} /> : <canvas ref={canvas} />}
        {sparkles && <span className="sparkles">{Array.from({ length: 10 }, (_, i) => <i key={i} style={{ "--turn": `${i * 36}deg`, "--late": `${(i % 3) * 0.12}s` }} />)}</span>}
        <ul className="lab-badges">{badges.map(({ name, kind }, i) => <li key={name} className={kind} style={{ "--slot": i }}><Icon name={skillIcon(name, types)} />{name}</li>)}</ul>
      </div>
      <p className="lab-state" role="status"><i />{WORDS[mood]}</p>
    </div>
  );
}
