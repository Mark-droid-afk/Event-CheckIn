"use client";
import { useEffect, useState } from "react";
import { RULES, clean } from "@/lib/validation";
import { useConfirm } from "@/features/ui/ConfirmProvider";
import { DEFAULT_ORG, fetchOrg, saveOrg, type Org } from "./data";

const INPUTS: [keyof Org, string, number, string][] = [
  ["name", "Organization name", 100, "KATAGA Student Organization"],
  ["description", "Short description", 200, "What your organization is about"],
  ["address", "Address", 200, "School or office address"],
  ["contact", "Contact (email or phone)", 150, "org@school.edu"],
  ["prepared_by", "Prepared by (name under signature line)", 100, "Secretary"],
  ["noted_by", "Noted by (name under signature line)", 100, "Adviser"],
  ["footer_note", "Footer note", 300, "Printed at the bottom of every export"],
];

/** The header and footer of every exported file. Only admins can change it. */
export default function OrganizationForm() {
  const confirm = useConfirm();
  const [org, setOrg] = useState<Org>(DEFAULT_ORG);
  const [msg, setMsg] = useState("");
  useEffect(() => {
    fetchOrg().then(setOrg);
  }, []);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (org.name.trim().length < 2) return setMsg("Give your organization a name.");
    if (
      !(await confirm({ title: "Save organization?", message: "New exports will use these details.", action: "Save" }))
    )
      return;
    setMsg((await saveOrg(org)) ? "Saved." : "Could not save. Run the 005 database script, and use an admin account.");
  };

  return (
    <form onSubmit={save} noValidate>
      {INPUTS.map(([key, label, max, placeholder]) => (
        <label className="ap-extra" key={key}>
          {label}
          <input
            value={org[key]}
            maxLength={max}
            placeholder={placeholder}
            onChange={(e) => setOrg({ ...org, [key]: clean(e.target.value, { ...RULES.text, max }) })}
          />
        </label>
      ))}
      {msg && (
        <p className="ap-ok" role="status">
          {msg}
        </p>
      )}
      <button className="btn dark">Save organization</button>
    </form>
  );
}
