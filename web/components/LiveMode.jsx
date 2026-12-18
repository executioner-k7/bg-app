"use client";

import { createContext, useContext, useState } from "react";

const LiveContext = createContext(null);

export function LiveProvider({ children }) {
  const [live, setLive] = useState(false);

  return (
    <LiveContext.Provider value={{ live, toggleLive: () => setLive((on) => !on) }}>
      {children}
    </LiveContext.Provider>
  );
}

export function useLive() {
  const context = useContext(LiveContext);
  if (!context) {
    throw new Error("useLive must be used within LiveProvider");
  }
  return context;
}
