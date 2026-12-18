"use client";

import CodeEditor from "@/components/CodeEditor";
import LivePanel from "@/components/LivePanel";
import { useLive } from "@/components/LiveMode";

export default function Home() {
  const { live } = useLive();
  return live ? <LivePanel /> : <CodeEditor />;
}
