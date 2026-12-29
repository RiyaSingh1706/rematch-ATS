import { X } from "lucide-react";
import { useLayoutEffect, useRef } from "react";
import { IconButton } from "./IconButton.jsx";

const SIZES = {
  small: "m-auto w-[min(28rem,calc(100vw-2rem))] rounded-xl p-5",
  wide: "m-auto w-[min(64rem,calc(100vw-2rem))] rounded-xl p-5",
  // Almost as big as the window, for a lot of details.
  large: "m-auto h-[calc(100dvh-2rem)] max-h-none w-[min(76rem,calc(100vw-2rem))] max-w-none rounded-xl p-5 md:px-6",
};

// Uses the browser's own <dialog>, which handles focus, the Esc key and the dark backdrop.
export function Modal({ title, onClose, size = "small", children }) {
  const dialog = useRef(null);

  // A layout effect closes the dialog before it leaves the page, so the browser can give the focus back.
  useLayoutEffect(() => {
    const element = dialog.current;
    element.showModal();
    return () => element.close();
  }, []);

  return (
    <dialog
      ref={dialog}
      aria-label={title}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      className={`border border-line bg-surface text-ink shadow-xl backdrop:bg-black/40 ${SIZES[size]}`}
    >
      <div className="flex items-start justify-between gap-4">
        <h2 className="text-base font-semibold">{title}</h2>
        {size !== "small" && (
          <IconButton label="Close" icon={X} onClick={onClose} className="-mt-1 shrink-0 text-muted hover:bg-hover hover:text-ink" />
        )}
      </div>
      {children}
    </dialog>
  );
}
