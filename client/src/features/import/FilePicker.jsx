import { Download, FileUp } from "lucide-react";
import { buttonStyles } from "../../components/buttonStyles.js";
import { DropZone } from "../../components/DropZone.jsx";

export function FilePicker({ onPick, isChecking, error }) {
  return (
    <DropZone
      title="Drop your CSV file here"
      message="We check it first and show you the result. Nothing is saved until you say so."
      icon={FileUp}
      buttonLabel={isChecking ? "Checking" : "Choose a file"}
      inputLabel="CSV file"
      accept=".csv,text/csv"
      isBusy={isChecking}
      error={error}
      onFiles={([file]) => onPick(file)}
    >
      <a href="/candidate-template.csv" download className={buttonStyles()}>
        <Download size={16} aria-hidden="true" />
        Download a template
      </a>
    </DropZone>
  );
}
