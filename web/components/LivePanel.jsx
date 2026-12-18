"use client";

import LiveTextBar from "@/components/LiveTextBar";
import RecordButton from "@/components/RecordButton";
import TranscriptPanel from "@/components/TranscriptPanel";
import QnAPanel from "@/components/QnAPanel";
import { useTranscription } from "@/hooks/useTranscription";
import { useLastQuestion } from "@/hooks/useLastQuestion";
import { useAnswer } from "@/hooks/useAnswer";

export default function LivePanel() {
  const { status, transcript, partial, error, start, stop } = useTranscription();
  const { question, error: questionError } = useLastQuestion({ transcript });
  const qa = useAnswer({ question, transcript });

  return (
    <div className="flex h-full flex-col">
      <header className="border-b bg-background/80 px-4 py-3 backdrop-blur">
        <div className="mx-auto flex items-center gap-3">
          <LiveTextBar finalText={transcript} partial={partial} />
          <RecordButton status={status} onStart={start} onStop={stop} />
        </div>
        {(error || questionError) && (
          <p className="mx-auto mt-2 text-sm text-red-500">{error || questionError}</p>
        )}
      </header>
      <main className="mx-auto grid min-h-0 w-full flex-1 gap-4 p-4">
        {/* <TranscriptPanel transcript={transcript} partial={partial} /> */}
        <QnAPanel
          question={question}
          answer={qa.answer}
          loading={qa.loading}
          error={qa.error}
          onRegenerate={qa.regenerate}
        />
      </main>
    </div>
  );
}
