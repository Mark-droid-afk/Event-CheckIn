"use client";
import { useState } from "react";
import Icon from "@/features/ui/Icon";
import { askAi, type Task } from "./client";

/** A button that asks the AI for a short summary and shows it underneath. */
export default function AiButton({ task, label, hint }: { task: Task; label: string; hint?: string }) {
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState({ text: "", error: "" });
  const run = async () => {
    setBusy(true);
    setResult(await askAi(task));
    setBusy(false);
  };
  return (
    <div className="ap-ai">
      <button type="button" className="btn btn-line sm" onClick={run} disabled={busy}>
        <Icon name="spark" size={16} /> {busy ? "Thinking..." : label}
      </button>
      {hint && <small className="ap-muted">{hint}</small>}
      {result.error && (
        <p className="err" role="alert">
          {result.error}
        </p>
      )}
      {result.text && <p className="ap-ai-text">{result.text}</p>}
    </div>
  );
}
