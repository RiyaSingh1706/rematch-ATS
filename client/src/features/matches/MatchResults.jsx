import { useEffect, useMemo, useRef, useState } from "react";
import { EmptyState, ErrorState, Skeleton } from "../../components/States.jsx";
import { WriteEmailsModal } from "../outreach/WriteEmailsModal.jsx";
import { CompareModal } from "./CompareModal.jsx";
import { DismissModal } from "./DismissModal.jsx";
import { ExcludedPanel } from "./ExcludedPanel.jsx";
import { FeedbackPanel } from "./FeedbackPanel.jsx";
import { MatchDrawer } from "./MatchDrawer.jsx";
import { MatchList } from "./MatchList.jsx";
import { MatchToolbar } from "./MatchToolbar.jsx";
import { isUnfinished, useDecide, useMatches, useSaveWeights } from "./queries.js";
import { rankMatches } from "./rankMatches.js";
import { SelectionBar } from "./SelectionBar.jsx";
import { useMatchFilters } from "./useMatchFilters.js";
import { WeightPanel } from "./WeightPanel.jsx";
import { moveSlider, toPercents, toWeights } from "./weights.js";

const idsOf = (matches) => matches.map(({ _id }) => _id);

function toggle(set, id) {
  const next = new Set(set);
  if (!next.delete(id)) next.add(id);
  return next;
}

function Ranking({ run, items }) {
  const saved = toPercents(run.weights);
  const [draft, setDraft] = useState(null); // sliders that were moved but not saved
  const percents = draft ?? saved;
  const weights = draft ? toWeights(draft) : run.weights;
  const ranked = useMemo(() => rankMatches(items, weights), [items, weights]);
  const savedRanks = useMemo(
    () => new Map(rankMatches(items, run.weights).map(({ _id, rank }) => [_id, rank])),
    [items, run.weights],
  );

  const view = useMatchFilters();
  const shown = view.apply(ranked);
  const [selected, setSelected] = useState(new Set());
  const [open, setOpen] = useState(null); // { id, trail }: the person, and the list they were opened from
  const [dismissing, setDismissing] = useState(null);
  const [writingTo, setWritingTo] = useState(null);
  const [isComparing, setIsComparing] = useState(false);

  const saveWeights = useSaveWeights(run.roleId);
  const decide = useDecide(run);
  const list = useRef(null);
  const lastDecided = useRef(null); // { id, index }: where the last decision was made
  const isLocked = isUnfinished(run);
  const selectedPeople = ranked.filter(({ _id }) => selected.has(_id));
  const openMatch = open && ranked.find(({ _id }) => _id === open.id);

  function send(matches, choice) {
    const { _id: id } = matches[0];
    lastDecided.current = { id, index: shown.findIndex(({ _id }) => _id === id) };
    decide.mutate({ ids: idsOf(matches), ...choice }, { onSuccess: () => setSelected(new Set()) });
  }

  const actions = {
    isBusy: decide.isPending,
    error: decide.error,
    shortlist: (matches) => send(matches, { decision: "shortlisted" }),
    undo: (matches) => send(matches, { decision: "new" }),
    askReason: setDismissing,
    writeEmails: setWritingTo,
  };

  // A person can leave the list after a decision. Then the next one gets the focus, so you can keep going.
  const shownIds = idsOf(shown).join();
  useEffect(() => {
    const { id, index } = lastDecided.current ?? {};
    if (!id || shownIds.includes(id)) return;
    lastDecided.current = null;
    if (document.activeElement !== document.body) return;
    const rows = list.current.querySelectorAll("[data-match]");
    rows[Math.min(Math.max(index, 0), rows.length - 1)]?.focus();
  }, [shownIds]);

  function openPerson(id) {
    setOpen({ id, trail: idsOf(shown) });
  }

  function handleKey(event) {
    const row = event.target.closest("[data-match]");
    if (!row || event.ctrlKey || event.metaKey || event.altKey) return;
    const match = ranked.find(({ _id }) => _id === row.dataset.match);
    const isNew = match.decision === "new";
    const goTo = (step) => {
      const rows = [...list.current.querySelectorAll("[data-match]")];
      rows[rows.indexOf(row) + step]?.focus();
    };
    const keys = {
      ArrowDown: () => goTo(1),
      ArrowUp: () => goTo(-1),
      // On a button inside the row, Enter already presses that button.
      Enter: event.target === row && (() => openPerson(match._id)),
      s: isNew && !decide.isPending && (() => actions.shortlist([match])),
      d: isNew && !decide.isPending && (() => actions.askReason([match])),
      u: !isNew && !decide.isPending && (() => actions.undo([match])),
      x: () => setSelected(toggle(selected, match._id)),
    };
    const action = keys[event.key.length === 1 ? event.key.toLowerCase() : event.key];
    if (!action) return;
    event.preventDefault();
    action();
  }

  function step(by) {
    const id = open.trail[open.trail.indexOf(open.id) + by];
    return id && ranked.some(({ _id }) => _id === id) ? () => setOpen({ ...open, id }) : undefined;
  }

  const read = shown.filter(({ readByAi }) => readByAi);
  const others = shown.filter(({ readByAi }) => !readByAi);
  const rowProps = {
    weights,
    requirements: run.requirements,
    savedRanks,
    selected,
    actions,
    onSelect: (id) => setSelected(toggle(selected, id)),
    onOpen: openPerson,
  };

  return (
    <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_19rem]">
      <div ref={list} onKeyDown={handleKey} className="grid gap-6">
        <MatchToolbar
          matches={ranked}
          shown={shown}
          view={view}
          selected={selected}
          onSelectAll={(isOn) => setSelected(new Set(isOn ? idsOf(shown) : []))}
        />
        {decide.isError && (
          <p role="alert" className="text-danger">
            Not saved. {decide.error.message}
          </p>
        )}
        {!shown.length && (
          <div className="rounded-xl border border-line bg-surface">
            <EmptyState title="Nobody here" message="No one in this ranking fits what you chose above." />
          </div>
        )}
        <MatchList title="Best matches" message="AI read these resumes and showed proof." matches={read} {...rowProps} />
        <MatchList
          title={ranked.some(({ readByAi }) => readByAi) ? "Other people" : "First ranking"}
          message="Compared by skill names only. AI has not read these resumes for this role."
          matches={others}
          {...rowProps}
        />
        <SelectionBar
          people={selectedPeople}
          actions={actions}
          onCompare={() => setIsComparing(true)}
          onClear={() => setSelected(new Set())}
        />
      </div>
      <aside className="grid gap-4 max-lg:order-first lg:sticky lg:top-4 lg:max-h-[calc(100vh-2rem)] lg:overflow-y-auto">
        <WeightPanel
          percents={percents}
          saved={saved}
          onChange={setDraft}
          isLocked={isLocked}
          save={{
            ...saveWeights,
            mutate: () => saveWeights.mutate(toWeights(percents), { onSuccess: () => setDraft(null) }),
          }}
        />
        <FeedbackPanel
          run={run}
          isLocked={isLocked}
          onTryWeight={(part, percent) => setDraft(moveSlider(percents, part, percent))}
        />
        <ExcludedPanel run={run} />
      </aside>

      {openMatch && (
        <MatchDrawer
          key={openMatch._id}
          match={openMatch}
          run={run}
          weights={weights}
          actions={actions}
          onPrevious={step(-1)}
          onNext={step(1)}
          onClose={() => setOpen(null)}
        />
      )}
      {isComparing && (
        <CompareModal people={selectedPeople} run={run} weights={weights} onClose={() => setIsComparing(false)} />
      )}
      {writingTo && <WriteEmailsModal matches={writingTo} onClose={() => setWritingTo(null)} />}
      {dismissing && (
        <DismissModal
          matches={dismissing}
          onClose={() => setDismissing(null)}
          onChoose={(dismissReason) => {
            send(dismissing, { decision: "dismissed", dismissReason });
            setDismissing(null);
          }}
        />
      )}
    </div>
  );
}

/** The people of a run. This is the main screen of the product. */
export function MatchResults({ run }) {
  const { data, error, refetch } = useMatches(run);
  if (!run.stats?.pool) return null; // still searching, or it stopped before it found anyone
  if (error) return <ErrorState title="The people could not be loaded" error={error} onRetry={() => refetch()} />;
  if (!data) return <Skeleton className="h-96 rounded-xl" />;
  if (!data.items.length) {
    return (
      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_19rem]">
        <div className="rounded-xl border border-line bg-surface">
          <EmptyState title="Nobody to show" message="Everyone in the pool was left out. The list next to this says why." />
        </div>
        <ExcludedPanel run={run} />
      </div>
    );
  }
  return <Ranking key={run._id} run={run} items={data.items} />;
}
