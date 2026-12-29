"use client";
import { useState } from "react";
import { RULES, clean } from "@/lib/validation";
import Modal from "./Modal";

type Props = {
  title: string;
  message: string;
  action: string;
  danger?: boolean;
  onClose: () => void;
  onSend: (reply: string) => Promise<string>;
};

/** Confirm a decision and optionally write a short reply. onSend returns an error message or "". */
export default function ReplyModal({ title, message, action, danger, onClose, onSend }: Props) {
  const [reply, setReply] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    const problem = await onSend(reply.trim());
    setBusy(false);
    if (problem) return setError(problem);
    onClose();
  };

  return (
    <Modal title={title} onClose={onClose}>
      <form onSubmit={submit} noValidate>
        <p>{message}</p>
        <label className="ap-extra">
          Reply (optional)
          <textarea
            rows={3}
            maxLength={400}
            value={reply}
            onChange={(e) => setReply(clean(e.target.value, RULES.message))}
          />
        </label>
        {error && (
          <p className="err" role="alert">
            {error}
          </p>
        )}
        <div className="ap-modal-actions">
          <button type="button" className="btn btn-line" onClick={onClose}>
            Cancel
          </button>
          <button className={`btn ${danger ? "danger" : "dark"}`} disabled={busy}>
            {busy ? "Working…" : action}
          </button>
        </div>
      </form>
    </Modal>
  );
}
