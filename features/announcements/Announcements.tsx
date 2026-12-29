"use client";
import { useState } from "react";
import { db } from "@/lib/supabase";
import { RULES, check, clean } from "@/lib/validation";
import PageHead from "@/features/shell/PageHead";
import { ListSkeleton } from "@/features/shell/Skeleton";
import { useQuery } from "@/features/live/useQuery";
import { useConfirm } from "@/features/ui/ConfirmProvider";
import Field from "@/features/ui/Field";
import Modal from "@/features/ui/Modal";
import Icon from "@/features/ui/Icon";
import { askAi } from "@/features/ai/client";
import { fetchAnnouncements, type Announcement } from "./data";
import AnnouncementList from "./AnnouncementList";

function NewAnnouncement({ onClose }: { onClose: (saved: boolean) => void }) {
  const confirm = useConfirm();
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [pinned, setPinned] = useState(false);
  const [errs, setErrs] = useState<Record<string, string>>({});
  const [notes, setNotes] = useState("");
  const [drafting, setDrafting] = useState(false);

  // fills the two fields; the officer still reads and posts it
  const draft = async () => {
    setDrafting(true);
    const r = await askAi("announcement", { notes });
    setDrafting(false);
    if (r.error) return setErrs({ ai: r.error });
    const [first, ...rest] = r.text.split("\n");
    setTitle(clean(first.trim(), RULES.eventName));
    setBody(clean(rest.join("\n").trim(), RULES.text));
    setErrs({});
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const next = { title: check(title, RULES.eventName), body: body.trim().length < 2 ? "Write your message." : "" };
    setErrs(next);
    if (next.title || next.body) return;
    if (!(await confirm({ title: "Post announcement?", message: "Every member will see it.", action: "Post" }))) return;
    const r = await db.from("announcements").insert({ title: title.trim(), body: body.trim(), pinned });
    if (r.error) return setErrs({ form: "Could not post it." });
    onClose(true);
  };

  return (
    <Modal title="New announcement" onClose={() => onClose(false)} wide>
      <form onSubmit={submit} noValidate>
        <label className="ap-extra">
          Write with AI (optional)
          <input
            value={notes}
            maxLength={300}
            placeholder="Short notes, for example: org shirt on Friday, 8:30 AM"
            onChange={(e) => setNotes(clean(e.target.value, { ...RULES.text, max: 300 }))}
          />
        </label>
        <button
          type="button"
          className="btn btn-line sm"
          onClick={draft}
          disabled={drafting || notes.trim().length < 5}
        >
          <Icon name="spark" size={16} /> {drafting ? "Writing..." : "Draft it"}
        </button>
        {errs.ai && (
          <p className="err" role="alert">
            {errs.ai}
          </p>
        )}
        <Field
          label="Title"
          value={title}
          onChange={setTitle}
          rule={RULES.eventName}
          error={errs.title}
          placeholder="Wear your org shirt on Friday"
        />
        <label className="ap-extra">
          Message
          <textarea
            rows={4}
            maxLength={RULES.text.max}
            value={body}
            onChange={(e) => setBody(clean(e.target.value, RULES.text))}
          />
          {errs.body && <small className="err">{errs.body}</small>}
        </label>
        <label className="ap-check">
          <input type="checkbox" checked={pinned} onChange={(e) => setPinned(e.target.checked)} /> Pin to the top
        </label>
        {errs.form && (
          <p className="err" role="alert">
            {errs.form}
          </p>
        )}
        <div className="ap-modal-actions">
          <button type="button" className="btn btn-line" onClick={() => onClose(false)}>
            Cancel
          </button>
          <button className="btn dark">Post</button>
        </div>
      </form>
    </Modal>
  );
}

export default function Announcements({ manage = false }: { manage?: boolean }) {
  const confirm = useConfirm();
  const { data, error, reload } = useQuery(fetchAnnouncements, ["announcements"], "news");
  const [adding, setAdding] = useState(false);

  if (!data)
    return error ? (
      <p className="ap-empty">Could not load announcements. Run the 004 database script.</p>
    ) : (
      <ListSkeleton />
    );

  const pin = async (a: Announcement) => {
    await db.from("announcements").update({ pinned: !a.pinned }).eq("id", a.id);
    reload();
  };
  const remove = async (a: Announcement) => {
    if (
      !(await confirm({
        title: "Delete announcement?",
        message: `"${a.title}" will be removed.`,
        action: "Delete",
        danger: true,
      }))
    )
      return;
    await db.from("announcements").delete().eq("id", a.id);
    reload();
  };

  return (
    <>
      <PageHead title="Announcements">
        {manage && (
          <button className="btn" onClick={() => setAdding(true)}>
            <Icon name="plus" size={18} />
            New announcement
          </button>
        )}
      </PageHead>
      {adding && (
        <NewAnnouncement
          onClose={(saved) => {
            setAdding(false);
            if (saved) reload();
          }}
        />
      )}
      <section className="ap-panel">
        <AnnouncementList
          items={data}
          action={
            manage
              ? (a) => (
                  <div className="ap-actions">
                    <button className="sm btn-line" onClick={() => pin(a)}>
                      {a.pinned ? "Unpin" : "Pin"}
                    </button>
                    <button className="sm btn-line" onClick={() => remove(a)}>
                      Delete
                    </button>
                  </div>
                )
              : undefined
          }
        />
      </section>
    </>
  );
}
