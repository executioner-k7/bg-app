"use client";

import { useEffect, useRef, useState } from "react";
import { mightContainQuestion } from "@/lib/interview/prefilter";

const TAIL_CHARS = 300;

/**
 * Debounced detection of the last question in the transcript.
 * Runs after a pause once the recent text looks question-like.
 * In-flight requests are NOT cancelled when new speech arrives; a newer request
 * simply supersedes an older one (latest wins). Only unmount aborts.
 */
export function useLastQuestion({ transcript, delay = 1200 }) {
  const [question, setQuestion] = useState("");
  const [error, setError] = useState("");
  const lastChecked = useRef("");
  const current = useRef("");
  const seq = useRef(0);
  const ctrl = useRef(new AbortController());

  useEffect(() => {
    current.current = question;
  }, [question]);

  useEffect(() => {
    const controller = (ctrl.current = new AbortController());
    return () => controller.abort();
  }, []);

  useEffect(() => {
    if (!mightContainQuestion(transcript.slice(-TAIL_CHARS))) return;
    if (lastChecked.current === transcript) return;

    const timer = setTimeout(async () => {
      lastChecked.current = transcript;
      const id = ++seq.current;
      try {
        const res = await fetch("/api/question", {
          method: "POST",
          signal: ctrl.current.signal,
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ transcript, previousQuestion: current.current }),
        });
        const data = await res.json();
        if (id !== seq.current) return; // a newer request superseded this one
        if (!res.ok) throw new Error(data.error);
        setError("");
        if (data.question) setQuestion(data.question);
      } catch (e) {
        if (e.name !== "AbortError" && id === seq.current) setError(e.message);
      }
    }, delay);
    return () => clearTimeout(timer);
  }, [transcript, delay]);

  return { question, setQuestion, error };
}
