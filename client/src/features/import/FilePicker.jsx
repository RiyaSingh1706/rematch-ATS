import { Download, FileUp } from "lucide-react";
import { useRef, useState } from "react";
import { Button } from "../../components/Button.jsx";
import { buttonStyles } from "../../components/buttonStyles.js";

export function FilePicker({ onPick, isChecking, error }) {
  const input = useRef(null);
  const [isOver, setIsOver] = useState(false);

  function handleDrop(event) {
    event.preventDefault();
    setIsOver(false);
    const [file] = event.dataTransfer.files;
    if (file && !isChecking) onPick(file);
  }

  return (
    <div
      onDragOver={(event) => {
        event.preventDefault();
        setIsOver(true);
      }}
      onDragLeave={() => setIsOver(false)}
      onDrop={handleDrop}
      className={`rounded-xl border border-dashed px-6 py-12 text-center ${
        isOver ? "border-accent bg-accent-soft" : "border-control bg-surface"
      }`}
    >
      <p className="text-base font-semibold">Drop your CSV file here</p>
      <p className="mt-1 text-muted">We check it first and show you the result. Nothing is saved until you say so.</p>
      <div className="mt-4 flex flex-wrap justify-center gap-2">
        <Button variant="primary" disabled={isChecking} onClick={() => input.current.click()}>
          <FileUp size={16} aria-hidden="true" />
          {isChecking ? "Checking" : "Choose a file"}
        </Button>
        <a href="/candidate-template.csv" download className={buttonStyles()}>
          <Download size={16} aria-hidden="true" />
          Download a template
        </a>
      </div>
      <input
        ref={input}
        type="file"
        accept=".csv,text/csv"
        aria-label="CSV file"
        className="hidden"
        onChange={(event) => {
          const [file] = event.target.files;
          event.target.value = ""; // so the same file can be chosen again after fixing it
          if (file) onPick(file);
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
