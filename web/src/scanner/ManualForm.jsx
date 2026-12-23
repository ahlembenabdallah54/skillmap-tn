import { useMemo, useState } from "react";
import Icon from "../components/Icon.jsx";
import SkillPicker from "../components/SkillPicker.jsx";
import { roleIcon, skillIcon } from "../world.js";

const QUICK = [4, 8, 12, 20];
const [MIN, MAX, USUAL] = [1, 40, 8];
const simple = (text) => text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

/** The same profile as the chat, filled by hand. */
export default function ManualForm({ profile, onChange, options, network, busy, onScan, onChat }) {
  const [search, setSearch] = useState("");
  const [problem, setProblem] = useState("");
  const set = (change) => { setProblem(""); onChange({ ...profile, ...change }); };
  const hours = profile.hours ?? USUAL;
  const role = network?.roles.find((item) => item.name === profile.role);
  const roles = options.roles.filter((name) => simple(name).includes(simple(search.trim())));
  // Most requested skills of the chosen career, or of all the careers together
  const popular = useMemo(() => {
    if (!network) return [];
    if (role?.demand.length) return role.demand;
    const total = new Map();
    network.fields.forEach((field) => field.demand.forEach((row) => total.set(row.skill, (total.get(row.skill) ?? 0) + row.offers)));
    return [...total].sort((a, b) => b[1] - a[1]).map(([skill, offers]) => ({ skill, offers }));
  }, [network, role]);
  const ideas = popular.filter((row) => !profile.skills.includes(row.skill)).slice(0, 8);
  const addSkill = (skill) => set({ skills: [...profile.skills, skill], learn: profile.learn.filter((item) => item !== skill), beginner: false });

  function submit(event) {
    event.preventDefault();
    if (!profile.role) {
      setProblem("Choose your destination first.");
      event.currentTarget.querySelector("input[type=radio]")?.focus();
      return;
    }
    const ready = { ...profile, hours };
    onChange(ready);
    onScan(ready);
  }

  return (
    <form className="manual" onSubmit={submit} noValidate>
      <fieldset>
        <legend><span>01</span>Choose your destination</legend>
        <label className="finder"><Icon name="search" /><span className="hidden-text">Search a career</span>
          <input type="search" placeholder="Search a career" value={search} onChange={(event) => setSearch(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter") event.preventDefault(); }} /></label>
        <div className="role-grid">
          {roles.map((name) => {
            const info = network?.roles.find((item) => item.name === name);
            return (
              <label key={name} className="role-card">
                <input type="radio" name="role" value={name} checked={profile.role === name} onChange={() => set({ role: name })} />
                <Icon name={roleIcon(name)} />
                <span><strong>{name}</strong>{info && <small>{info.specific ? `${info.offers} offers` : `${info.offers} offers in the field`}</small>}</span>
                <Icon name="check" />
              </label>
            );
          })}
          {!roles.length && <p>No career matches this search. The offers cover {options.roles.length} professions.</p>}
        </div>
        {problem && <p className="entry-error" role="alert">{problem}</p>}
      </fieldset>

      <fieldset>
        <legend><span>02</span>What skills do you already have?</legend>
        <SkillPicker id="skills" label="Your skills" all={options.skills} types={options.skill_types} value={profile.skills}
          onChange={(skills) => set({ skills, learn: profile.learn.filter((item) => !skills.includes(item)), beginner: false })} />
        {ideas.length > 0 && (
          <div className="popular"><p>{role?.demand.length ? `Most requested for ${profile.role}` : "Most requested in the offers"}</p>
            <ul>{ideas.map(({ skill, offers }) => (
              <li key={skill}><button type="button" className="chip" title={`In ${offers} offers`} onClick={() => addSkill(skill)}><Icon name={skillIcon(skill, options.skill_types)} />{skill}<b aria-hidden="true">+</b></button></li>))}</ul></div>
        )}
      </fieldset>

      <fieldset>
        <legend><span>03</span>How much time can you dedicate?</legend>
        <div className="time">
          <p className="time-count"><strong>{hours}</strong><span>{hours === 1 ? "hour" : "hours"} a week{profile.hours === null && " (suggested)"}</span></p>
          <div className="time-slider">
            <input id="hours" type="range" aria-label="Hours a week" min={MIN} max={MAX} value={Math.min(hours, MAX)} style={{ "--fill": `${((Math.min(hours, MAX) - MIN) / (MAX - MIN)) * 100}%` }} onChange={(event) => set({ hours: Number(event.target.value) })} />
            <p aria-hidden="true"><span>{MIN} h</span><span>{MAX} h</span></p>
          </div>
        </div>
        <div className="time-quick" role="group" aria-label="Quick choices">
          {QUICK.map((value) => <button type="button" key={value} className="chip" aria-pressed={profile.hours === value} onClick={() => set({ hours: value })}>{value} h</button>)}
          <label>Exact number <input type="number" min="1" max="60" inputMode="numeric" value={profile.hours ?? ""} placeholder={String(USUAL)}
            onChange={(event) => { const value = Math.round(Number(event.target.value)); set({ hours: value >= 1 && value <= 60 ? value : null }); }} /></label>
        </div>
      </fieldset>

      <div className="manual-end">
        <button className="button" disabled={busy}>{busy ? <><span className="spinner" />Scanning…</> : <>Scan my skills<Icon name="go" /></>}</button>
        <button type="button" className="quiet" onClick={onChat}><Icon name="chat" />Prefer to chat? Ask Mappy</button>
      </div>
    </form>
  );
}
