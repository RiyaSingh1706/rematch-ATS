import { Button } from "./Button.jsx";

function Message({ title, children, action, role }) {
  return (
    <div role={role} className="px-6 py-16 text-center">
      <p className="text-base font-semibold">{title}</p>
      <p className="mx-auto mt-1 max-w-md text-muted">{children}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function EmptyState({ title, message, action }) {
  return (
    <Message title={title} action={action}>
      {message}
    </Message>
  );
}

export function ErrorState({ title, error, onRetry }) {
  return (
    <Message role="alert" title={title} action={<Button onClick={onRetry}>Try again</Button>}>
      {error.message}
    </Message>
  );
}

export function Skeleton({ className = "" }) {
  return <div aria-hidden="true" className={`animate-pulse rounded bg-line motion-reduce:animate-none ${className}`} />;
}
