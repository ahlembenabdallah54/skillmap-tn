import { useState } from "react";
import Kimo from "./Kimo.jsx";
import Modal from "./Modal.jsx";

/** onLeave closes the session on the server. Until it succeeds, the user stays logged in. */
export default function LogoutDialog({ onStay, onLeave }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function leave() {
    setBusy(true);
    setError("");
    try {
      await onLeave();
    } catch (e) {
      setError(`${e.message} You are still logged in.`);
      setBusy(false);
    }
  }
  return (
    <Modal title="Leaving so soon?" onClose={onStay} locked={busy} className="goodbye">
      <Kimo pose="concerned" size={9} />
      <p>Are you sure you want to log out of SkillMap TN?</p>
      {error && <p className="notice error" role="alert">{error}</p>}
      <div className="modal-actions pair-actions">
        <button type="button" className="button second" disabled={busy} onClick={onStay} autoFocus>Stay logged in</button>
        <button type="button" className="button danger" disabled={busy} onClick={leave}>{busy ? <><span className="spinner" />Logging out…</> : "Yes, log me out"}</button>
      </div>
    </Modal>
  );
}
