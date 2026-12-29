"use client";
import { useEffect, useRef, useState } from "react";
import { RULES, clean } from "@/lib/validation";
import { useCached } from "@/features/live/cache";
import PageHead from "@/features/shell/PageHead";
import { askAi, type ChatMessage } from "./client";

const IDEAS = {
  staff: [
    "Who missed the most events?",
    "How was attendance at the last event?",
    "Which section needs follow-up?",
    "How many will likely attend the next event?",
  ],
  member: [
    "What events can I join?",
    "What is my attendance record?",
    "Which places are free this week?",
    "What are the latest announcements?",
  ],
};

export default function ChatPanel({ area }: { area: "staff" | "member" }) {
  const [messages, setMessages] = useCached<ChatMessage[]>(`chat:${area}`, []);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (messages.length) end.current?.scrollIntoView({ block: "nearest" });
  }, [messages.length, busy]);

  const send = async (question: string) => {
    const content = question.trim();
    if (!content || busy) return;
    const next: ChatMessage[] = [...messages, { role: "user", content }];
    setMessages(next);
    setText("");
    setError("");
    setBusy(true);
    const answer = await askAi("chat", { messages: next.slice(-11), area });
    setBusy(false);
    if (answer.text) return setMessages([...next, { role: "assistant", content: answer.text }]);
    setMessages(messages); // put the question back so it can be sent again
    setText(content);
    setError(answer.error);
  };

  return (
    <>
      <PageHead title="AI assistant">
        {messages.length > 0 && (
          <button className="btn btn-line sm" onClick={() => setMessages([])} disabled={busy}>
            Clear chat
          </button>
        )}
      </PageHead>
      <section className="ap-panel ap-chat">
        <div className="ap-chat-log" aria-live="polite">
          {!messages.length && (
            <div className="ap-chat-empty">
              <p className="ap-muted">Ask a question, or start with one of these.</p>
              <div className="ap-filters">
                {IDEAS[area].map((q) => (
                  <button key={q} type="button" className="ap-tab" onClick={() => send(q)}>
                    {q}
                  </button>
                ))}
              </div>
            </div>
          )}
          {messages.map((m, i) => (
            <p key={i} className={`ap-bubble ${m.role}`}>
              {m.content}
            </p>
          ))}
          {busy && <p className="ap-bubble assistant ap-muted">Thinking...</p>}
          <div ref={end} />
        </div>
        {error && (
          <p className="err" role="alert">
            {error}
          </p>
        )}
        <form
          className="ap-chat-form"
          onSubmit={(e) => {
            e.preventDefault();
            send(text);
          }}
        >
          <input
            aria-label="Your question"
            placeholder="Type your question"
            value={text}
            maxLength={500}
            onChange={(e) => setText(clean(e.target.value, { ...RULES.text, max: 500 }))}
          />
          <button className="btn dark" disabled={busy || !text.trim()}>
            Send
          </button>
        </form>
        <small className="ap-muted">
          AI can make mistakes. Check important numbers in Reports or Attendance. Your question and the records needed
          to answer it are sent to the AI service.
        </small>
      </section>
    </>
  );
}
