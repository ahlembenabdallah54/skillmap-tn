import { useState } from "react";
import MappyLive from "../mappy/MappyLive.jsx";
import Modal from "./Modal.jsx";

/** onLeave closes the session on the server. Until it succeeds, the user stays logged in. */
export default function LogoutDialog({ onStay, onLeave }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [bye, setBye] = useState(false);

  async function leave() {
    setBusy(true);
    setError("");
    try {
      await onLeave(() => {
        setBye(true);
        return new Promise((done) => { setTimeout(done, 1500); });
      });
    } catch (e) {
      setError(`${e.message} You are still logged in.`);
      setBusy(false);
    }
  }
  return (
    <Modal title={bye ? "Goodbye, see you soon!" : "Leaving so soon?"} onClose={onStay} locked={busy} className="goodbye">
      <MappyLive mood={bye ? "goodbye" : "sorry"} size={9.5} />
      <p>{bye ? "You are logged out." : "Are you sure you want to log out of SkillMap TN?"}</p>
      {error && <p className="notice error" role="alert">{error}</p>}
      {!bye && <div className="modal-actions pair-actions">
        <button type="button" className="button second" disabled={busy} onClick={onStay} autoFocus>Stay logged in</button>
        <button type="button" className="button danger" disabled={busy} onClick={leave}>{busy ? <><span className="spinner" />Logging out…</> : "Yes, log me out"}</button>
      </div>}
    </Modal>
  );
}
