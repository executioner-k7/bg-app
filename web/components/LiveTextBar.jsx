import { cn } from "@/lib/utils";

/** Single-line live text pill; newest text stays visible, older text clips on the left. */
export default function LiveTextBar({ finalText, partial, className }) {
  const empty = !finalText && !partial;
  return (
    <div
      className={cn(
        "flex h-12 min-w-0 flex-1 items-center justify-end overflow-hidden whitespace-nowrap rounded-full border bg-card px-5 text-base shadow-sm",
        className
      )}
    >
      {empty ? (
        <span className="text-muted-foreground">Live transcript…</span>
      ) : (
        <>
          <span>{finalText}</span>
          <span className="text-muted-foreground">{partial}</span>
        </>
      )}
    </div>
  );
}
