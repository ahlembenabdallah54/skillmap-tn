import { useEffect, useRef, useState } from "react";

/** Button that opens a small panel. It closes with Escape, with a click elsewhere or after a choice. */
export default function Dropdown({ label, className = "", button, onOpen, children }) {
  const [open, setOpen] = useState(false);
  const root = useRef(null);

  useEffect(() => {
    if (!open) return;
    const outside = (event) => { if (!root.current?.contains(event.target)) setOpen(false); };
    const escape = (event) => {
      if (event.key !== "Escape") return;
      setOpen(false);
      root.current?.querySelector("button").focus();
    };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);

  return (
    <div className={`dropdown ${className}`} ref={root}>
      <button type="button" aria-label={label} aria-expanded={open} onClick={() => { setOpen(!open); if (!open) onOpen?.(); }}>{button}</button>
      {open && <div className="menu" onClick={(event) => { if (event.target.closest("a, button")) setOpen(false); }}>{children}</div>}
    </div>
  );
}
