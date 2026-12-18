"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/** Streams an answer for `question`; restarts whenever the question changes. */
export function useAnswer({ question, transcript }) {
  const [answer, setAnswer] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const ctrlRef = useRef(null);
  const transcriptRef = useRef(transcript);
  useEffect(() => {
    transcriptRef.current = transcript;
  }, [transcript]);

  const generate = useCallback(async (q) => {
    ctrlRef.current?.abort();
    if (!q) return;
    const ctrl = new AbortController();
    ctrlRef.current = ctrl;
    setAnswer("");
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/answer", {
        method: "POST",
        signal: ctrl.signal,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: q, transcript: transcriptRef.current }),
      });
      if (!res.ok) throw new Error((await res.json()).error || "Request failed");
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        setAnswer((a) => a + decoder.decode(value, { stream: true }));
      }
    } catch (e) {
      if (e.name !== "AbortError") setError(e.message);
    } finally {
      if (ctrlRef.current === ctrl) setLoading(false);
    }
  }, []);

  useEffect(() => {
    const t = setTimeout(() => generate(question), 0);
    return () => {
      clearTimeout(t);
      ctrlRef.current?.abort();
    };
  }, [question, generate]);

  return { answer, loading, error, regenerate: () => generate(question) };
}
