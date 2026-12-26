import { useRef, useState } from "react";
import { Button } from "./Button.jsx";

// A box to drop files on, with a button that does the same thing.
export function DropZone({ title, message, icon: Icon, buttonLabel, inputLabel, accept, multiple, isBusy, error, onFiles, children }) {
  const input = useRef(null);
  const [isOver, setIsOver] = useState(false);

  function pick(files) {
    if (files.length && !isBusy) onFiles([...files]);
  }

  return (
    <div
      onDragOver={(event) => {
        event.preventDefault();
        setIsOver(true);
      }}
      onDragLeave={() => setIsOver(false)}
      onDrop={(event) => {
        event.preventDefault();
        setIsOver(false);
        pick(event.dataTransfer.files);
      }}
      className={`rounded-xl border border-dashed px-6 py-12 text-center ${
        isOver ? "border-accent bg-accent-soft" : "border-control bg-surface"
      }`}
    >
      <p className="text-base font-semibold">{title}</p>
      <p className="mt-1 text-muted">{message}</p>
      <div className="mt-4 flex flex-wrap justify-center gap-2">
        <Button variant="primary" disabled={isBusy} onClick={() => input.current.click()}>
          <Icon size={16} aria-hidden="true" />
          {buttonLabel}
        </Button>
        {children}
      </div>
      <input
        ref={input}
        type="file"
        accept={accept}
        multiple={multiple}
        aria-label={inputLabel}
        className="hidden"
        onChange={(event) => {
          pick(event.target.files);
          event.target.value = ""; // so the same file can be chosen again after fixing it
        }}
      />
      {error && (
        <p role="alert" className="mt-4 text-danger">
          {error.message}
        </p>
      )}
    </div>
  );
}
