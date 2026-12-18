"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { SpeechmaticsRealtime } from "@/lib/speechmatics/client";

/** Joins new text onto the transcript, without a space before punctuation. */
function appendText(prev, text) {
  if (!prev) return text;
  return prev + (/^[.,!?;:]/.test(text) ? "" : " ") + text;
}

/** status: "idle" | "connecting" | "listening" */
export function useTranscription(options = {}) {
  const [status, setStatus] = useState("idle");
  const [transcript, setTranscript] = useState(""); // full session text
  const [partial, setPartial] = useState("");
  const [error, setError] = useState("");
  const clientRef = useRef(null);
  const optionsRef = useRef(options);
  useEffect(() => {
    optionsRef.current = options;
  });

  const start = useCallback(() => {
    setError("");
    setTranscript("");
    setPartial("");
    setStatus("connecting");
    const client = new SpeechmaticsRealtime({
      ...optionsRef.current,
      onStarted: () => setStatus("listening"),
      onPartial: setPartial,
      onFinal: (text) => {
        setTranscript((prev) => appendText(prev, text));
        setPartial("");
      },
      onError: setError,
      onClose: () => {
        setStatus("idle");
        setPartial("");
      },
    });
    clientRef.current = client;
    client.start();
  }, []);

  const stop = useCallback(() => clientRef.current?.stop(), []);
  useEffect(() => () => clientRef.current?.stop(), []);

  return { status, transcript, partial, error, start, stop };
}
