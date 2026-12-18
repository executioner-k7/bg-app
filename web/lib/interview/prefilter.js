const CUES =
  /\?|\b(what|why|how|when|where|which|who|explain|describe|tell me|walk me|talk about|can you|could you|would you|do you|have you|difference|compare)\b/i;

/** Cheap check so the LLM is only called when the latest turn might hold a question. */
export function mightContainQuestion(text) {
  return CUES.test(text || "");
}
