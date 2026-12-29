import { createClient } from "@supabase/supabase-js";

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const reply = (message: string, status = 200) => Response.json({ message }, { status });

/** Emails ticket reminders through Resend. Only signed-in officers can call this. */
export async function POST(request: Request) {
  const auth = request.headers.get("authorization") ?? "";
  if (!auth.startsWith("Bearer ")) return reply("Please log in again.", 401);
  // the database applies the caller's own permissions to every query below
  const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    global: { headers: { Authorization: auth } },
    auth: { persistSession: false },
  });
  const { data: user } = await db.auth.getUser(auth.slice(7));
  if (!user.user) return reply("Please log in again.", 401);
  const { data: me } = await db.from("profiles").select("role").eq("id", user.user.id).maybeSingle();
  if (me?.role !== "officer" && me?.role !== "admin") return reply("Only officers can send emails.", 403);

  const key = process.env.RESEND_API_KEY,
    from = process.env.EMAIL_FROM;
  if (!key || !from)
    return reply("Email is not set up yet. Add RESEND_API_KEY and EMAIL_FROM to .env.local, then restart.");

  const { eventId } = await request.json().catch(() => ({ eventId: "" }));
  const { data: event } = await db.from("events").select("name,date").eq("id", String(eventId)).maybeSingle();
  if (!event) return reply("Event not found.", 404);
  const { data: seats } = await db
    .from("attendees")
    .select("name,token,member_id")
    .eq("event_id", String(eventId))
    .eq("status", "registered")
    .not("member_id", "is", null)
    .limit(100);
  const ids = (seats ?? []).map((s) => s.member_id);
  if (!ids.length) return reply("No registered members to email for this event.");
  const { data: people } = await db.from("profiles").select("id,email").in("id", ids);
  const emails = new Map((people ?? []).map((p) => [p.id, p.email]));
  const site = process.env.NEXT_PUBLIC_SITE_URL || new URL(request.url).origin;

  const messages = (seats ?? [])
    .filter((s) => emails.get(s.member_id))
    .map((s) => ({
      from,
      to: emails.get(s.member_id),
      subject: `Reminder: ${event.name} on ${event.date}`,
      html: `<p>Hi ${esc(s.name)},</p><p>This is a reminder that <b>${esc(event.name)}</b> is on ${esc(event.date)}.</p><p><a href="${esc(site)}/ticket/${esc(s.token)}">Open your ticket</a></p>`,
    }));
  const sent = await fetch("https://api.resend.com/emails/batch", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "content-type": "application/json" },
    body: JSON.stringify(messages),
  });
  return sent.ok
    ? reply(`${messages.length} reminder${messages.length > 1 ? "s" : ""} sent.`)
    : reply("The email service refused the request. Check your key and sender address.", 502);
}
