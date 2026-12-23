import { useState } from "react";
import { changePassword, createAccount, deleteAccount, logIn } from "../api.js";
import Kimo from "../components/Kimo.jsx";

const home = (user) => { window.location.hash = user.role === "student" ? "journey" : user.role; };

/** Form with one action, its error message and its busy state. */
function Form({ action, label, children }) {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    setBusy(true);
    setError("");
    try {
      await action(Object.fromEntries(new FormData(form)));
      form.reset();
    } catch (e) {
      setError(e.message);
    }
    setBusy(false);
  }

  return (
    <form className="fields" onSubmit={submit}>
      {children}
      {error && <p className="notice error" role="alert">{error}</p>}
      <button className="button" disabled={busy}>{label}</button>
    </form>
  );
}

function Field({ label, hint, ...input }) {
  return (
    <label>
      {label}
      <input required {...input} />
      {hint && <small>{hint}</small>}
    </label>
  );
}

const newPassword = { type: "password", minLength: 8, maxLength: 128, autoComplete: "new-password" };

function Enter({ onChange }) {
  const [creating, setCreating] = useState(false);

  async function enter({ username, password, again }) {
    if (creating && password !== again) throw new Error("The two passwords are different.");
    const user = await (creating ? createAccount : logIn)(username, password);
    onChange(user);
    if (!user.must_change) home(user);
  }

  return (
    <main className="gate" tabIndex={-1}>
      <div className="gate-sign sky">
        <h1>{creating ? "Start your own journey" : "Welcome back, Explorer"}</h1>
        <p>Beyond Your Skills. Save your routes, open stations and see how far you are from your destination.</p>
        <Kimo pose="welcome" size={17} />
      </div>
      <div className="gate-form">
        <h2>{creating ? "Create an account" : "Log in"}</h2>
        <Form key={creating} action={enter} label={creating ? "Create my account" : "Log in"}>
          <Field label="Username" name="username" autoComplete="username" minLength={creating ? 3 : undefined} maxLength={30}
            pattern={creating ? "[A-Za-z0-9._\\-]+" : undefined} title="Letters, digits, dots, dashes and underscores"
            hint={creating && "3 to 30 letters or digits. You do not have to use your real name."} />
          {creating ? (
            <>
              <Field label="Password" name="password" {...newPassword} hint="At least 8 characters. A short sentence works well." />
              <Field label="Same password again" name="again" {...newPassword} />
              <p className="small">We store your username, your protected password, the routes you save and the skills you learn. We never ask for
                your name or email. You can delete everything at any time.</p>
            </>
          ) : <Field label="Password" name="password" type="password" autoComplete="current-password" maxLength={128} />}
        </Form>
        <button className="quiet" onClick={() => setCreating(!creating)}>
          {creating ? "I already have an account" : "Create an account"}
        </button>
        {!creating && <p className="small">Forgot your password? Ask an administrator for a temporary one.</p>}
      </div>
    </main>
  );
}

export default function Account({ user, onChange }) {
  const [done, setDone] = useState(false);
  if (!user) return <Enter onChange={onChange} />;

  async function change({ current, password, again }) {
    if (password !== again) throw new Error("The two passwords are different.");
    const first = user.must_change;
    const updated = await changePassword(current, password);
    onChange(updated);
    if (first) home(updated);
    else setDone(true);
  }

  async function remove({ password }) {
    await deleteAccount(password);
    window.location.hash = "";
    window.location.reload();
  }

  return (
    <main className="page plain" tabIndex={-1}>
      <h1>{user.must_change ? "Choose your password" : user.username}</h1>
      {user.must_change && <p className="lead">You used a temporary password. Replace it to open your space.</p>}
      <div className="settings">
        <section>
          <h2>{user.must_change ? "New password" : "Change your password"}</h2>
          <Form action={change} label="Change my password">
            <Field label={user.must_change ? "Temporary password" : "Current password"} name="current" type="password"
              autoComplete="current-password" maxLength={128} />
            <Field label="New password" name="password" {...newPassword} hint="At least 8 characters." />
            <Field label="New password again" name="again" {...newPassword} />
          </Form>
          {done && <p className="notice" role="status">Your password is changed. Your other devices are logged out.</p>}
        </section>
        {user.role === "student" && !user.must_change && (
          <section>
            <h2>Delete your account</h2>
            <p>This deletes your account, your saved routes and your progress. It cannot be undone.</p>
            <Form action={remove} label="Delete my account">
              <Field label="Your password" name="password" type="password" autoComplete="current-password" maxLength={128} />
            </Form>
          </section>
        )}
      </div>
    </main>
  );
}
