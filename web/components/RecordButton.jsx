export default function RecordButton({ status, onStart, onStop }) {
  const active = status !== "idle";
  const listening = status === "listening";
  return (
    <button
      onClick={active ? onStop : onStart}
      disabled={status === "connecting"}
      className={`flex h-12 shrink-0 items-center gap-2 rounded-full px-6 font-medium shadow-sm transition-colors disabled:opacity-60 ${
        active
          ? "bg-red-500 text-white hover:bg-red-600"
          : "bg-primary text-primary-foreground hover:opacity-90"
      }`}
    >
      <span
        className={`size-2.5 rounded-full bg-current ${listening ? "animate-pulse" : ""}`}
      />
      {status === "connecting" ? "Connecting…" : active ? "Stop" : "Start"}
    </button>
  );
}
