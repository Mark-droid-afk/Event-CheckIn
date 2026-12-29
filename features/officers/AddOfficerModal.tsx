"use client";
import { useState } from "react";
import { RULES, check, checkPassword } from "@/lib/validation";
import Field from "@/features/ui/Field";
import Modal from "@/features/ui/Modal";
import { useConfirm } from "@/features/ui/ConfirmProvider";
import { createOfficer, setRole as giveRole, type NewOfficer } from "./data/officerRepository";
import EmailPicker, { type Account } from "./EmailPicker";

type Props = { accounts: Account[]; onClose: () => void; onAdded: (message: string) => void };

export default function AddOfficerModal({ accounts, onClose, onAdded }: Props) {
  const confirm = useConfirm();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<NewOfficer["role"]>("officer");
  const [errs, setErrs] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  const existing = accounts.find((a) => a.email.toLowerCase() === email.trim().toLowerCase());

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    // an email that is already in the system only needs a role
    if (existing) {
      if (
        !(await confirm({ title: "Add officer?", message: `Give ${existing.email} the ${role} role.`, action: "Add" }))
      )
        return;
      setBusy(true);
      const ok = await giveRole(existing.id, role);
      setBusy(false);
      if (!ok) return setErrs({ form: "Could not change that account." });
      return onAdded(`${existing.full_name || existing.email} is now ${role === "admin" ? "an admin" : "an officer"}.`);
    }
    const next = {
      name: check(fullName, RULES.name),
      email: check(email, RULES.email),
      password: checkPassword(password),
    };
    setErrs(next);
    if (Object.values(next).some(Boolean)) return;
    if (
      !(await confirm({
        title: "Add officer?",
        message: `Create an ${role} account for ${email.trim()}.`,
        action: "Add",
      }))
    )
      return;
    setBusy(true);
    const result = await createOfficer({
      fullName: fullName.trim(),
      email: email.trim().toLowerCase(),
      password,
      role,
    });
    setBusy(false);
    if (!result.ok) return setErrs({ form: result.message });
    onAdded(result.message);
  };

  return (
    <Modal title="Add officer" onClose={onClose}>
      <form onSubmit={submit} noValidate>
        <EmailPicker value={email} accounts={accounts} onChange={setEmail} error={errs.email} />
        {existing ? (
          <p className="ap-ok" role="status">
            Found in the system: {existing.full_name || "No name given"} ({existing.role}). Just choose a role.
          </p>
        ) : (
          <>
            <Field
              label="Full name"
              value={fullName}
              onChange={setFullName}
              rule={RULES.name}
              error={errs.name}
              placeholder="Juan Dela Cruz"
              autoComplete="off"
            />
            <Field
              label="Temporary password"
              type="password"
              value={password}
              onChange={setPassword}
              error={errs.password}
              hint="8+ characters with upper, lower and a number."
              autoComplete="new-password"
            />
          </>
        )}
        <label className="ap-extra">
          Role
          <select value={role} onChange={(e) => setRole(e.target.value === "admin" ? "admin" : "officer")}>
            <option value="officer">Officer</option>
            <option value="admin">Admin</option>
          </select>
        </label>
        {errs.form && (
          <p className="err" role="alert">
            {errs.form}
          </p>
        )}
        <div className="ap-modal-actions">
          <button type="button" className="btn btn-line" onClick={onClose}>
            Cancel
          </button>
          <button className="btn dark" disabled={busy}>
            {busy ? "Adding…" : "Add officer"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
