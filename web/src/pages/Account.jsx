import { useState } from "react";
import { changePassword, deleteAccount } from "../api.js";

const ROLES = { student: "Student account", faculty: "Faculty account", admin: "Administrator account" };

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

export default function Account({ user, onChange }) {
  const [done, setDone] = useState(false);

  async function change({ current, password, again }) {
    if (password !== again) throw new Error("The two passwords are different.");
    const first = user.must_change;
    onChange(await changePassword(current, password));
    if (!first) setDone(true);
  }

  async function remove({ password }) {
    await deleteAccount(password);
    window.location.hash = "";
    window.location.reload();
  }

  return (
    <main className="page plain" tabIndex={-1}>
      <h1>{user.must_change ? "Choose your password" : user.username}</h1>
      <p className="lead">{user.must_change ? "You used a temporary password. Replace it to open your space." : ROLES[user.role]}</p>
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
