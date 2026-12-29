import { db } from "@/lib/supabase";
import { todayISO } from "@/features/events/status";

export type ChatMessage = { role: "user" | "assistant"; content: string };
export type Task = "chat" | "summary" | "announcement" | "feedback" | "excuses";

/** Calls our own /api/ai. The AI key stays on the server and never reaches the browser. */
export async function askAi(
  task: Task,
  extra: { messages?: ChatMessage[]; notes?: string; area?: "staff" | "member" } = {},
) {
  try {
    const { data } = await db.auth.getSession();
    const response = await fetch("/api/ai", {
      method: "POST",
      headers: { "content-type": "application/json", authorization: `Bearer ${data.session?.access_token ?? ""}` },
      body: JSON.stringify({ task, today: todayISO(), ...extra }),
    });
    const result = (await response.json()) as { text?: string; message?: string };
    return response.ok && result.text
      ? { text: result.text, error: "" }
      : { text: "", error: result.message ?? "The assistant did not answer." };
  } catch {
    return { text: "", error: "Could not reach the assistant. Check your connection." };
  }
}
