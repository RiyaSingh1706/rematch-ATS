import { MatchRow } from "./MatchRow.jsx";

export function MatchList({ title, message, matches, savedRanks, selected, ...row }) {
  if (!matches.length) return null;
  return (
    <section>
      <h2 className="text-base font-semibold">{title}</h2>
      <p className="mb-2 text-muted">{message}</p>
      <ol className="rounded-xl border border-line bg-surface">
        {matches.map((match) => (
          <MatchRow
            key={match._id}
            match={match}
            savedRank={savedRanks.get(match._id)}
            isSelected={selected.has(match._id)}
            {...row}
          />
        ))}
      </ol>
    </section>
  );
}
