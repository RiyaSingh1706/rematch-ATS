import { useState } from "react";
import { Button } from "../../components/Button.jsx";
import { TextArea } from "../../components/Field.jsx";
import { Panel } from "../../components/Panel.jsx";

const MIN_LETTERS = 100;

/** The first step of a new role: paste the job description, or start with an empty form. */
export function PasteStep({ parse, onSkip }) {
  const [text, setText] = useState("");

  function handleSubmit(event) {
    event.preventDefault();
    parse.mutate(text);
  }

  return (
    <Panel title="Paste the job description">
      <form onSubmit={handleSubmit}>
        <TextArea
          label="AI finds the requirements, and you can correct them in the next step."
          rows={16}
          required
          minLength={MIN_LETTERS}
          maxLength={20000}
          value={text}
          onChange={setText}
        />
        {parse.isError && (
          <p role="alert" className="mt-2 text-danger">
            {parse.error.message}
          </p>
        )}
        <div className="mt-4 flex flex-wrap gap-2">
          <Button type="submit" variant="primary" disabled={parse.isPending || text.trim().length < MIN_LETTERS}>
            {parse.isPending ? "Reading, this takes a few seconds" : "Find the requirements"}
          </Button>
          <Button disabled={parse.isPending} onClick={onSkip}>
            Fill it in myself
          </Button>
        </div>
      </form>
    </Panel>
  );
}
