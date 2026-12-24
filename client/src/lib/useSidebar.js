import { useState } from "react";

const KEY = "sidebar";

// Remembers in this browser whether the sidebar is small.
export function useSidebar() {
  const [isSmall, setIsSmall] = useState(() => localStorage.getItem(KEY) === "small");

  function toggleSidebar() {
    localStorage.setItem(KEY, isSmall ? "full" : "small");
    setIsSmall(!isSmall);
  }

  return { isSmall, toggleSidebar };
}
