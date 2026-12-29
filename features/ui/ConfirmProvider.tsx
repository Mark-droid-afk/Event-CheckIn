"use client";
import { createContext, useCallback, useContext, useState } from "react";
import Modal from "./Modal";

type ConfirmOptions = { title: string; message: string; action?: string; danger?: boolean };
type Ask = (options: ConfirmOptions) => Promise<boolean>;
const ConfirmCtx = createContext<Ask | null>(null);

export function ConfirmProvider({ children }: { children: React.ReactNode }) {
  const [pending, setPending] = useState<(ConfirmOptions & { resolve: (ok: boolean) => void }) | null>(null);
  const ask = useCallback<Ask>((options) => new Promise((resolve) => setPending({ ...options, resolve })), []);
  const answer = (ok: boolean) => {
    pending?.resolve(ok);
    setPending(null);
  };

  return (
    <ConfirmCtx.Provider value={ask}>
      {children}
      {pending && (
        <Modal title={pending.title} onClose={() => answer(false)}>
          <p>{pending.message}</p>
          <div className="ap-modal-actions">
            <button type="button" className="btn btn-line" autoFocus onClick={() => answer(false)}>
              Cancel
            </button>
            <button type="button" className={`btn ${pending.danger ? "danger" : "dark"}`} onClick={() => answer(true)}>
              {pending.action ?? "Continue"}
            </button>
          </div>
        </Modal>
      )}
    </ConfirmCtx.Provider>
  );
}

/** `if (!(await confirm({ title, message }))) return;` */
export function useConfirm() {
  const ask = useContext(ConfirmCtx);
  if (!ask) throw new Error("useConfirm must be used inside ConfirmProvider");
  return ask;
}
