// Points to look at. They never stop anyone from saving or publishing.
export function RoleWarnings({ warnings }) {
  if (!warnings?.length) return null;
  return (
    <div role="status" className="rounded-xl bg-warn-soft px-4 py-3 text-warn">
      <p className="font-medium">Worth a second look</p>
      <ul className="mt-1 list-disc pl-5">
        {warnings.map(({ code, message }) => (
          <li key={code}>{message}</li>
        ))}
      </ul>
    </div>
  );
}
