import { useEffect, useRef, useState } from "react";
import { MOODS } from "./animations.js";
import Mappy from "./MappyCharacter.jsx";

/** Mappy in 3D: he floats, blinks and looks around. mood: a word of animations.js. side: where he points, 1 right or -1 left. */
export default function MappyLive({ mood = "idle", side = 1, size = 9 }) {
  const canvas = useRef(null);
  const companion = useRef(null);
  const [ready, setReady] = useState(false);
  const { live, pose, dots, sparkles } = MOODS[mood];

  useEffect(() => {
    let gone = false;
    let visible = true;
    let watch;
    const follow = () => companion.current?.play(visible && !document.hidden);
    import("../scene/companion.js").then(({ createCompanion }) => {
      if (gone) return;
      companion.current = createCompanion(canvas.current, { still: matchMedia("(prefers-reduced-motion: reduce)").matches });
      watch = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; follow(); });
      watch.observe(canvas.current);
      document.addEventListener("visibilitychange", follow);
      setReady(true);
    }).catch(() => { /* no 3D on this computer: the image stays */ });
    return () => {
      gone = true;
      watch?.disconnect();
      document.removeEventListener("visibilitychange", follow);
      companion.current?.dispose();
      companion.current = null;
    };
  }, []);
  useEffect(() => { companion.current?.setMood(live, side); }, [live, side, ready]);

  return (
    <div className={`mappy-live${ready ? " ready" : ""}`} style={{ "--mappy": `${size}rem` }} aria-hidden="true">
      <canvas ref={canvas} />
      {!ready && <Mappy pose={pose} size={size * 0.86} />}
      {dots && <span className="dots"><i /><i /><i /></span>}
      {sparkles && <span className="sparkles">{Array.from({ length: 10 }, (_, i) => <i key={i} style={{ "--turn": `${i * 36}deg`, "--late": `${(i % 3) * 0.12}s` }} />)}</span>}
    </div>
  );
}
