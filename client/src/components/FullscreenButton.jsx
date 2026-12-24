import { Maximize, Minimize } from "lucide-react";
import { useSyncExternalStore } from "react";
import { IconButton } from "./IconButton.jsx";

function subscribe(onChange) {
  document.addEventListener("fullscreenchange", onChange);
  return () => document.removeEventListener("fullscreenchange", onChange);
}

export function FullscreenButton() {
  const isFullscreen = useSyncExternalStore(subscribe, () => document.fullscreenElement !== null);

  // Some browsers, such as Safari on iPhone, do not allow full screen.
  if (!document.fullscreenEnabled) return null;

  function toggle() {
    const change = isFullscreen ? document.exitFullscreen() : document.documentElement.requestFullscreen();
    change.catch(() => {}); // the browser refused, so nothing changes
  }

  return (
    <IconButton
      label={isFullscreen ? "Exit full screen" : "Full screen"}
      icon={isFullscreen ? Minimize : Maximize}
      onClick={toggle}
      className="text-muted hover:bg-hover hover:text-ink"
    />
  );
}
