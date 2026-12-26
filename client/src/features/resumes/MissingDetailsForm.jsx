import { useState } from "react";
import { Button } from "../../components/Button.jsx";
import { TextField } from "../../components/Field.jsx";

// Some resumes have no email address. The person can type it instead of fixing the file.
export function MissingDetailsForm({ retry }) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");

  function handleSubmit(event) {
    event.preventDefault();
    retry.mutate({ ...(name.trim() && { name: name.trim() }), ...(email.trim() && { email: email.trim() }) });
  }

  return (
    <form onSubmit={handleSubmit} className="mt-3 grid max-w-xl items-end gap-3 sm:grid-cols-[1fr_1fr_auto]">
      <TextField label="Email" type="email" required value={email} onChange={setEmail} />
      <TextField label="Name, if it was missing" value={name} onChange={setName} maxLength={120} />
      <Button variant="primary" type="submit" disabled={retry.isPending}>
        {retry.isPending ? "Saving" : "Save and add"}
      </Button>
    </form>
  );
}
