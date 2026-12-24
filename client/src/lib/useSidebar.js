import { useEffect, useState } from "react";

const KEY = "sidebar";
const DEFAULT_WIDTH = 208;
const SNAP_AT = 120; // dragging it narrower than this shrinks it to icons

export const SMALL_WIDTH = 60;
export const MIN_WIDTH = 170;
export const MAX_WIDTH = 360;

const clamp = (width) => Math.min(MAX_WIDTH, Math.max(MIN_WIDTH, Math.round(width)));

function readSaved() {
  try {
    const { width, isSmall } = JSON.parse(localStorage.getItem(KEY));
    return { width: clamp(Number(width) || DEFAULT_WIDTH), isSmall: isSmall === true };
  } catch {
    return { width: DEFAULT_WIDTH, isSmall: false }; // nothing saved yet
  }
}

// Remembers the sidebar's width in this browser, and whether it is shrunk to icons.
export function useSidebar() {
  const [{ width, isSmall }, setSidebar] = useState(readSaved);

  useEffect(() => {
    localStorage.setItem(KEY, JSON.stringify({ width, isSmall }));
  }, [width, isSmall]);

  return {
    isSmall,
    width: isSmall ? SMALL_WIDTH : width,
    // Shrinking keeps the old width, so opening it again goes back to the same size.
    resize: (next) =>
      setSidebar((now) => (next < SNAP_AT ? { ...now, isSmall: true } : { width: clamp(next), isSmall: false })),
    reset: () => setSidebar({ width: DEFAULT_WIDTH, isSmall: false }),
    toggle: () => setSidebar((now) => ({ ...now, isSmall: !now.isSmall })),
  };
}
