"use client";

import { useEffect, useRef } from "react";

export default function TranscriptPanel({ transcript, partial }) {
  const endRef = useRef(null);
  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [transcript, partial]);

  return (
    <section className="flex min-h-0 flex-col rounded-xl border bg-card p-4">
      <h2 className="mb-2 text-sm font-medium text-muted-foreground">Full transcript</h2>
      <div className="flex-1 overflow-y-auto text-sm leading-relaxed">
        {!transcript && !partial && <p className="text-muted-foreground">Nothing yet…</p>}
        <p>
          {transcript}
          {partial && <span className="text-muted-foreground"> {partial}</span>}
        </p>
        <div ref={endRef} />
      </div>
    </section>
  );
}
