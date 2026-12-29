import { createClient } from "@supabase/supabase-js";
import { AiError } from "@/features/ai/server/llm";
import * as tasks from "@/features/ai/server/tasks";

export const maxDuration = 60;

const reply = (body: object, status = 200) => Response.json(body, { status });

// A simple brake against someone pressing the button over and over. Set a spend limit at the provider too.
const recent = new Map<string, number[]>();
function tooFast(user: string) {
  const now = Date.now();
  const list = (recent.get(user) ?? []).filter((t) => now - t < 5 * 60_000);
  list.push(now);
  recent.set(user, list);
  return list.length > 20;
}

export async function POST(request: Request) {
  const auth = request.headers.get("authorization") ?? "";
  if (!auth.startsWith("Bearer ")) return reply({ message: "Please log in again." }, 401);
  // the database applies the caller's own permissions to every query below
  const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    global: { headers: { Authorization: auth } },
    auth: { persistSession: false },
  });
  const { data: user } = await db.auth.getUser(auth.slice(7));
  if (!user.user) return reply({ message: "Please log in again." }, 401);
  const { data: me } = await db.from("profiles").select("role").eq("id", user.user.id).maybeSingle();
  const staff = me?.role === "officer" || me?.role === "admin";
  if (!staff && me?.role !== "member") return reply({ message: "Your account is not approved yet." }, 403);
  if (tooFast(user.user.id)) return reply({ message: "Too many requests. Wait a few minutes." }, 429);

  const body = (await request.json().catch(() => ({}))) as {
    task?: string;
    today?: string;
    area?: string;
    notes?: unknown;
    messages?: unknown;
  };
  const today = /^\d{4}-\d{2}-\d{2}$/.test(body.today ?? "") ? body.today! : new Date().toISOString().slice(0, 10);
  if (body.task !== "chat" && !staff) return reply({ message: "Only officers can use this." }, 403);

  try {
    switch (body.task) {
      case "chat": {
        const messages = (Array.isArray(body.messages) ? body.messages : [])
          .slice(-11)
          .filter(
            (m): m is { role: "user" | "assistant"; content: string } =>
              (m?.role === "user" || m?.role === "assistant") && typeof m.content === "string",
          )
          .map((m) => ({ role: m.role, content: m.content.slice(0, 4000) }));
        while (messages[0]?.role === "assistant") messages.shift();
        if (messages.at(-1)?.role !== "user") return reply({ message: "Type a question first." }, 400);
        // officers looking at the member pages get the member assistant
        return reply({ text: await tasks.chat(db, today, staff && body.area !== "member", messages) });
      }
      case "summary":
        return reply({ text: await tasks.summary(db, today) });
      case "announcement": {
        const notes = typeof body.notes === "string" ? body.notes.trim().slice(0, 1000) : "";
        if (notes.length < 5) return reply({ message: "Write a few words about the announcement first." }, 400);
        return reply({ text: await tasks.announcement(notes) });
      }
      case "feedback":
        return reply({ text: await tasks.feedback(db) });
      case "excuses":
        return reply({ text: await tasks.excuses(db) });
      default:
        return reply({ message: "Unknown request." }, 400);
    }
  } catch (e) {
    if (!(e instanceof AiError)) console.error(e);
    return reply({ message: e instanceof AiError ? e.message : "Something went wrong. Try again." }, 502);
  }
}
