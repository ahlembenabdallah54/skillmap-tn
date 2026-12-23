import { PROMPTS } from "../access.js";
import Icon from "./Icon.jsx";
import MappyLive from "../mappy/MappyLive.jsx";
import Modal from "./Modal.jsx";

function Offer({ page, children }) {
  const { icon, text, benefits, staff } = PROMPTS[page];
  return (
    <>
      <div className="unlock-figure"><MappyLive mood="explain" size={8.5} /><span className="unlock-icon"><Icon name={icon} /><Icon name="lock" /></span></div>
      <p>{text}</p>
      <ul className="benefits">{benefits.map((item) => <li key={item}><Icon name="check" />{item}</li>)}</ul>
      <div className="modal-actions">
        <a className="button" href={`#login/${page}`}>Log in to continue<Icon name="go" /></a>
        {!staff && <a className="button second" href={`#register/${page}`}>Create a free account</a>}
        {children}
      </div>
    </>
  );
}

/** Prompt over the current page, when a visitor chooses a private feature. */
export function UnlockDialog({ page, onClose }) {
  return (
    <Modal title={PROMPTS[page].title} onClose={onClose} className="unlock">
      <Offer page={page}><button type="button" className="quiet" onClick={onClose}>Maybe later</button></Offer>
    </Modal>
  );
}

/** The same prompt as a page, for a visitor who typed the address. */
export function LockedPage({ page }) {
  return (
    <main className="page waiting" tabIndex={-1}>
      <div className="modal-card unlock locked-page">
        <h1>{PROMPTS[page].title}</h1>
        <Offer page={page}><a className="quiet" href="#home">Back to homepage</a></Offer>
      </div>
    </main>
  );
}
