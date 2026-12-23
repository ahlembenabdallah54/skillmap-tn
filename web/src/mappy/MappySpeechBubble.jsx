import Icon from "../components/Icon.jsx";
import MappyLive from "./MappyLive.jsx";
import { useMappy } from "./MappyContext.jsx";

/** Mappy beside his words. He never covers the page: he has his own place in it, and he can be sent away. */
export default function MappyDock({ mood, side, title, children, actions, className = "" }) {
  const { quiet, setQuiet } = useMappy();
  if (quiet) {
    return (
      <button type="button" className="mappy-call" onClick={() => setQuiet(false)}>
        <span className="mappy-face" aria-hidden="true" />Ask Mappy
      </button>
    );
  }
  return (
    <section className={`mappy-dock ${className}`} aria-label="Mappy">
      <MappyLive mood={mood} side={side} size={8.6} />
      <div className="dock-bubble">
        <button type="button" className="round dock-close" aria-label="Minimize Mappy" title="Minimize Mappy" onClick={() => setQuiet(true)}><Icon name="less" /></button>
        <div aria-live="polite">
          {title && <strong className="dock-title">{title}</strong>}
          {children}
        </div>
        {actions && <div className="dock-actions">{actions}</div>}
      </div>
    </section>
  );
}
