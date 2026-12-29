/** The only file that talks to the AI provider (Groq). Change provider or model here. */
export type Tool = {
  name: string;
  description: string;
  input_schema: { type: "object"; properties: Record<string, object>; required?: string[] };
};
type ToolCall = { id: string; type: "function"; function: { name: string; arguments: string } };
type Turn =
  | { role: "system" | "user" | "assistant"; content: string }
  | { role: "assistant"; content: string; tool_calls: ToolCall[] }
  | { role: "tool"; tool_call_id: string; name: string; content: string };

export class AiError extends Error {}

const MAX_ROUNDS = 4;
/** Keeps one question within Groq's small per-minute token allowance on the free plan. */
export const MAX_RECORD_CHARS = 9_000;

function explain(status: number) {
  if (status === 401) return "The AI key was refused. Check GROQ_API_KEY.";
  if (status === 429) return "The free AI limit is used up for now. Wait a minute and try again, or try tomorrow.";
  if (status === 413) return "That question needs too much data. Ask about one event or one person.";
  return "The AI service returned an error. Try again.";
}

export async function ask(options: {
  system: string;
  messages: { role: "user" | "assistant"; content: string }[];
  tools?: Tool[];
  run?: (name: string, input: Record<string, unknown>) => Promise<unknown>;
}) {
  const key = process.env.GROQ_API_KEY;
  if (!key) throw new AiError("The AI is not set up yet. Add GROQ_API_KEY to .env.local (or to Vercel), then restart.");
  const messages: Turn[] = [{ role: "system", content: options.system }, ...options.messages];
  const tools = options.tools?.map(({ name, description, input_schema }) => ({
    type: "function",
    function: { name, description, parameters: input_schema },
  }));

  for (let round = 0; round < MAX_ROUNDS; round++) {
    const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: { authorization: `Bearer ${key}`, "content-type": "application/json" },
      body: JSON.stringify({
        model: process.env.AI_MODEL || "openai/gpt-oss-120b",
        max_completion_tokens: 1500,
        reasoning_effort: "low",
        messages,
        ...(tools && { tools }),
      }),
    });
    if (!response.ok) {
      console.error("AI request failed", response.status, await response.text());
      throw new AiError(explain(response.status));
    }
    const reply = (await response.json()) as {
      choices: { message: { content: string | null; tool_calls?: ToolCall[] } }[];
    };
    const message = reply.choices[0]?.message;
    const calls = message?.tool_calls;
    if (!calls?.length || !options.run) {
      const text = message?.content?.trim();
      if (!text) throw new AiError("The AI could not answer that. Try asking another way.");
      return text;
    }
    // the model asked for records: fetch them and continue the same conversation
    messages.push({ role: "assistant", content: message.content ?? "", tool_calls: calls });
    for (const call of calls) {
      const value = await Promise.resolve()
        .then(() => options.run!(call.function.name, JSON.parse(call.function.arguments || "{}") ?? {}))
        .catch(() => ({ error: "Could not read those records." }));
      messages.push({
        role: "tool",
        tool_call_id: call.id,
        name: call.function.name,
        content: JSON.stringify(value).slice(0, MAX_RECORD_CHARS),
      });
    }
  }
  throw new AiError("That question needed too many steps. Try a narrower one.");
}
