/** The email as the person will see it. The opt-out link is only text here, so nobody can click it by accident. */
export function EmailPreview({ message, subject, body }) {
  const { candidate, companyName, footer } = message;
  const lines = [["From", companyName], ["To", candidate && `${candidate.name} (${candidate.email})`], ["Subject", subject]];
  return (
    <article aria-label="Preview" className="overflow-hidden rounded-lg border border-line">
      <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-0.5 border-b border-line bg-hover px-4 py-3">
        {lines.map(([label, value]) => (
          <div key={label} className="contents">
            <dt className="text-muted">{label}</dt>
            <dd className="min-w-0 break-words">{value}</dd>
          </div>
        ))}
      </dl>
      <div className="max-w-prose px-4 py-5 leading-relaxed break-words whitespace-pre-line">
        {body}
        <p className="mt-6 border-t border-line pt-3 text-xs text-muted">{footer}</p>
      </div>
    </article>
  );
}
