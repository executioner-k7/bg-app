import { chatStream } from "@/lib/llm/openai";

export async function POST(req) {
  const { question, transcript = "" } = await req.json();
  if (!question) return Response.json({ error: "question required" }, { status: 400 });
  try {
    const stream = await chatStream([
      {
        role: "system",
        content:
          "You are helping a candidate in a live job interview. Give a concise, confident, " +
          "interview-ready answer in first person (4-8 sentences max). Use the transcript for context.",
      },
      {
        role: "user",
        content: `Transcript so far:\n${transcript.slice(-1500)}\n\nQuestion: ${question}`,
      },
    ]);
    return new Response(stream, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
  } catch (e) {
    return Response.json({ error: e.message }, { status: 500 });
  }
}
