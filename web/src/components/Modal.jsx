import { useEffect, useRef } from "react";
import Icon from "./Icon.jsx";

/**
 * Window over the page. The browser keeps the keyboard inside it and closes it with Escape.
 * onClose is also called by the close button and by a click outside. locked: an action is running, it stays open.
 */
export default function Modal({ title, onClose, locked = false, className = "", children }) {
  const dialog = useRef(null);
  const pressed = useRef(false);                   // the click began outside, not while selecting text

  useEffect(() => {
    const node = dialog.current;
    const before = document.activeElement;
    node.showModal();
    return () => {
      node.close();
      // The button of a closed menu no longer exists: its menu takes the focus
      (before?.isConnected && before !== document.body ? before : document.querySelector(".who > button"))?.focus();
    };
  }, []);
  const close = () => { if (!locked) onClose(); };

  return (
    <dialog ref={dialog} className={`modal ${className}`} aria-labelledby="modal-title"
      onCancel={(event) => { event.preventDefault(); close(); }}
      onPointerDown={(event) => { pressed.current = event.target === dialog.current; }}
      onClick={(event) => { if (pressed.current && event.target === dialog.current) close(); }}>
      <div className="modal-card">
        <button type="button" className="round modal-close" aria-label="Close" disabled={locked} onClick={close}><Icon name="close" /></button>
        <h2 id="modal-title">{title}</h2>
        {children}
      </div>
    </dialog>
  );
}
