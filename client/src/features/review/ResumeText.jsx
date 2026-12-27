import { useEffect, useRef } from "react";
import { Highlight } from "../../components/Highlight.jsx";

/** The original resume. The quote of the chosen skill is marked and scrolled into view. */
export function ResumeText({ text, quote }) {
  const box = useRef(null);

  useEffect(() => {
    const mark = box.current.querySelector("mark");
    if (!mark) return;
    const middle = mark.offsetTop - box.current.clientHeight / 2;
    box.current.scrollTo({ top: middle, behavior: "smooth" });
  }, [quote]);

  return (
    <section
      aria-label="Original resume"
      className="flex max-h-[60vh] flex-col rounded-xl border border-line bg-surface lg:sticky lg:top-4 lg:max-h-[calc(100vh-2rem)]"
    >
      <h2 className="border-b border-line px-4 py-3 text-base font-semibold md:px-5">Original resume</h2>
      <pre
        ref={box}
        tabIndex={0}
        className="relative overflow-y-auto px-4 py-4 font-sans whitespace-pre-wrap md:px-5"
      >
        <Highlight text={text} words={quote ? [quote] : []} />
      </pre>
    </section>
  );
}
