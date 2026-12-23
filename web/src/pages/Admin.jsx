import { useEffect, useState } from "react";
import { addFaculty, getOverview, getUsers, resetPassword, setActive } from "../api.js";

const TYPES = { admin: "Administrator", faculty: "Faculty", student: "Student" };
const percent = (value) => `${Math.round(value * 100)}%`;
const day = (date) => new Date(date).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

function Totals({ title, rows }) {
  return (
    <div>
      <h3>{title}</h3>
      <ol className="totals">
        {rows.map((row) => <li key={row.name}><span>{row.name}</span><strong>{row.students}</strong></li>)}
      </ol>
      {!rows.length && <p>No choice is shared by enough students yet.</p>}
    </div>
  );
}

function Users({ me }) {
  const [users, setUsers] = useState([]);
  const [search, setSearch] = useState("");
  const [temporary, setTemporary] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => { getUsers().then(setUsers).catch((e) => setError(e.message)); }, []);

  async function attempt(action) {
    setError("");
    try {
      await action();
    } catch (e) {
      setError(e.message);
    }
  }

  async function reset(user) {
    if (!window.confirm(`Replace the password of ${user.username}? Their current password will stop working.`)) return;
    await attempt(async () => {
      setTemporary({ username: user.username, password: (await resetPassword(user.id)).temporary_password });
      setUsers(await getUsers());
    });
  }

  async function add(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const username = new FormData(form).get("username").trim();
    await attempt(async () => {
      setTemporary({ username, password: (await addFaculty(username)).temporary_password });
      form.reset();
      setUsers(await getUsers());
    });
  }

  const shown = users.filter((user) => user.username.toLowerCase().includes(search.trim().toLowerCase()));
  return (
    <section>
      <div className="heading">
        <h2>Accounts</h2>
        <label className="search">Find a username <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} /></label>
      </div>
      <p className="small">You can help with access. The routes and skills of a student stay private.</p>
      <form className="add" onSubmit={add}>
        <label>New faculty member <input type="text" name="username" required minLength={3} maxLength={30} pattern="[A-Za-z0-9._\-]+"
          title="3 to 30 letters, digits, dots, dashes or underscores" placeholder="Username" autoComplete="off" /></label>
        <button className="button small">Create faculty account</button>
      </form>
      {temporary && (
        <p className="notice warning" role="status">
          Temporary password of {temporary.username}: <code>{temporary.password}</code>. Give it to them now, it is shown only once.{" "}
          <button className="quiet" onClick={() => setTemporary(null)}>Hide it</button>
        </p>
      )}
      {error && <p className="notice error" role="alert">{error}</p>}
      <div className="scroll">
        <table>
          <thead><tr><th>Username</th><th>Type</th><th>Created</th><th>State</th><th>Actions</th></tr></thead>
          <tbody>
            {shown.map((user) => (
              <tr key={user.id}>
                <td><strong>{user.username}</strong></td>
                <td>{TYPES[user.role]}</td>
                <td>{day(user.created_at)}</td>
                <td>{!user.active ? "Blocked" : user.must_change ? "Waiting for a new password" : "Active"}</td>
                <td>
                  {user.username === me.username ? "Your account" : (
                    <>
                      <button className="quiet" onClick={() => reset(user)}>Reset password</button>
                      <button className="quiet" onClick={() => attempt(async () => setUsers(await setActive(user.id, !user.active)))}>
                        {user.active ? "Block" : "Unblock"}
                      </button>
                    </>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {users.length > 0 && !shown.length && <p>No account matches this search.</p>}
    </section>
  );
}

export default function Admin({ user, network }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => { getOverview().then(setData).catch((e) => setError(e.message)); }, []);

  if (error) return <main className="page plain admin" tabIndex={-1}><p className="notice error" role="alert">{error}</p></main>;
  if (!data) return <main className="page plain admin" tabIndex={-1}><p className="lead" role="status">Reading the figures…</p></main>;
  const { group, model, evaluation, journal } = data;

  return (
    <main className="page plain admin" tabIndex={-1}>
      <h1>Administration</h1>
      <p className="lead">{group.students} {group.students === 1 ? "student has" : "students have"} an account, {group.students_with_route} with a saved route.</p>

      <section>
        <h2>What students are preparing for</h2>
        {group.progress !== null ? (
          <>
            <p>Together, they have learned {percent(group.progress)} of the skills they planned.</p>
            <div className="pair">
              <Totals title="Chosen roles" rows={group.roles} />
              <Totals title="Skills still to learn" rows={group.to_learn} />
            </div>
            <p className="small">Totals only: a student counts once per role and once per skill. A choice made by fewer than {group.minimum} students is hidden.</p>
          </>
        ) : <p>These totals appear when at least {group.minimum} students have saved a route, so that nobody can be recognized.</p>}
      </section>

      <Users me={user} />

      <section>
        <h2>Data and model</h2>
        <dl className="facts">
          <div><dt>Job offers</dt><dd>{network ? `${network.total_offers} offers read` : "Not available"}</dd></div>
          <div><dt>Classifier</dt><dd>{model ? `${model.name}, trained on ${model.offers} offers on ${day(model.trained_at)}` : "Not trained yet"}</dd></div>
          <div><dt>Evaluation</dt><dd>{evaluation
            ? `${evaluation.model}: ${percent(evaluation.accuracy)} correct on ${evaluation.offers} offers never seen (macro F1 ${evaluation.macro_f1.toFixed(2)})`
            : "Not measured on this computer. Run python -m src.machine_learning.evaluate_holdout"}</dd></div>
        </dl>
      </section>

      <section>
        <h2>Last agent actions</h2>
        {journal.length ? (
          <div className="scroll">
            <table>
              <thead><tr><th>Time</th><th>Agent</th><th>Tool</th><th>Status</th><th>Duration</th></tr></thead>
              <tbody>
                {journal.map((entry, index) => (
                  <tr key={index} className={entry.status === "ok" ? "" : "failed"}>
                    <td>{new Date(entry.at).toLocaleString("en-GB", { dateStyle: "short", timeStyle: "medium" })}</td>
                    <td>{entry.agent}</td><td>{entry.tool}</td><td>{entry.status}</td><td>{entry.ms} ms</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <p>No analysis has been run on this computer yet.</p>}
      </section>
    </main>
  );
}
