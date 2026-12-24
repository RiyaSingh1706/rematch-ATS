export function Panel({ title, children }) {
  return (
    <section className="rounded-xl border border-line bg-surface p-4 md:p-5">
      <h2 className="mb-3 text-base font-semibold">{title}</h2>
      {children}
    </section>
  );
}
