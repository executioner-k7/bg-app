import { chat } from "@/lib/llm/openai";

// Extracts the interviewer's most recent complete question from the transcript tail.
export async function POST(req) {
  const { transcript = "", previousQuestion = "" } = await req.json();
  try {
    const raw = await chat(
      [
        {
          role: "system",
          content:
            "You analyse a live transcript of a single speaker (the interviewer), with no speaker labels. " +
            "Find their MOST RECENT complete question or request for the candidate to explain/describe something (it may not end with a question mark). " +
            "Ignore small talk like 'how are you', 'can you hear me', 'does that make sense'. " +
            "If it is a follow-up like 'why is that?', rewrite it as a standalone question using the earlier context. " +
            "If the candidate has not been asked a new real question, return null. " +
            'Reply ONLY with JSON: {"question": string | null}.',
        },
        {
          role: "user",
          content: `Previous detected question: ${previousQuestion || "none"}\n\nTranscript:\n${transcript.slice(-1500)}`,
        },
      ],
      { json: true }
    );
    const question = JSON.parse(raw).question;
    return Response.json({ question: typeof question === "string" && question.trim() ? question.trim() : null });
  } catch (e) {
    return Response.json({ error: e.message }, { status: 500 });
  }
}
