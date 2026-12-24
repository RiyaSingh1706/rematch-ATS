import { useEffect, useRef } from "react";

// run(value) waits for a short pause before calling the latest callback.
// flush() calls it straight away if something is still waiting.
export function useDebounced(callback, delay = 300) {
  const latest = useRef(callback);
  const pending = useRef(null);

  useEffect(() => {
    latest.current = callback;
  });
  useEffect(() => () => clearTimeout(pending.current?.timer), []);

  function flush() {
    if (!pending.current) return;
    const { timer, value } = pending.current;
    clearTimeout(timer);
    pending.current = null;
    latest.current(value);
  }

  function run(value) {
    clearTimeout(pending.current?.timer);
    pending.current = { value, timer: setTimeout(flush, delay) };
  }

  return { run, flush };
}
