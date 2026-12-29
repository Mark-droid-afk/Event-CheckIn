"use client";
import { useState } from "react";
import { db } from "@/lib/supabase";
import { RULES, check, clean } from "@/lib/validation";
import { shortDate } from "@/lib/format";
import PageHead from "@/features/shell/PageHead";
import { ListSkeleton } from "@/features/shell/Skeleton";
import Stat from "@/features/dashboard/Stat";
import { unwrap, useQuery } from "@/features/live/useQuery";
import { useConfirm } from "@/features/ui/ConfirmProvider";
import ExportButton from "@/features/export/ExportButton";
import { todayISO } from "@/features/events/status";

type Item = { id: string; name: string; quantity: number };
type Loan = {
  id: string;
  equipment_id: string;
  borrower: string;
  quantity: number;
  borrowed_on: string;
  due: string | null;
  returned_at: string | null;
};

export default function Equipment() {
  const confirm = useConfirm();
  const { data, error, reload } = useQuery(
    async () => {
      const [items, loans] = await Promise.all([
        unwrap<Item[]>(db.from("equipment").select("id,name,quantity").order("name")),
        unwrap<Loan[]>(
          db
            .from("loans")
            .select("id,equipment_id,borrower,quantity,borrowed_on,due,returned_at")
            .order("borrowed_on", { ascending: false })
            .limit(500),
        ),
      ]);
      return { items, loans };
    },
    ["equipment", "loans"],
    "equipment",
  );
  const [name, setName] = useState("");
  const [quantity, setQuantity] = useState("1");
  const [loan, setLoan] = useState({ item: "", borrower: "", quantity: "1", due: "" });
  const [msg, setMsg] = useState("");

  if (!data)
    return error ? (
      <p className="ap-empty">Could not load equipment. Run the 005 database script.</p>
    ) : (
      <ListSkeleton />
    );
  const { items, loans } = data;
  const out = loans.filter((l) => !l.returned_at);
  const busy = (id: string) => out.filter((l) => l.equipment_id === id).reduce((n, l) => n + l.quantity, 0);
  const itemName = (id: string) => items.find((i) => i.id === id)?.name ?? "Item";
  const late = (l: Loan) => !l.returned_at && !!l.due && l.due < todayISO();

  const addItem = async (e: React.FormEvent) => {
    e.preventDefault();
    const problem = check(name, RULES.eventName) || (Number(quantity) >= 1 ? "" : "Enter how many you have.");
    if (problem) return setMsg(problem);
    const r = await db.from("equipment").insert({ name: name.trim(), quantity: Math.floor(Number(quantity)) });
    setMsg(r.error ? "Could not add it. The name may already exist." : "");
    if (!r.error) {
      setName("");
      setQuantity("1");
    }
    reload();
  };
  const lend = async (e: React.FormEvent) => {
    e.preventDefault();
    const problem = !loan.item
      ? "Choose the item."
      : check(loan.borrower, RULES.name) || (Number(loan.quantity) >= 1 ? "" : "Enter how many.");
    if (problem) return setMsg(problem);
    const r = await db
      .from("loans")
      .insert({
        equipment_id: loan.item,
        borrower: loan.borrower.trim(),
        quantity: Math.floor(Number(loan.quantity)),
        due: loan.due || null,
      });
    setMsg(
      r.error ? (r.error.message.includes("NOT_ENOUGH") ? "Not that many are available." : "Could not record it.") : "",
    );
    if (!r.error) setLoan({ item: "", borrower: "", quantity: "1", due: "" });
    reload();
  };
  const giveBack = async (l: Loan) => {
    if (
      !(await confirm({
        title: "Mark as returned?",
        message: `${l.quantity} × ${itemName(l.equipment_id)} from ${l.borrower}.`,
        action: "Returned",
      }))
    )
      return;
    await db.from("loans").update({ returned_at: new Date().toISOString() }).eq("id", l.id);
    reload();
  };
  const remove = async (i: Item) => {
    if (
      !(await confirm({
        title: "Delete item?",
        message: `"${i.name}" and its borrowing history will be removed.`,
        action: "Delete",
        danger: true,
      }))
    )
      return;
    await db.from("equipment").delete().eq("id", i.id);
    reload();
  };

  return (
    <>
      <PageHead title="Equipment">
        <ExportButton
          className="btn btn-line"
          disabled={!loans.length}
          report={() => ({
            title: "Equipment borrowing record",
            description: "Items lent out and returned",
            columns: [
              { key: "item", label: "Item", width: 24 },
              { key: "who", label: "Borrower", width: 24 },
              { key: "qty", label: "Qty", width: 8, align: "right" },
              { key: "out", label: "Borrowed", width: 14 },
              { key: "due", label: "Due", width: 14 },
              { key: "back", label: "Returned", width: 14 },
            ],
            rows: loans.map((l) => ({
              item: itemName(l.equipment_id),
              who: l.borrower,
              qty: l.quantity,
              out: shortDate(l.borrowed_on),
              due: l.due ? shortDate(l.due) : "",
              back: l.returned_at ? shortDate(l.returned_at) : "Not yet",
            })),
          })}
        />
      </PageHead>
      <div className="ap-stats">
        <Stat value={items.length} label="Item types" accent="var(--cyan)" />
        <Stat value={items.reduce((n, i) => n + i.quantity, 0)} label="Units owned" />
        <Stat value={out.reduce((n, l) => n + l.quantity, 0)} label="Units out" accent="#ffe08a" />
        <Stat value={out.filter(late).length} label="Overdue" accent="var(--coral)" />
      </div>
      {msg && (
        <p className="err" role="alert">
          {msg}
        </p>
      )}
      <div className="ap-columns">
        <section className="ap-panel">
          <h2>Inventory</h2>
          <form className="ap-toolbar" onSubmit={addItem} noValidate>
            <input
              type="text"
              aria-label="Item name"
              placeholder="Speaker"
              maxLength={100}
              value={name}
              onChange={(e) => setName(clean(e.target.value, RULES.eventName))}
            />
            <input
              type="number"
              aria-label="Quantity"
              min={1}
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
            />
            <button className="btn dark">Add item</button>
          </form>
          {!items.length ? (
            <p className="ap-empty">No items yet.</p>
          ) : (
            <ul className="ap-list">
              {items.map((i) => (
                <li key={i.id}>
                  <div>
                    <b>{i.name}</b>
                  </div>
                  <small>
                    {i.quantity - busy(i.id)} of {i.quantity} available
                  </small>
                  <button className="sm btn-line" onClick={() => remove(i)}>
                    Delete
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
        <section className="ap-panel">
          <h2>Lend</h2>
          <form onSubmit={lend} noValidate>
            <label className="ap-extra">
              Item
              <select value={loan.item} onChange={(e) => setLoan({ ...loan, item: e.target.value })}>
                <option value="">Choose</option>
                {items.map((i) => (
                  <option key={i.id} value={i.id}>
                    {i.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="ap-extra">
              Borrower
              <input
                value={loan.borrower}
                maxLength={80}
                onChange={(e) => setLoan({ ...loan, borrower: clean(e.target.value, RULES.name) })}
              />
            </label>
            <div className="ap-pair">
              <label className="ap-extra">
                How many
                <input
                  type="number"
                  min={1}
                  value={loan.quantity}
                  onChange={(e) => setLoan({ ...loan, quantity: e.target.value })}
                />
              </label>
              <label className="ap-extra">
                Due back
                <input
                  type="date"
                  min={todayISO()}
                  value={loan.due}
                  onChange={(e) => setLoan({ ...loan, due: e.target.value })}
                />
              </label>
            </div>
            <button className="btn dark">Record</button>
          </form>
        </section>
      </div>
      <section className="ap-panel">
        <h2>Currently out</h2>
        {!out.length ? (
          <p className="ap-empty">Everything is in.</p>
        ) : (
          <ul className="ap-list">
            {out.map((l) => (
              <li key={l.id}>
                <div>
                  <b>
                    {l.quantity} × {itemName(l.equipment_id)}
                  </b>
                  <br />
                  <small className="ap-muted">
                    {l.borrower} · since {shortDate(l.borrowed_on)}
                    {l.due && ` · due ${shortDate(l.due)}`}
                  </small>
                </div>
                {late(l) && <span className="ap-chip live-off">Overdue</span>}
                <button className="sm btn-line" onClick={() => giveBack(l)}>
                  Returned
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
