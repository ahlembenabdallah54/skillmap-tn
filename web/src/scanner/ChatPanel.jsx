import { useEffect, useRef, useState } from "react";
import Dropdown from "../components/Dropdown.jsx";
import Icon from "../components/Icon.jsx";
import { isComplete } from "./ProfileCard.jsx";

const MAX = 500;
const IDEAS = [
  ["I know Python and want to become a Data Scientist.", "scientist"],
  ["I want to become a Data Analyst.", "analyst"],
  ["I'm interested in Cloud and DevOps.", "devops"],
  ["I don't know which career suits me.", "compass"],
  ["Help me discover my missing skills.", "gaps"],
];
/** What is known about the AI service: nothing before the first message, then what really happened. */
const STATUS = {
  checking: ["", "Connecting…"], ready: ["on", "AI ready"], connected: ["on", "AI connected"], basic: ["mid", "Basic mode, without AI"],
  degraded: ["mid", "Basic mode, no AI answer"], offline: ["off", "Server not reachable"],
};

const Face = () => <span className="mappy-face" aria-hidden="true" />;

/**
 * Conversation with Mappy. The messages and the text being typed live in the page, so changing mode keeps them.
 * messages: [{ id, from: "me" | "mappy" | "error", text, lines, comment, choices, ask }]
 */
export default function ChatPanel({ name, remembered, messages, pending, status, service, profile, draft, onDraft, onSend, onRetry, onClear, onRestart, onListen, onReview, onScan, scanning }) {
  const list = useRef(null);
  const field = useRef(null);
  const [custom, setCustom] = useState("");
  const [tone, label] = STATUS[status];
  const last = messages.at(-1);
  const open = !pending && !scanning;

  useEffect(() => {
    list.current?.scrollTo({ top: messages.length ? list.current.scrollHeight : 0, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }, [messages, pending]);
  useEffect(() => {                                    // shown again, or smaller because of a phone keyboard
    const node = list.current;
    const watch = new ResizeObserver(() => { if (node.querySelector(".mine")) node.scrollTop = node.scrollHeight; });
    watch.observe(node);
    return () => watch.disconnect();
  }, []);
  useEffect(() => {                                    // the field grows with the text, up to five lines
    const node = field.current;
    node.style.height = "auto";
    if (node.scrollHeight) node.style.height = `${Math.min(node.scrollHeight, 136)}px`;
  }, [draft]);

  function send(text) {
    const clean = text.trim();
    if (!clean || !open) return;
    onSend(clean);
    setCustom("");
    if (matchMedia("(pointer: fine)").matches) field.current.focus();
  }

  return (
    <div className="chat">
      <header className="chat-head">
        <Face />
        <div><strong>Mappy</strong><span>AI Career Coach</span></div>
        <p className={`chat-status ${tone}`} role="status"><i />{label}</p>
        <button type="button" className="round" title="Clear the messages, keep my profile" aria-label="Clear the messages, keep my profile" disabled={!messages.length || pending} onClick={onClear}><Icon name="erase" /></button>
        <button type="button" className="round" title="New conversation" aria-label="New conversation, with an empty profile" disabled={pending} onClick={onRestart}><Icon name="fresh" /></button>
      </header>

      <div className="chat-list" ref={list} role="log" aria-label="Conversation with Mappy" tabIndex={0}>
        <div className="say them"><Face /><div className="balloon">
          <p>Hey, {name}! I'm Mappy, your personal career coach. Tell me what you already know and what you'd like to become. I'll help you find your next steps.</p>
          {remembered && <p>{remembered}</p>}
        </div></div>
        {!messages.length && (
          <ul className="ideas" aria-label="Examples">{IDEAS.map(([text, icon]) => (
            <li key={text}><button type="button" disabled={!open} onClick={() => send(text)}><Icon name={icon} />{text}</button></li>))}</ul>
        )}
        {messages.map((item) => (
          <div key={item.id} className={`say ${item.from === "me" ? "mine" : "them"}${item.from === "error" ? " failed" : ""}`}>
            {item.from !== "me" && <Face />}
            <div className="balloon">
              {item.from === "me" && <span className="hidden-text">You: </span>}
              {item.text && <p>{item.text}</p>}
              {item.comment && <p>{item.comment}</p>}
              {item.lines?.map((line, i) => <p key={line} className={i === item.lines.length - 1 && item.ask ? "question" : ""}>{line}</p>)}
              {item.from === "error" && item === last && <button type="button" className="button small" disabled={!open} onClick={onRetry}><Icon name="retry" />Try again</button>}
            </div>
          </div>
        ))}
        {last?.from === "mappy" && open && (last.choices.length > 0 || isComplete(profile)) && (
          <div className="replies" role="group" aria-label="Quick replies">
            {isComplete(profile) ? (
              <>
                <button type="button" className="button second small" onClick={onReview}>Review my profile</button>
                <button type="button" className="button small" onClick={onScan}>Scan my skills<Icon name="go" /></button>
              </>
            ) : last.choices.map((text) => <button type="button" key={text} className="chip" onClick={() => send(text)}>{text}</button>)}
            {last.ask === "hours" && !isComplete(profile) && (
              <form className="custom-hours" onSubmit={(event) => { event.preventDefault(); if (custom) send(`${custom} hours`); }}>
                <input type="number" min="1" max="60" inputMode="numeric" placeholder="Other" aria-label="Another number of hours a week" value={custom} onChange={(event) => setCustom(event.target.value)} />
                <button className="round" aria-label="Send this number of hours" disabled={!custom}><Icon name="check" /></button>
              </form>
            )}
          </div>
        )}
        {pending && <div className="say them" role="status"><Face /><div className="balloon typing"><span className="hidden-text">Mappy is thinking</span><i /><i /><i /></div></div>}
      </div>

      <form className="composer" onSubmit={(event) => { event.preventDefault(); send(draft); }}>
        <div className="composer-box">
          <textarea ref={field} rows={1} maxLength={MAX} value={draft} aria-label="Message to Mappy" placeholder="Tell Mappy about your skills and career goals..." disabled={scanning} enterKeyHint="send"
            onChange={(event) => onDraft(event.target.value)} onFocus={() => onListen(true)} onBlur={() => onListen(false)}
            onKeyDown={(event) => {
              if (event.key !== "Enter" || event.shiftKey || event.nativeEvent.isComposing) return;
              event.preventDefault();
              send(draft);
            }} />
          <button className="send" aria-label="Send" disabled={!open || !draft.trim()}><Icon name="send" /></button>
        </div>
        <div className="composer-note">
          <span><Icon name="lock" />{service ? "AI-assisted analysis" : "Read on this server"} · Avoid sharing personal details.</span>
          <Dropdown className="privacy" label="What happens to my messages?" button={<Icon name="info" />}>
            <strong>What happens to your messages</strong>
            {service ? (
              <ul>
                <li><b>What is sent:</b> the message you send, the career, skills and hours of your profile, and Mappy's last question. Never your username or password. Nothing is sent while you type.</li>
                <li><b>Why:</b> to recognise your career, your skills and your time. The scan also sends your career and its skills, to word the summary.</li>
                <li><b>To whom:</b> the external AI service at {service}.</li>
              </ul>
            ) : <p>No AI service is set up on this server. Your messages are read here with fixed rules, and nothing leaves it.</p>}
            <p>The conversation is not saved. It disappears when you log out or reload the page.</p>
          </Dropdown>
          {draft.length > MAX - 100 && <span>{draft.length} of {MAX}</span>}
        </div>
      </form>
    </div>
  );
}
