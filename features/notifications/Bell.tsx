"use client";
import Link from "next/link";
import { useState } from "react";
import { db } from "@/lib/supabase";
import { unwrap, useQuery } from "@/features/live/useQuery";
import Icon from "@/features/ui/Icon";
import { useCurrentProfile } from "@/features/auth/ProfileContext";

type Note = { id: string; title: string; body: string; link: string; read: boolean; created_at: string };

export default function Bell() {
  const me = useCurrentProfile();
  const { data, reload } = useQuery(
    () =>
      unwrap<Note[]>(
        db
          .from("notifications")
          .select("id,title,body,link,read,created_at")
          .eq("user_id", me.id)
          .order("created_at", { ascending: false })
          .limit(30),
      ),
    ["notifications"],
    "bell",
  );
  const [open, setOpen] = useState(false);
  const unread = (data ?? []).filter((n) => !n.read).length;

  const markRead = async () => {
    if (!unread) return;
    await db.from("notifications").update({ read: true }).eq("user_id", me.id).eq("read", false);
    reload();
  };
  const clear = async () => {
    await db.from("notifications").delete().eq("user_id", me.id);
    reload();
  };
  const toggle = () => {
    if (open) markRead();
    setOpen(!open);
  };

  return (
    <div
      className="ap-bell"
      onBlur={(e) => {
        if (open && !e.currentTarget.contains(e.relatedTarget)) toggle();
      }}
    >
      <button className="ap-tool" onClick={toggle} aria-label={`Notifications, ${unread} new`} aria-expanded={open}>
        <Icon name="bell" size={20} />
        {unread > 0 && <em>{unread}</em>}
      </button>
      {open && (
        <div className="ap-bell-panel" tabIndex={-1}>
          {!data?.length ? (
            <p className="ap-muted">No notifications yet.</p>
          ) : (
            data.map((n) => (
              <Link key={n.id} href={n.link || "#"} className={n.read ? "" : "new"} onClick={toggle}>
                <b>{n.title}</b>
                <small>{n.body}</small>
                <small>{new Date(n.created_at).toLocaleString()}</small>
              </Link>
            ))
          )}
          {!!data?.length && (
            <button className="sm btn-line" onClick={clear}>
              Clear all
            </button>
          )}
        </div>
      )}
    </div>
  );
}
