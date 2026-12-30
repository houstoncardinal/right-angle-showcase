/**
 * Gov contracts › Pipeline: the federal bids the team is pursuing, shared by
 * everyone and kept on the server. Each bid moves Watching → Qualifying →
 * Preparing bid → Submitted → Won / Lost / No bid, with its value, odds, lead,
 * notes and a bid/no-bid checklist that the company's own credentials answer
 * where they can (NAICS, state license, set-aside eligibility).
 */
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowRight,
  ArrowUpRight,
  CalendarClock,
  CalendarPlus,
  Check,
  CircleDashed,
  ClipboardList,
  Crosshair,
  Trash2,
  Trophy,
  X,
} from "lucide-react";
import { useMemo, useState, type ReactNode } from "react";

import {
  BID_STAGES,
  CHECKLIST,
  OPEN_STAGES,
  checklistDone,
  daysLeft,
  deadlineIcs,
  isOpenStage,
  oddsOf,
  pipelineSummary,
  stageOf,
  weightedValue,
  type BidNotice,
  type BidStage,
  type CheckId,
  type TrackedBid,
} from "@/data/pipeline";
import type { Opportunity } from "@/lib/contracts-api";
import { getPipeline, removeBid, trackBid, updateBid } from "@/lib/pipeline-api";
import { cn } from "@/lib/utils";
import { autoChecks, fitFor, money, moneyFull, shortDate, type Market } from "./contract-fit";
import {
  Button,
  Drawer,
  DrawerFooter,
  Empty,
  Field,
  FormSection,
  Loading,
  Pill,
  inputClass,
  timeAgo,
} from "./kit";
import { saveFailed } from "./admin-feedback";

/* -------------------------------------------------------------- Data -- */

const PIPELINE_KEY = ["admin-pipeline"] as const;
type PipelineData = { bids: TrackedBid[] };

export function usePipeline() {
  return useQuery({
    queryKey: PIPELINE_KEY,
    queryFn: () => getPipeline(),
    // Shared by the team: pick up teammates' changes.
    refetchInterval: 30_000,
  });
}

function usePipelineMutation<TVars, TResult>(
  mutate: (vars: TVars) => Promise<TResult>,
  apply: (data: PipelineData, vars: TVars) => PipelineData,
) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: mutate,
    onMutate: async (vars: TVars) => {
      await client.cancelQueries({ queryKey: PIPELINE_KEY });
      const previous = client.getQueryData<PipelineData>(PIPELINE_KEY);
      if (previous) client.setQueryData<PipelineData>(PIPELINE_KEY, apply(previous, vars));
      return { previous };
    },
    onError: (error, _vars, context) => {
      if (context?.previous) client.setQueryData(PIPELINE_KEY, context.previous);
      saveFailed(error);
    },
    onSettled: () => client.invalidateQueries({ queryKey: PIPELINE_KEY }),
  });
}

const noticeOf = (opp: Opportunity): BidNotice => ({
  title: opp.title,
  solicitation: opp.solicitation,
  agency: opp.agency,
  office: opp.office,
  type: opp.type,
  setAside: opp.setAside,
  setAsideCode: opp.setAsideCode,
  due: opp.due,
  dueAt: opp.dueAt,
  naics: opp.naics,
  city: opp.city,
  state: opp.state,
  url: opp.url,
  contact: opp.contact,
});

/** Starts tracking a SAM.gov notice, pre-checking what the credentials answer. */
export function useTrackBid(market: Market) {
  return usePipelineMutation(
    (opp: Opportunity) => {
      const auto = autoChecks(opp, market);
      const checklist: Partial<Record<CheckId, boolean>> = {};
      for (const [id, met] of Object.entries(auto)) if (met) checklist[id as CheckId] = true;
      return trackBid({
        data: {
          id: opp.id,
          notice: noticeOf(opp),
          fit: fitFor(opp, market).score,
          checklist,
        },
      });
    },
    (data, opp) => {
      if (data.bids.some((bid) => bid.id === opp.id)) return data;
      const now = new Date().toISOString();
      const draft: TrackedBid = {
        id: opp.id,
        notice: noticeOf(opp),
        stage: "watching",
        value: null,
        odds: null,
        owner: "",
        notes: "",
        outcome: "",
        checklist: {},
        fit: fitFor(opp, market).score,
        createdAt: now,
        updatedAt: now,
        stageChangedAt: now,
        history: [],
      };
      return { bids: [draft, ...data.bids] };
    },
  );
}

type BidPatch = {
  id: string;
  stage?: BidStage;
  value?: number | null;
  odds?: number | null;
  owner?: string;
  notes?: string;
  outcome?: string;
  checklist?: Partial<Record<CheckId, boolean>>;
};

export function useUpdateBid() {
  return usePipelineMutation(
    (patch: BidPatch) => updateBid({ data: patch }),
    (data, patch) => ({
      bids: data.bids.map((bid) =>
        bid.id === patch.id
          ? {
              ...bid,
              ...(patch.stage ? { stage: patch.stage } : {}),
              ...(patch.value !== undefined ? { value: patch.value } : {}),
              ...(patch.odds !== undefined ? { odds: patch.odds } : {}),
              ...(patch.owner !== undefined ? { owner: patch.owner } : {}),
              ...(patch.notes !== undefined ? { notes: patch.notes } : {}),
              ...(patch.outcome !== undefined ? { outcome: patch.outcome } : {}),
              ...(patch.checklist ? { checklist: { ...bid.checklist, ...patch.checklist } } : {}),
            }
          : bid,
      ),
    }),
  );
}

export function useRemoveBid() {
  return usePipelineMutation(
    (id: string) => removeBid({ data: { id } }),
    (data, id) => ({ bids: data.bids.filter((bid) => bid.id !== id) }),
  );
}

/** Downloads a calendar event for the bid's deadline (opens in Calendar/Outlook). */
export function addDeadlineToCalendar(bid: Pick<TrackedBid, "id" | "notice">) {
  const ics = deadlineIcs(bid);
  if (!ics) return;
  const url = URL.createObjectURL(new Blob([ics], { type: "text/calendar;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = `bid-due-${(bid.notice.solicitation ?? bid.id).replace(/[^\w-]+/g, "-")}.ics`;
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 2000);
}

/* ------------------------------------------------------------ Pieces -- */

export function DueBadge({
  due,
  done = false,
  className,
}: {
  due: string | null;
  /** Submitted or closed: show the date, not a countdown. */
  done?: boolean;
  className?: string;
}) {
  const days = daysLeft(due);
  if (days === null)
    return <span className={cn("text-[0.74rem] text-slate-400", className)}>No response date</span>;
  const tone = done
    ? "bg-slate-50 text-slate-500 ring-slate-200"
    : days < 0
      ? "bg-rose-600 text-white ring-rose-600"
      : days <= 3
        ? "bg-rose-50 text-rose-700 ring-rose-200"
        : days <= 10
          ? "bg-amber-50 text-amber-800 ring-amber-200"
          : "bg-slate-50 text-slate-600 ring-slate-200";
  const text = done
    ? `Due ${shortDate(due)}`
    : days < 0
      ? `Deadline passed ${shortDate(due)}`
      : days === 0
        ? "Due today"
        : `Due in ${days} day${days === 1 ? "" : "s"}`;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-[0.74rem] font-semibold ring-1 ring-inset",
        tone,
        className,
      )}
      title={`Response due ${shortDate(due)}`}
    >
      <CalendarClock className="size-3.5" />
      {text}
    </span>
  );
}

const shortAgency = (name: string) => name.replace(/^Department of (the )?/i, "").trim();

/* -------------------------------------------------------------- Board -- */

export function PipelineTab({
  onOpen,
  onBrowse,
}: {
  onOpen: (id: string) => void;
  onBrowse: () => void;
}) {
  const pipeline = usePipeline();
  const update = useUpdateBid();
  const [phoneStage, setPhoneStage] = useState<BidStage | "closed">("watching");
  const [showClosed, setShowClosed] = useState(false);
  const bids = useMemo(() => pipeline.data?.bids ?? [], [pipeline.data]);
  const summary = pipelineSummary(bids);

  if (pipeline.isLoading) return <Loading label="Loading the pipeline…" />;
  if (pipeline.isError)
    return (
      <div className="p-4">
        <Empty title="The pipeline didn't load" icon={<ClipboardList className="size-5" />}>
          Check the connection and try again in a moment.
        </Empty>
      </div>
    );

  if (!bids.length)
    return (
      <div className="p-4 sm:p-6">
        <Empty title="Nothing in the pipeline yet" icon={<ClipboardList className="size-5" />}>
          In <b>Open bids</b>, choose <b>Track</b> on any notice worth pursuing. It lands here for
          the whole team, with its deadline, a bid/no-bid checklist and room for notes.
          <span className="mt-4 block">
            <Button onClick={onBrowse}>Browse open bids</Button>
          </span>
        </Empty>
      </div>
    );

  const sortByDue = (a: TrackedBid, b: TrackedBid) =>
    (a.notice.due ?? "9999").localeCompare(b.notice.due ?? "9999");
  const byStage = (stage: BidStage) => bids.filter((bid) => bid.stage === stage).sort(sortByDue);
  const closed = bids
    .filter((bid) => !isOpenStage(bid.stage))
    .sort((a, b) => b.stageChangedAt.localeCompare(a.stageChangedAt));
  const advance = (bid: TrackedBid) => {
    const next = OPEN_STAGES[OPEN_STAGES.indexOf(bid.stage) + 1];
    if (next) update.mutate({ id: bid.id, stage: next });
  };

  return (
    <div className="flex flex-col">
      {/* The pipeline in numbers. */}
      <dl className="grid grid-cols-2 gap-px border-b border-slate-100 bg-slate-100 sm:grid-cols-3 lg:grid-cols-5">
        <Stat label="In pursuit" value={summary.open} hint={`${bids.length} tracked in all`} />
        <Stat
          label="Pipeline value"
          value={summary.value ? money(summary.value) : "—"}
          hint={
            summary.open
              ? `${summary.priced} of ${summary.open} with a value`
              : "Add values to forecast"
          }
        />
        <Stat
          label="Weighted forecast"
          value={summary.weighted ? money(summary.weighted) : "—"}
          hint="Value × chance of winning"
        />
        <Stat
          label="Due in 7 days"
          value={summary.dueSoon}
          hint={
            summary.overdue
              ? `${summary.overdue} past the deadline`
              : summary.dueSoon
                ? "Not yet submitted"
                : "Nothing urgent"
          }
          alert={summary.dueSoon > 0}
        />
        <Stat
          label="Win rate"
          value={summary.winRate === null ? "—" : `${Math.round(summary.winRate * 100)}%`}
          hint={
            summary.won + summary.lost
              ? `${summary.won} won${summary.wonValue ? ` (${money(summary.wonValue)})` : ""} · ${summary.lost} lost`
              : "Shows once a bid is decided"
          }
          className="col-span-2 sm:col-span-1"
        />
      </dl>

      {/* Phones: one stage at a time. */}
      <div className="lg:hidden">
        <div
          role="tablist"
          aria-label="Pipeline stage"
          className="flex gap-1.5 overflow-x-auto border-b border-slate-100 px-4 py-2.5 [scrollbar-width:none]"
        >
          {[...OPEN_STAGES, "closed" as const].map((stage) => {
            const count = stage === "closed" ? closed.length : byStage(stage).length;
            const on = phoneStage === stage;
            return (
              <button
                key={stage}
                type="button"
                role="tab"
                aria-selected={on}
                onClick={() => setPhoneStage(stage)}
                className={cn(
                  "inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-[0.82rem] font-medium transition-colors",
                  on
                    ? "bg-[var(--lux-accent)] text-white"
                    : "bg-white text-slate-600 ring-1 ring-inset ring-slate-200",
                )}
              >
                {stage === "closed" ? "Closed" : stageOf(stage).label}
                <span className={cn("tabular-nums", on ? "text-white/80" : "text-slate-400")}>
                  {count}
                </span>
              </button>
            );
          })}
        </div>
        <ul className="space-y-2.5 p-3">
          {(phoneStage === "closed" ? closed : byStage(phoneStage)).map((bid) => (
            <li key={bid.id}>
              <BidCard bid={bid} onOpen={() => onOpen(bid.id)} onAdvance={() => advance(bid)} />
            </li>
          ))}
          {!(phoneStage === "closed" ? closed : byStage(phoneStage)).length ? (
            <li className="px-2 py-8 text-center text-[0.84rem] text-slate-500">
              {phoneStage === "closed"
                ? "Won, lost and no-bid decisions show here."
                : `No bids in ${stageOf(phoneStage).label.toLowerCase()} right now.`}
            </li>
          ) : null}
        </ul>
      </div>

      {/* Desktop: the board. */}
      <div className="hidden gap-3 p-4 lg:grid lg:grid-cols-4">
        {OPEN_STAGES.map((stage) => {
          const list = byStage(stage);
          const total = list.reduce((sum, bid) => sum + (bid.value ?? 0), 0);
          return (
            <section
              key={stage}
              aria-label={stageOf(stage).label}
              className="flex min-w-0 flex-col rounded-2xl bg-[#f5f7fa] p-2 ring-1 ring-inset ring-[rgb(13_24_48/0.05)]"
            >
              <header className="flex items-baseline justify-between gap-2 px-2 pb-2 pt-1">
                <h3 className="text-[0.82rem] font-semibold text-[var(--lux-ink)]">
                  {stageOf(stage).label}
                  <span className="ml-1.5 font-normal tabular-nums text-slate-400">
                    {list.length}
                  </span>
                </h3>
                {total ? (
                  <span className="text-[0.74rem] tabular-nums text-slate-500">{money(total)}</span>
                ) : null}
              </header>
              <ul className="space-y-2">
                {list.map((bid) => (
                  <li key={bid.id}>
                    <BidCard
                      bid={bid}
                      onOpen={() => onOpen(bid.id)}
                      onAdvance={() => advance(bid)}
                    />
                  </li>
                ))}
                {!list.length ? (
                  <li className="rounded-xl border border-dashed border-slate-200 px-3 py-6 text-center text-[0.76rem] text-slate-400">
                    {stageOf(stage).hint}
                  </li>
                ) : null}
              </ul>
            </section>
          );
        })}
      </div>

      {closed.length ? (
        <div className="hidden border-t border-slate-100 px-4 pb-4 pt-3 lg:block">
          <button
            type="button"
            onClick={() => setShowClosed((value) => !value)}
            aria-expanded={showClosed}
            className="flex items-center gap-2 text-[0.82rem] font-semibold text-[var(--lux-accent)] hover:underline"
          >
            {showClosed ? "Hide" : "Show"} closed bids ({closed.length})
          </button>
          {showClosed ? (
            <ul className="mt-3 grid gap-2 xl:grid-cols-2">
              {closed.map((bid) => (
                <li key={bid.id}>
                  <BidCard bid={bid} onOpen={() => onOpen(bid.id)} />
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

function Stat({
  label,
  value,
  hint,
  alert = false,
  className,
}: {
  label: string;
  value: ReactNode;
  hint: string;
  alert?: boolean;
  className?: string;
}) {
  return (
    <div className={cn("bg-white px-4 py-3", className)}>
      <dt className="text-[0.72rem] font-medium text-slate-500">{label}</dt>
      <dd
        className={cn(
          "mt-0.5 text-[1.25rem] font-semibold tabular-nums leading-tight",
          alert ? "text-rose-700" : "text-[var(--lux-ink)]",
        )}
      >
        {value}
      </dd>
      <dd className="mt-0.5 truncate text-[0.72rem] text-slate-400">{hint}</dd>
    </div>
  );
}

function BidCard({
  bid,
  onOpen,
  onAdvance,
}: {
  bid: TrackedBid;
  onOpen: () => void;
  onAdvance?: () => void;
}) {
  const done = checklistDone(bid);
  const open = isOpenStage(bid.stage);
  const next = open ? OPEN_STAGES[OPEN_STAGES.indexOf(bid.stage) + 1] : undefined;
  return (
    <article className="group relative rounded-xl bg-white p-3 shadow-[0_1px_2px_rgb(13_24_48/0.06)] ring-1 ring-[rgb(13_24_48/0.07)] transition-shadow hover:shadow-[0_4px_14px_rgb(13_24_48/0.08)]">
      <button
        type="button"
        onClick={onOpen}
        className="block w-full text-left after:absolute after:inset-0 after:rounded-xl focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-[var(--lux-accent-bright)]"
      >
        <span className="line-clamp-2 text-[0.86rem] font-semibold leading-snug text-[var(--lux-ink)]">
          {bid.notice.title}
        </span>
        <span className="mt-0.5 block truncate text-[0.74rem] text-slate-500">
          {shortAgency(bid.notice.agency)}
          {bid.notice.state ? ` · ${bid.notice.state}` : ""}
        </span>
      </button>
      <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
        {open ? (
          <DueBadge due={bid.notice.due} done={bid.stage === "submitted"} />
        ) : (
          <Pill tone={bid.stage === "won" ? "green" : bid.stage === "lost" ? "red" : "slate"}>
            {stageOf(bid.stage).label}
          </Pill>
        )}
        {bid.value !== null ? (
          <span className="text-[0.76rem] font-semibold tabular-nums text-slate-700">
            {money(bid.value)}
          </span>
        ) : null}
      </div>
      <div className="mt-2.5 flex items-center justify-between gap-2">
        <span className="flex min-w-0 items-center gap-2">
          <span
            className="h-1.5 w-14 shrink-0 overflow-hidden rounded-full bg-[#edf0f5]"
            title={`Checklist: ${done} of ${CHECKLIST.length}`}
          >
            <span
              className="block h-full rounded-full bg-[var(--lux-accent-bright)]"
              style={{ width: `${(done / CHECKLIST.length) * 100}%` }}
            />
          </span>
          <span className="text-[0.7rem] tabular-nums text-slate-400">
            {done}/{CHECKLIST.length}
          </span>
          {bid.owner ? (
            <span className="truncate text-[0.72rem] text-slate-500" title={`Lead: ${bid.owner}`}>
              · {bid.owner}
            </span>
          ) : null}
        </span>
        {next && onAdvance ? (
          <button
            type="button"
            onClick={onAdvance}
            className="relative z-[1] inline-flex shrink-0 items-center gap-1 rounded-lg px-2 py-1 text-[0.72rem] font-semibold text-[var(--lux-accent)] transition-colors hover:bg-[var(--lux-accent-wash)] lg:absolute lg:bottom-2 lg:right-2 lg:bg-white lg:opacity-0 lg:shadow-[0_0_0_4px_white] lg:focus-visible:opacity-100 lg:group-hover:opacity-100"
            title={`Move to ${stageOf(next).label}`}
          >
            {stageOf(next).label}
            <ArrowRight className="size-3.5" />
          </button>
        ) : null}
      </div>
    </article>
  );
}

/* ------------------------------------------------------------- Editor -- */

const toMoney = (value: string) => {
  const cleaned = value.replace(/[$,\s]/g, "");
  if (!cleaned) return null;
  const match = /^(\d+(?:\.\d+)?)([kKmM]?)$/.exec(cleaned);
  if (!match) return Number.NaN;
  const base = Number(match[1]);
  const unit = match[2]?.toLowerCase();
  return Math.round(base * (unit === "k" ? 1e3 : unit === "m" ? 1e6 : 1));
};

export function BidEditor({
  id,
  market,
  onClose,
}: {
  id: string;
  market: Market;
  onClose: () => void;
}) {
  const pipeline = usePipeline();
  const bid = pipeline.data?.bids.find((item) => item.id === id);
  if (!bid) return null;
  return <BidEditorForm key={bid.id} bid={bid} market={market} onClose={onClose} />;
}

function BidEditorForm({
  bid,
  market,
  onClose,
}: {
  bid: TrackedBid;
  market: Market;
  onClose: () => void;
}) {
  const update = useUpdateBid();
  const remove = useRemoveBid();
  const [stage, setStage] = useState<BidStage>(bid.stage);
  const [value, setValue] = useState(bid.value === null ? "" : String(bid.value));
  const [odds, setOdds] = useState(bid.odds === null ? "" : String(bid.odds));
  const [owner, setOwner] = useState(bid.owner);
  const [notes, setNotes] = useState(bid.notes);
  const [outcome, setOutcome] = useState(bid.outcome);
  const [checklist, setChecklist] = useState<Partial<Record<CheckId, boolean>>>(bid.checklist);
  const [problem, setProblem] = useState("");

  const auto = autoChecks(bid.notice, market);
  const valueNumber = toMoney(value);
  const oddsNumber = odds.trim() === "" ? null : Number(odds);
  const valueError = Number.isNaN(valueNumber) ? "Use a number, like 250000 or 1.2M" : undefined;
  const oddsError =
    oddsNumber !== null && (!Number.isInteger(oddsNumber) || oddsNumber < 0 || oddsNumber > 100)
      ? "0 to 100"
      : undefined;
  const preview = {
    stage,
    odds: oddsError ? null : oddsNumber,
    value: valueError ? null : valueNumber,
  };
  const doneCount = CHECKLIST.filter((item) => checklist[item.id]).length;
  const closed = !isOpenStage(stage);
  const dirty =
    stage !== bid.stage ||
    (valueError ? true : valueNumber) !== bid.value ||
    oddsNumber !== bid.odds ||
    owner.trim() !== bid.owner ||
    notes.trim() !== bid.notes ||
    outcome.trim() !== bid.outcome ||
    CHECKLIST.some((item) => Boolean(checklist[item.id]) !== Boolean(bid.checklist[item.id]));

  const close = () => {
    if (dirty && !window.confirm("Close without saving your changes?")) return;
    onClose();
  };

  const save = () => {
    setProblem("");
    if (valueError) return setProblem(valueError);
    if (oddsError) return setProblem("Chance of winning must be a whole number from 0 to 100.");
    const full: Record<CheckId, boolean> = Object.fromEntries(
      CHECKLIST.map((item) => [item.id, Boolean(checklist[item.id])]),
    ) as Record<CheckId, boolean>;
    update.mutate(
      {
        id: bid.id,
        stage,
        value: valueNumber,
        odds: oddsNumber,
        owner: owner.trim(),
        notes: notes.trim(),
        outcome: outcome.trim(),
        checklist: full,
      },
      {
        onSuccess: onClose,
        onError: (error) => setProblem(error instanceof Error ? error.message : "Couldn't save."),
      },
    );
  };

  const autoNote = (id: CheckId) => {
    const met = (auto as Partial<Record<CheckId, boolean | null>>)[id];
    if (met === undefined) return null;
    return met === null ? (
      <span className="text-slate-400">Your records can't tell</span>
    ) : met ? (
      <span className="text-emerald-700">Your credentials say yes</span>
    ) : (
      <span className="text-rose-700">Your credentials say no</span>
    );
  };

  const { notice } = bid;

  return (
    <Drawer
      label={`Bid: ${notice.title}`}
      title={notice.title}
      icon={<Crosshair />}
      width="max-w-2xl"
      onClose={close}
      onSubmit={save}
      subtitle={
        <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span>{shortAgency(notice.agency)}</span>
          {notice.solicitation ? <span className="font-mono">{notice.solicitation}</span> : null}
          {notice.city || notice.state ? (
            <span>{[notice.city, notice.state].filter(Boolean).join(", ")}</span>
          ) : null}
        </span>
      }
      sections={[
        { id: "bid-status", label: "Status", done: true },
        { id: "bid-numbers", label: "Value & lead", done: valueNumber !== null && Boolean(owner) },
        { id: "bid-checklist", label: "Checklist", done: doneCount === CHECKLIST.length },
        { id: "bid-notes", label: "Notes" },
        { id: "bid-history", label: "History" },
      ]}
      footer={
        <DrawerFooter
          shortcut
          error={Boolean(problem)}
          {...(problem ? { message: problem } : {})}
          start={
            <Button
              variant="ghost"
              size="sm"
              className="!text-rose-700"
              disabled={remove.isPending}
              onClick={() => {
                if (
                  !window.confirm(
                    "Remove this bid from the pipeline? Its notes and checklist are deleted for everyone.",
                  )
                )
                  return;
                remove.mutate(bid.id, { onSuccess: onClose });
              }}
            >
              <Trash2 className="size-4" />
              Remove
            </Button>
          }
        >
          <Button variant="secondary" onClick={close}>
            Cancel
          </Button>
          <Button onClick={save} disabled={update.isPending || !dirty}>
            {update.isPending ? "Saving…" : "Save"}
          </Button>
        </DrawerFooter>
      }
    >
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <DueBadge due={notice.due} done={stage === "submitted" || closed} />
        <Pill tone="brand">{notice.type}</Pill>
        {notice.setAside ? (
          <Pill tone={auto.setAside === false ? "slate" : "green"}>{notice.setAside}</Pill>
        ) : null}
        {bid.fit !== null ? (
          <span className="text-[0.76rem] text-slate-500">Fit score {bid.fit}</span>
        ) : null}
        <span className="flex w-full flex-wrap gap-2 sm:ml-auto sm:w-auto">
          {notice.due ? (
            <Button variant="secondary" size="sm" onClick={() => addDeadlineToCalendar(bid)}>
              <CalendarPlus className="size-4" />
              Add deadline to calendar
            </Button>
          ) : null}
          <a
            href={notice.url}
            target="_blank"
            rel="noreferrer"
            className="lux-press-light inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-[0.8rem] font-medium"
          >
            Open on SAM.gov <ArrowUpRight className="size-4" />
          </a>
        </span>
      </div>

      <FormSection id="bid-status" title="Status" description={stageOf(stage).hint}>
        <div role="radiogroup" aria-label="Stage" className="flex flex-wrap gap-1.5 sm:col-span-2">
          {BID_STAGES.map((item) => {
            const on = stage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                role="radio"
                aria-checked={on}
                onClick={() => setStage(item.id)}
                className={cn(
                  "inline-flex min-h-9 items-center gap-1.5 rounded-full px-3 text-[0.8rem] font-medium ring-1 ring-inset transition-colors",
                  on
                    ? item.id === "won"
                      ? "bg-emerald-600 text-white ring-emerald-600"
                      : item.id === "lost"
                        ? "bg-rose-600 text-white ring-rose-600"
                        : "bg-[var(--lux-accent)] text-white ring-[var(--lux-accent)]"
                    : "bg-white text-slate-600 ring-slate-200 hover:ring-slate-300",
                )}
              >
                {item.id === "won" ? (
                  <Trophy className="size-3.5" />
                ) : item.id === "lost" || item.id === "no_bid" ? (
                  <X className="size-3.5" />
                ) : on ? (
                  <Check className="size-3.5" />
                ) : (
                  <CircleDashed className="size-3.5" />
                )}
                {item.label}
              </button>
            );
          })}
        </div>
        {closed ? (
          <Field
            label={
              stage === "won" ? "What won it?" : stage === "lost" ? "Why we lost" : "Why we passed"
            }
            hint="Helps the next bid: price, scope, past performance, timing…"
            className="sm:col-span-2"
          >
            <textarea
              className={cn(inputClass, "min-h-20")}
              value={outcome}
              onChange={(event) => setOutcome(event.target.value)}
              maxLength={1000}
            />
          </Field>
        ) : null}
      </FormSection>

      <FormSection
        id="bid-numbers"
        title="Value & lead"
        description={
          preview.value
            ? `Weighted forecast ${money(weightedValue(preview))} at ${oddsOf(preview)}% odds`
            : "Add an estimated value to include this bid in the forecast."
        }
      >
        <Field label="Estimated value" error={valueError} hint="e.g. 450000 or 1.2M">
          <input
            className={inputClass}
            inputMode="decimal"
            value={value}
            onChange={(event) => setValue(event.target.value)}
            placeholder="$"
          />
        </Field>
        <Field
          label="Chance of winning (%)"
          error={oddsError}
          hint={`Leave blank for the typical ${stageOf(stage).odds}% at this stage`}
        >
          <input
            className={inputClass}
            inputMode="numeric"
            value={odds}
            onChange={(event) => setOdds(event.target.value)}
            placeholder={String(stageOf(stage).odds)}
          />
        </Field>
        <Field label="Who's leading it" className="sm:col-span-2">
          <input
            className={inputClass}
            value={owner}
            onChange={(event) => setOwner(event.target.value)}
            maxLength={80}
            placeholder="Name"
          />
        </Field>
        {valueNumber && !valueError ? (
          <p className="text-[0.76rem] text-slate-500 sm:col-span-2">
            {moneyFull(valueNumber)} estimated
          </p>
        ) : null}
      </FormSection>

      <FormSection
        id="bid-checklist"
        title="Bid / no-bid checklist"
        description={`${doneCount} of ${CHECKLIST.length} done. Items marked from your credentials were filled in from the Licenses & Credentials page.`}
        columns={1}
      >
        {(["decide", "propose"] as const).map((group) => (
          <fieldset key={group} className="min-w-0">
            <legend className="mb-1.5 text-[0.76rem] font-semibold text-slate-500">
              {group === "decide" ? "Should we bid?" : "Getting it in"}
            </legend>
            <ul className="divide-y divide-slate-100 rounded-xl ring-1 ring-slate-200/80">
              {CHECKLIST.filter((item) => item.group === group).map((item) => (
                <li key={item.id}>
                  <label className="flex cursor-pointer items-start gap-3 px-3 py-2.5 hover:bg-slate-50/70">
                    <input
                      type="checkbox"
                      className="mt-0.5 size-4 shrink-0 accent-[var(--lux-accent)]"
                      checked={Boolean(checklist[item.id])}
                      onChange={(event) =>
                        setChecklist((prev) => ({ ...prev, [item.id]: event.target.checked }))
                      }
                    />
                    <span className="min-w-0">
                      <span className="block text-[0.86rem] text-slate-800">{item.label}</span>
                      {item.auto ? (
                        <span className="block text-[0.72rem]">{autoNote(item.id)}</span>
                      ) : null}
                    </span>
                  </label>
                </li>
              ))}
            </ul>
          </fieldset>
        ))}
      </FormSection>

      <FormSection id="bid-notes" title="Notes" columns={1}>
        <Field
          label="Notes for the team"
          hint="Scope, partners, questions for the contracting officer…"
        >
          <textarea
            className={cn(inputClass, "min-h-28")}
            value={notes}
            onChange={(event) => setNotes(event.target.value)}
            maxLength={8000}
          />
        </Field>
        {notice.contact?.name || notice.contact?.email ? (
          <p className="text-[0.8rem] text-slate-600">
            Contracting contact: {notice.contact.name}
            {notice.contact.email ? (
              <>
                {" · "}
                <a
                  className="text-brand underline underline-offset-2"
                  href={`mailto:${notice.contact.email}`}
                >
                  {notice.contact.email}
                </a>
              </>
            ) : null}
            {notice.contact.phone ? ` · ${notice.contact.phone}` : ""}
          </p>
        ) : null}
      </FormSection>

      <FormSection id="bid-history" title="History" columns={1}>
        <ol className="space-y-1.5 text-[0.8rem] text-slate-600">
          {bid.history.map((entry, index) => (
            <li key={`${entry.at}-${index}`} className="flex justify-between gap-3">
              <span>{entry.text}</span>
              <time className="shrink-0 text-slate-400" dateTime={entry.at}>
                {timeAgo(entry.at)}
              </time>
            </li>
          ))}
        </ol>
      </FormSection>
    </Drawer>
  );
}
