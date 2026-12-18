// Server-only OpenAI helper. Key comes from OPENAI_API_KEY in .env.local.
const MODEL = process.env.OPENAI_MODEL || "gpt-4o-mini";

async function post(body) {
  const key = process.env.OPENAI_API_KEY;
  if (!key) throw new Error("OPENAI_API_KEY is not set in .env.local");
  const res = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({ model: MODEL, ...body }),
  });
  if (!res.ok) throw new Error(`OpenAI ${res.status}: ${await res.text()}`);
  return res;
}

/** Single-shot completion. Pass json: true to force JSON output. */
export async function chat(messages, { json = false } = {}) {
  const res = await post({
    messages,
    ...(json && { response_format: { type: "json_object" } }),
  });
  const data = await res.json();
  return data.choices?.[0]?.message?.content ?? "";
}

/** Returns a ReadableStream of plain text tokens parsed from SSE. */
export async function chatStream(messages) {
  const res = await post({ messages, stream: true });
  const decoder = new TextDecoder();
  const encoder = new TextEncoder();
  let buffer = "";
  return res.body.pipeThrough(
    new TransformStream({
      transform(chunk, controller) {
        buffer += decoder.decode(chunk, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop();
        for (const line of lines) {
          const l = line.trim();
          if (!l.startsWith("data:")) continue;
          const data = l.slice(5).trim();
          if (!data || data === "[DONE]") continue;
          try {
            const token = JSON.parse(data).choices?.[0]?.delta?.content;
            if (token) controller.enqueue(encoder.encode(token));
          } catch {}
        }
      },
    })
  );
}
