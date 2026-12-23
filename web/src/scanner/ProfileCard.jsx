import { useState } from "react";
import Icon from "../components/Icon.jsx";
import SkillPicker from "../components/SkillPicker.jsx";
import { skillIcon } from "../world.js";

export const isComplete = (profile) => Boolean(profile.role && profile.hours && (profile.skills.length || profile.beginner));

function Chip({ skill, kind, types, onMove, onRemove }) {
  const other = kind === "have" ? "Move to the skills to learn" : "I know this skill";
  return (
    <li className={`tag ${kind}`}>
      <Icon name={skillIcon(skill, types)} />{skill}
      {onMove && <button type="button" title={other} aria-label={`${skill}: ${other}`} onClick={() => onMove(skill)}><Icon name="swap" /></button>}
      {onRemove && <button type="button" title="Remove" aria-label={`Remove ${skill}`} onClick={() => onRemove(skill)}><Icon name="close" /></button>}
    </li>
  );
}

/**
 * The profile, as the chat and the form fill it. Everything can be corrected here.
 * found: skills that the last scan of this same profile found missing.
 */
export default function ProfileCard({ profile, onChange, options, found = [], prefix = "card", children }) {
  const [adding, setAdding] = useState(null);         // "skills", "learn" or null
  const types = options.skill_types;
  const set = (change) => onChange({ ...profile, ...change });
  const without = (list, skill) => list.filter((item) => item !== skill);
  const move = (from, to) => (skill) => set({ [from]: without(profile[from], skill), [to]: [...without(profile[to], skill), skill], beginner: false });

  const group = (key, title, hint, kind, onMove) => (
    <div className="profile-row">
      <h3>{title}
        <button type="button" className="quiet" aria-expanded={adding === key} onClick={() => setAdding(adding === key ? null : key)}>{adding === key ? "Done" : "Add"}</button></h3>
      {profile[key].length ? <ul className="tags">{profile[key].map((skill) => <Chip key={skill} skill={skill} kind={kind} types={types} onMove={onMove} onRemove={(name) => set({ [key]: without(profile[key], name) })} />)}</ul>
        : <p className="unknown">{hint}</p>}
      {adding === key && (
        <SkillPicker id={`${prefix}-${key}`} label={`Add to: ${title}`} all={options.skills} types={types} value={[]} taken={[...profile.skills, ...profile.learn]}
          onChange={([skill]) => skill && set({ [key]: [...profile[key], skill], beginner: false })} />
      )}
    </div>
  );

  return (
    <div className="profile-card">
      <div className="profile-row">
        <h3><label htmlFor={`${prefix}-role`}>Target career</label></h3>
        <select id={`${prefix}-role`} value={profile.role} onChange={(event) => set({ role: event.target.value })}>
          <option value="" disabled>Not chosen yet</option>
          {options.roles.map((name) => <option key={name}>{name}</option>)}
        </select>
      </div>
      {group("skills", "Known skills", profile.beginner ? "Beginner: your route starts with the basics." : "Nothing declared yet.", "have", move("skills", "learn"))}
      {group("learn", "Skills to learn", "Skills you do not know, or want to learn.", "learn", move("learn", "skills"))}
      {found.length > 0 && (
        <div className="profile-row"><h3>Missing, found by the scan</h3>
          <ul className="tags">{found.map((skill) => <Chip key={skill} skill={skill} kind="found" types={types} />)}</ul></div>
      )}
      <div className="profile-row inline">
        <h3><label htmlFor={`${prefix}-hours`}>Weekly availability</label></h3>
        <span className="hours-field"><input id={`${prefix}-hours`} type="number" min="1" max="60" inputMode="numeric" placeholder="?" value={profile.hours ?? ""}
          onChange={(event) => { const hours = Math.round(Number(event.target.value)); set({ hours: hours >= 1 && hours <= 60 ? hours : null }); }} /> hours a week</span>
      </div>
      {children}
    </div>
  );
}
