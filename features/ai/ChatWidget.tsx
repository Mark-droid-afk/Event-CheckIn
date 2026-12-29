"use client";
import { useEffect, useRef, useState } from "react";
import { RULES, clean } from "@/lib/validation";
import { useCached } from "@/features/live/cache";
import Icon from "@/features/ui/Icon";
import type { Area } from "@/features/shell/nav";
import { askAi, type ChatMessage } from "./client";

/** Officers and members get their own assistant: different data, questions and look. */
const LOOK = {
  staff: {
    title: "Officer assistant",
    note: "Reads your organization's records",
    hello: "Hello. Ask me about events, attendance or what is waiting for you.",
    ideas: ["What needs my attention?", "Who keeps missing events?", "How was the last event?"],
  },
  member: {
    title: "My GatePass helper",
    note: "Sees only your own records",
    hello: "Hi! Ask me about your events, your attendance or the latest news.",
    ideas: ["What events can I join?", "What is my attendance?", "Any new announcements?"],
  },
};

/** A small chat window that floats over every page, opened by the round AI button. */
export default function ChatWidget({ area }: { area: Area }) {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useCached<ChatMessage[]>(`chat:${area}`, []);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const end = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const look = LOOK[area];

  useEffect(() => {
    if (open) end.current?.scrollIntoView({ block: "nearest" });
  }, [open, messages.length, busy]);
  useEffect(() => {
    if (open) input.current?.focus();
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const send = async (question: string) => {
    const content = question.trim();
    if (!content || busy) return;
    const next: ChatMessage[] = [...messages, { role: "user", content }];
    setMessages(next);
    setText("");
    setError("");
    setBusy(true);
    const answer = await askAi("chat", { messages: next.slice(-7), area });
    setBusy(false);
    if (answer.text) return setMessages([...next, { role: "assistant", content: answer.text }]);
    setMessages(messages); // put the question back so it can be sent again
    setText(content);
    setError(answer.error);
  };

  return (
    <div className={`ap-chatw ${area} ap-noprint`}>
      {open && (
        <section className="ap-chatw-panel" role="dialog" aria-label={look.title}>
          <header>
            <span className="ap-chatw-face">
              <Icon name={area === "staff" ? "spark" : "chat"} size={18} />
            </span>
            <div>
              <b>{look.title}</b>
              <small>{look.note}</small>
            </div>
            {messages.length > 0 && (
              <button type="button" onClick={() => setMessages([])} disabled={busy}>
                Clear
              </button>
            )}
            <button type="button" aria-label="Close chat" onClick={() => setOpen(false)}>
              &times;
            </button>
          </header>
          <div className="ap-chatw-log" aria-live="polite">
            <p className="ap-bubble assistant">{look.hello}</p>
            {messages.map((m, i) => (
              <p key={i} className={`ap-bubble ${m.role}`}>
                {m.content}
              </p>
            ))}
            {busy && <p className="ap-bubble assistant ap-muted">Typing...</p>}
            {!messages.length && (
              <div className="ap-chatw-ideas">
                {look.ideas.map((q) => (
                  <button key={q} type="button" onClick={() => send(q)}>
                    {q}
                  </button>
                ))}
              </div>
            )}
            <div ref={end} />
          </div>
          {error && (
            <p className="err" role="alert">
              {error}
            </p>
          )}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              send(text);
            }}
          >
            <input
              ref={input}
              aria-label="Your question"
              placeholder="Type a message"
              value={text}
              maxLength={500}
              onChange={(e) => setText(clean(e.target.value, { ...RULES.text, max: 500 }))}
            />
            <button disabled={busy || !text.trim()} aria-label="Send">
              <Icon name="send" size={18} />
            </button>
          </form>
          <small className="ap-chatw-foot">AI can make mistakes. Messages are sent to the AI service.</small>
        </section>
      )}
      <button
        type="button"
        className="ap-chatw-button"
        aria-label={open ? "Close AI assistant" : "Open AI assistant"}
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        <Icon name="spark" size={26} />
      </button>
    </div>
  );
}
