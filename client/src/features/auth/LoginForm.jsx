import { Eye, EyeOff } from "lucide-react";
import { useState } from "react";
import { Button } from "../../components/Button.jsx";
import { useLogin } from "./queries.js";

const INPUT = "h-11 w-full rounded-lg border border-control bg-surface px-3 placeholder:text-muted";

function PasswordInput({ value, onChange }) {
  const [isVisible, setIsVisible] = useState(false);
  const Icon = isVisible ? EyeOff : Eye;

  return (
    <div className="relative">
      <input
        id="password"
        type={isVisible ? "text" : "password"}
        autoComplete="current-password"
        placeholder="Your password"
        required
        maxLength={200}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className={`${INPUT} pr-11`}
      />
      <button
        type="button"
        aria-label={isVisible ? "Hide password" : "Show password"}
        onClick={() => setIsVisible(!isVisible)}
        className="absolute top-1/2 right-1.5 flex size-8 -translate-y-1/2 items-center justify-center rounded-md text-muted hover:text-ink"
      >
        <Icon size={16} aria-hidden="true" />
      </button>
    </div>
  );
}

function RememberSwitch({ isOn, onChange }) {
  return (
    <label className="flex w-fit cursor-pointer items-center gap-2.5">
      <input
        type="checkbox"
        role="switch"
        checked={isOn}
        onChange={(event) => onChange(event.target.checked)}
        className="peer sr-only"
      />
      <span
        aria-hidden="true"
        className="h-5 w-9 rounded-full border border-control bg-surface p-0.5 transition-colors peer-checked:border-accent peer-checked:bg-accent peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-accent *:block *:size-3.5 *:rounded-full *:bg-control *:transition-transform motion-reduce:*:transition-none peer-checked:*:translate-x-4 peer-checked:*:bg-surface"
      >
        <span />
      </span>
      Remember me for 30 days
    </label>
  );
}

export function LoginForm() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(false);
  const login = useLogin();

  function handleSubmit(event) {
    event.preventDefault();
    login.mutate({ email, password, remember });
  }

  return (
    <form onSubmit={handleSubmit} className="grid gap-5">
      <div className="grid gap-1.5">
        <label htmlFor="email" className="font-medium">
          Email
        </label>
        <input
          id="email"
          type="email"
          autoComplete="username"
          placeholder="you@company.com"
          required
          maxLength={200}
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          className={INPUT}
        />
      </div>
      <div className="grid gap-1.5">
        <label htmlFor="password" className="font-medium">
          Password
        </label>
        <PasswordInput value={password} onChange={setPassword} />
      </div>
      <RememberSwitch isOn={remember} onChange={setRemember} />
      {login.isError && (
        <p role="alert" className="rounded-lg bg-danger-soft px-3 py-2 text-danger">
          {login.error.message}
        </p>
      )}
      <Button type="submit" variant="primary" disabled={login.isPending} className="h-11 w-full">
        {login.isPending ? "Signing in" : "Sign in"}
      </Button>
      <p className="text-center text-balance text-muted">No account or forgot your password? Ask your admin.</p>
    </form>
  );
}
