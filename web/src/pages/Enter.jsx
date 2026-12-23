import { useEffect, useRef, useState } from "react";
import { createAccount, logIn } from "../api.js";
import GateScene from "../components/GateScene.jsx";
import Icon from "../components/Icon.jsx";
import Mappy from "../mappy/MappyCharacter.jsx";
import Modal from "../components/Modal.jsx";

const TEXTS = {
  login: { badge: "Your career adventure continues", hello: "Welcome back,",
    promise: "Discover your potential, track your progress and build the skills your future career demands.",
    title: "Log in to SkillMap", subtitle: "Continue your journey toward your dream career.", action: "Log in", busy: "Logging in…" },
  register: { badge: "Your career adventure starts here", hello: "Nice to meet you,",
    promise: "Scan your skills, draw your route from real internship offers and follow it at your own pace.",
    title: "Create your account", subtitle: "It is free, and we never ask for your name or email.", action: "Create my account", busy: "Creating your account…" },
};

/** Problems found before asking the server. */
function check({ username, password, again }, creating) {
  const errors = {};
  if (!username) errors.username = creating ? "Choose a username." : "Enter your username.";
  else if (creating && !/^[A-Za-z0-9._-]{3,30}$/.test(username)) errors.username = "Use 3 to 30 letters, digits, dots, dashes or underscores, without spaces.";
  if (!password) errors.password = creating ? "Choose a password." : "Enter your password.";
  else if (creating && password.length < 8) errors.password = "Use at least 8 characters.";
  else if (creating && username && password.toLowerCase().includes(username.toLowerCase())) errors.password = "The password must not contain your username.";
  if (creating && !errors.password && password !== again) errors.again = "The two passwords are different.";
  return errors;
}

function Field({ name, label, icon, error, hint, onEdit, children, ...input }) {
  const about = [error && `${name}-error`, hint && `${name}-hint`].filter(Boolean).join(" ") || undefined;
  return (
    <div className={`entry${error ? " wrong" : ""}`}>
      <label htmlFor={name}>{label}</label>
      <div className="entry-box">
        <Icon name={icon} />
        <input id={name} name={name} aria-invalid={Boolean(error)} aria-describedby={about} aria-required="true" onInput={onEdit} {...input} />
        {children}
      </div>
      {error && <p className="entry-error" id={`${name}-error`}>{error}</p>}
      {hint && <p className="entry-hint" id={`${name}-hint`}>{hint}</p>}
    </div>
  );
}

/** Log in and registration. onEnter(user) opens the destination. */
export default function Enter({ creating, wanted, theme, ended, onEnter }) {
  const words = TEXTS[creating ? "register" : "login"];
  const [errors, setErrors] = useState({});
  const [refusal, setRefusal] = useState("");
  const [busy, setBusy] = useState(false);
  const [shown, setShown] = useState(false);        // password in clear
  const [near, setNear] = useState(null);           // part of the form in use: "username" or "password"
  const [result, setResult] = useState(null);       // "sad" or "cheer"
  const [gaze, setGaze] = useState(null);
  const [helping, setHelping] = useState(false);
  const sending = useRef(false);
  const message = useRef(null);
  const suffix = wanted ? `/${wanted}` : "";

  useEffect(() => {
    if (result !== "sad") return;
    const timer = setTimeout(() => setResult(null), 2800);
    return () => clearTimeout(timer);
  }, [result]);
  useEffect(() => { if (refusal) message.current?.focus(); }, [refusal]);

  // Only the length of the username moves his eyes. Nothing about the password is read here.
  const follow = (event) => setGaze({ element: event.target, along: Math.min(0.85, 0.12 + event.target.value.length * 0.028) });
  const edit = (name) => () => setErrors((current) => (current[name] ? { ...current, [name]: undefined } : current));
  const secret = {
    onFocus: () => setNear("password"),
    onBlur: (event) => { if (!event.currentTarget.contains(event.relatedTarget)) setNear(null); },
  };

  async function submit(event) {
    event.preventDefault();
    if (sending.current) return;
    const form = event.currentTarget;
    const data = new FormData(form);
    const [username, password] = [data.get("username").trim(), data.get("password")];
    const found = check({ username, password, again: data.get("again") }, creating);
    setErrors(found);
    setRefusal("");
    const first = ["username", "password", "again"].find((name) => found[name]);
    if (first) {
      form.elements[first].focus();
      return;
    }
    sending.current = true;
    setBusy(true);
    try {
      const user = await (creating ? createAccount(username, password) : logIn(username, password, data.get("remember") === "on"));
      setResult("cheer");
      await new Promise((done) => { setTimeout(done, 1100); });
      onEnter(user);
    } catch (e) {
      setResult("sad");
      setRefusal(e.message);
      setBusy(false);
      sending.current = false;
    }
  }

  const eye = (
    <button type="button" className="eye" aria-pressed={shown} aria-label={shown ? "Hide the password" : "Show the password"} onClick={() => setShown(!shown)}>
      <Icon name={shown ? "hidden" : "visible"} />
    </button>
  );
  const kind = shown ? "text" : "password";

  return (
    <main className={`gate${result === "cheer" ? " leaving" : ""}`} tabIndex={-1}>
      <section className="gate-side">
        <div className="gate-text">
          <p className="gate-badge"><Icon name="star" />{words.badge}</p>
          <h1><span>{words.hello}</span> <em>Explorer.</em></h1>
          <p className="promise">{words.promise}</p>
        </div>
        <GateScene theme={theme} mood={result ?? (near === "password" || shown ? "shy" : "idle")} gaze={near === "username" ? gaze : null} />
      </section>

      <section className="gate-form">
        <div className="gate-card">
          <svg className="gate-logo" viewBox="0 0 34 32" aria-hidden="true"><path d="M5 24h6l9-14h3" /><circle cx="27" cy="10" r="5" /></svg>
          <h2>{words.title}</h2>
          <p className="gate-subtitle">{words.subtitle}</p>
          {ended && !refusal && <p className="notice warning" role="status">Your session has ended. Log in again to continue.</p>}
          {refusal && <p className="notice error" role="alert" ref={message} tabIndex={-1}>{refusal}</p>}

          <form key={String(creating)} method="post" noValidate onSubmit={submit}>
            <div onFocus={(event) => { setNear("username"); follow(event); }} onBlur={() => setNear(null)} onInput={follow}>
              <Field name="username" label="Username" icon="user" placeholder={creating ? "Choose a username" : "Enter your username"} autoComplete="username"
                autoCapitalize="none" spellCheck={false} maxLength={30} error={errors.username} onEdit={edit("username")}
                hint={creating && "3 to 30 letters or digits. You do not have to use your real name."} />
            </div>
            <div {...secret}>
              <Field name="password" label="Password" icon="lock" type={kind} placeholder={creating ? "Choose a password" : "Enter your password"} maxLength={128}
                autoComplete={creating ? "new-password" : "current-password"} error={errors.password} onEdit={edit("password")}
                hint={creating && "At least 8 characters. A short sentence works well."}>{eye}</Field>
            </div>
            {creating ? (
              <div {...secret}>
                <Field name="again" label="Same password again" icon="lock" type={kind} placeholder="Type it once more" maxLength={128}
                  autoComplete="new-password" error={errors.again} onEdit={edit("again")} />
              </div>
            ) : (
              <div className="gate-options">
                <label title="Without it, you are logged out when you close the browser"><input type="checkbox" name="remember" defaultChecked />Remember me</label>
                <button type="button" className="quiet" onClick={() => setHelping(true)}>Forgot password?</button>
              </div>
            )}
            <button className="button gate-go" disabled={busy}>
              {result === "cheer" ? <><Icon name="check" />Welcome!</> : busy ? <><span className="spinner" />{words.busy}</> : <>{words.action}<Icon name="go" /></>}
            </button>
          </form>

          {creating && <p className="small">We store your username, your protected password, the routes you save and the skills you learn. You can delete everything at any time.</p>}
          <p className="gate-other">{creating ? "Already have an account?" : "Don't have an account?"}{" "}
            <a href={creating ? `#login${suffix}` : `#register${suffix}`}>{creating ? "Log in" : "Create an account"}</a></p>
          <a className="gate-back" href="#home"><Icon name="back" />Back to homepage</a>
        </div>
      </section>

      {helping && (
        <Modal title="Forgot your password?" onClose={() => setHelping(false)}>
          <Mappy pose="guiding" size={8.5} />
          <p>We do not have your email, so we cannot send you a link. An administrator can help you:</p>
          <ol className="steps">
            <li>Ask an administrator of SkillMap TN for a temporary password, and give your username.</li>
            <li>Log in with it.</li>
            <li>Choose your own new password. Your routes and your progress stay in place.</li>
          </ol>
          <div className="modal-actions"><button type="button" className="button" onClick={() => setHelping(false)}>I understand</button></div>
        </Modal>
      )}
    </main>
  );
}
