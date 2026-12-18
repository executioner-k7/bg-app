"use client";

export default function QnAPanel({ question, answer, loading, error, onRegenerate }) {
  return (
    <section className="flex min-h-0 flex-col gap-3 rounded-xl border bg-card p-4">
      <div>
        <h2 className="mb-1 text-sm font-medium text-muted-foreground">Last question</h2>
        <p className="font-medium">{question || "Waiting for a question…"}</p>
      </div>
      <div className="flex min-h-0 flex-1 flex-col">
        <div className="mb-1 flex items-center justify-between">
          <h2 className="text-sm font-medium text-muted-foreground">
            Suggested answer {loading && "· generating…"}
          </h2>
          {question && (
            <div className="flex gap-3 text-xs">
              <button onClick={onRegenerate} className="underline">Regenerate</button>
              <button onClick={() => navigator.clipboard.writeText(answer)} className="underline">
                Copy
              </button>
            </div>
          )}
        </div>
        <p className="flex-1 overflow-y-auto whitespace-pre-wrap text-sm leading-relaxed">{answer}</p>
        {error && <p className="text-sm text-red-500">{error}</p>}
      </div>
    </section>
  );
}
