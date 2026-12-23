import { useId, useRef, useState } from "react";
import { skillIcon } from "../world.js";
import Icon from "./Icon.jsx";

const MAX_CHOICES = 8;
const simple = (text) => text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

/**
 * Text field with suggestions. A skill missing from the list can also be typed.
 * taken: skills already used elsewhere, never proposed or added twice.
 */
export default function SkillPicker({ id: field, label, all, types, value, taken = value, onChange }) {
  const id = useId();
  const input = useRef(null);
  const [text, setText] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);

  const query = simple(text.trim());
  const choices = query
    ? all
        .filter((skill) => !taken.includes(skill) && simple(skill).includes(query))
        .sort((a, b) => simple(b).startsWith(query) - simple(a).startsWith(query))
        .slice(0, MAX_CHOICES)
    : [];
  const shown = open && choices.length > 0;

  function add(skill) {
    const name = skill.trim();
    if (name && !taken.some((other) => simple(other) === simple(name))) onChange([...value, name]);
    setText("");
    setActive(0);
    input.current.focus();
  }

  function onKeyDown(event) {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      if (!choices.length) return;
      event.preventDefault();
      setOpen(true);
      setActive((active + (event.key === "ArrowDown" ? 1 : choices.length - 1)) % choices.length);
    } else if (event.key === "Enter" || event.key === ",") {
      event.preventDefault();
      if (query) add(shown ? choices[active] : text);
    } else if (event.key === "Escape") {
      setOpen(false);
    } else if (event.key === "Backspace" && !text && value.length) {
      onChange(value.slice(0, -1));
    }
  }

  return (
    <div className="picker" onClick={() => input.current.focus()}>
      {value.map((skill) => (
        <span className="chip" key={skill}>
          <Icon name={skillIcon(skill, types)} />{skill}
          <button type="button" aria-label={`Remove ${skill}`} onClick={() => onChange(value.filter((s) => s !== skill))}>
            <svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2 2l8 8M10 2l-8 8" /></svg>
          </button>
        </span>
      ))}
      <input
        ref={input}
        id={field}
        aria-label={label}
        value={text}
        maxLength={60}
        autoComplete="off"
        placeholder={value.length ? "Add another" : "Type a skill, for example Python"}
        role="combobox"
        aria-expanded={shown}
        aria-controls={id}
        aria-autocomplete="list"
        aria-activedescendant={shown ? `${id}-${active}` : undefined}
        onChange={(event) => { setText(event.target.value); setActive(0); setOpen(true); }}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onKeyDown={onKeyDown}
      />
      <ul id={id} role="listbox" aria-label="Suggested skills" hidden={!shown}>
        {choices.map((skill, index) => (
          <li
            key={skill}
            id={`${id}-${index}`}
            role="option"
            aria-selected={index === active}
            onMouseDown={(event) => { event.preventDefault(); add(skill); }}
          >
            <Icon name={skillIcon(skill, types)} />{skill}
          </li>
        ))}
      </ul>
    </div>
  );
}
