/**
 * The sales pipeline pieces of /admin › Leads: the stage picker and job value
 * on each lead, the board (drag a card to move it along), and the form for
 * logging a call, Jobber request or email by hand.
 */
import {
  ArrowRight,
  Check,
  CircleDollarSign,
  ClipboardCheck,
  Globe2,
  GripVertical,
  Mail,
  Phone,
  Send,
  UserRoundPlus,
  Users,
  X,
} from "lucide-react";
import { useEffect, useRef, useState, type DragEvent, type ReactNode } from "react";

import { pacificDate, type Submission } from "@/data/admin";
import {
  LEAD_STAGES,
  LOST_REASONS,
  MANUAL_CHANNELS,
  MAX_LEAD_VALUE,
  WIN_PATH,
  channelInfo,
  channelOf,
  followUp,
  leadStage,
  leadStageLabel,
  stageHistory,
  stageSince,
  waitingText,
  type LeadChannel,
  type LeadStage,
} from "@/data/leads";
import { divisions } from "@/data/site";
import { cn } from "@/lib/utils";
import {
  Button,
  Drawer,
  DrawerFooter,
  Field,
  Pill,
  Segmented,
  inputClass,
  timeAgo,
  useCreateLead,
  useUpdateSubmission,
  type NewLead,
} from "./kit";
import { moneyFull, money } from "./contract-fit";
import { STAGE_COLOR, leadName, parseMoney } from "./lead-ui";

/* ------------------------------------------------------------ Helpers -- */

const CHANNEL_ICON: Record<LeadChannel, ReactNode> = {
  form: <Send className="size-3.5" />,
  call: <Phone className="size-3.5" />,
  jobber: <ClipboardCheck className="size-3.5" />,
  email: <Mail className="size-3.5" />,
  other: <Users className="size-3.5" />,
};

export function ChannelTag({ item }: { item: Submission }) {
  const channel = channelOf(item);
  const info = channelInfo(channel);
  return (
    <span
      className="inline-flex items-center gap-1 text-[0.72rem] text-slate-600"
      title={info.long}
    >
      <span className="text-slate-500" aria-hidden="true">
        {CHANNEL_ICON[channel]}
      </span>
      {info.label}
    </span>
  );
}

const moneyError = (value: number | null) =>
  value === null
    ? undefined
    : Number.isNaN(value)
      ? "Type an amount like 48,250 or 48k."
      : value > MAX_LEAD_VALUE
        ? "That’s more than $10 billion. Check for extra zeros."
        : undefined;

const shortDate = (iso: string) =>
  new Date(iso).toLocaleDateString(undefined, { month: "short", day: "numeric" });
const dateTime = (iso: string) =>
  new Date(iso).toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });

/* ------------------------------------------------------- Stage picker -- */

/**
 * Where a lead stands: the path New → Contacted → Quoted → Won, with Lost to
 * the side. Each reached step shows the date it got there.
 */
export function StagePicker({ item }: { item: Submission }) {
  const update = useUpdateSubmission();
  const stage = leadStage(item);
  const history = stageHistory(item);
  const reachedAt = (id: LeadStage) =>
    [...history].reverse().find((change) => change.stage === id)?.at;
  const current = WIN_PATH.indexOf(stage);
  const furthest = Math.max(current, ...history.map((change) => WIN_PATH.indexOf(change.stage)));
  const move = (next: LeadStage) => update.mutate({ id: item.id, stage: next });

  return (
    <section aria-label="Pipeline stage" className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-[0.82rem] font-semibold text-[var(--lux-ink)]">Where it stands</h3>
        {stage === "lost" ? null : (
          <button
            type="button"
            onClick={() => move("lost")}
            className="rounded-lg px-2 py-1 text-[0.76rem] font-medium text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-800"
          >
            Mark as lost
          </button>
        )}
      </div>
      <ol
        role="radiogroup"
        aria-label="Stage"
        className="grid grid-cols-4 overflow-hidden rounded-xl bg-[#f3f5f9] p-1 ring-1 ring-inset ring-[rgb(13_24_48/0.06)]"
      >
        {WIN_PATH.map((id, index) => {
          const on = id === stage;
          const passed = stage !== "lost" && index < current;
          const reached = index <= furthest;
          const at = reachedAt(id);
          return (
            <li key={id} className="min-w-0">
              <button
                type="button"
                role="radio"
                aria-checked={on}
                onClick={() => move(id)}
                className={cn(
                  "flex h-full w-full min-w-0 flex-col items-start rounded-lg px-2.5 py-2 text-left transition-[background,box-shadow,color] duration-200 sm:px-3",
                  on
                    ? "bg-white shadow-[0_1px_2px_rgb(13_24_48/0.08),0_0_0_1px_rgb(13_24_48/0.06)]"
                    : "hover:bg-white/70",
                )}
              >
                <span className="flex w-full min-w-0 items-center gap-1.5">
                  <span
                    className={cn(
                      "grid size-4 shrink-0 place-items-center rounded-full text-white",
                      !on && !passed && "ring-1 ring-inset ring-slate-300",
                    )}
                    style={on || passed ? { background: STAGE_COLOR[id] } : undefined}
                    aria-hidden="true"
                  >
                    {passed ? <Check className="size-2.5" strokeWidth={3} /> : null}
                    {on ? <span className="size-1.5 rounded-full bg-white" /> : null}
                  </span>
                  <span
                    className={cn(
                      "truncate text-[0.8rem] font-semibold",
                      on ? "text-[var(--lux-ink)]" : passed ? "text-slate-700" : "text-slate-500",
                    )}
                  >
                    {leadStageLabel(id)}
                  </span>
                </span>
                <span className="mt-0.5 block truncate pl-[1.375rem] text-[0.7rem] tabular-nums text-slate-500">
                  {reached && at ? shortDate(at) : "\u00a0"}
                </span>
              </button>
            </li>
          );
        })}
      </ol>
      {stage === "lost" ? <LostReason item={item} /> : null}
    </section>
  );
}

function LostReason({ item }: { item: Submission }) {
  const update = useUpdateSubmission();
  return (
    <div className="flex flex-wrap items-center gap-2 rounded-xl bg-slate-50 px-3 py-2.5 ring-1 ring-inset ring-slate-200">
      <span className="flex items-center gap-1.5 text-[0.8rem] font-semibold text-slate-700">
        <X className="size-3.5 text-slate-400" aria-hidden="true" />
        Lost {shortDate(stageSince(item))}
      </span>
      <label className="ml-auto flex items-center gap-2 text-[0.78rem] text-slate-600">
        Reason
        <select
          className={cn(inputClass, "min-h-9 w-auto py-1 pr-8")}
          value={item.lostReason ?? ""}
          onChange={(event) => update.mutate({ id: item.id, lostReason: event.target.value })}
        >
          <option value="">Not recorded</option>
          {LOST_REASONS.map((reason) => (
            <option key={reason}>{reason}</option>
          ))}
        </select>
      </label>
      <p className="w-full text-[0.74rem] text-slate-500">Pick a step above to reopen it.</p>
    </div>
  );
}

/* --------------------------------------------------------- Job value -- */

/** The quote, then the contract amount once won. Saves when you leave the field. */
export function ValueField({ item, autoFocus = false }: { item: Submission; autoFocus?: boolean }) {
  const update = useUpdateSubmission();
  const stage = leadStage(item);
  const stored = item.value === undefined ? "" : moneyFull(item.value).replace("$", "");
  const [text, setText] = useState(stored);
  const [saved, setSaved] = useState(false);
  const focused = useRef(false);
  useEffect(() => {
    if (!focused.current) setText(stored);
  }, [stored]);
  const parsed = parseMoney(text);
  const error = moneyError(parsed);
  const label =
    stage === "won" ? "Job value" : stage === "quoted" ? "Quote amount" : "Estimated job value";
  const missing = (stage === "won" || stage === "quoted") && item.value === undefined;

  const save = () => {
    focused.current = false;
    if (error || parsed === (item.value ?? null)) return;
    update.mutate({ id: item.id, value: parsed }, { onSuccess: () => setSaved(true) });
  };
  useEffect(() => {
    if (!saved) return;
    const timer = window.setTimeout(() => setSaved(false), 2000);
    return () => window.clearTimeout(timer);
  }, [saved]);

  return (
    <Field
      label={label}
      error={error}
      hint={
        saved ? (
          <span className="font-medium text-emerald-700">Saved</span>
        ) : missing ? (
          <span className="font-medium text-amber-700">
            Add the amount so this job counts toward revenue.
          </span>
        ) : stage === "won" ? (
          "The final contract amount. It counts toward revenue on the Command center."
        ) : (
          "Your quote now; update it to the contract amount when it’s won."
        )
      }
    >
      <span className="relative block">
        <CircleDollarSign
          className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400"
          aria-hidden="true"
        />
        <input
          inputMode="decimal"
          autoFocus={autoFocus}
          className={cn(inputClass, "pl-9 tabular-nums", missing && "border-amber-300")}
          placeholder="e.g. 48,250"
          value={text}
          onFocus={() => {
            focused.current = true;
          }}
          onChange={(event) => setText(event.target.value)}
          onBlur={save}
          onKeyDown={(event) => {
            if (event.key === "Enter") (event.target as HTMLInputElement).blur();
          }}
        />
      </span>
    </Field>
  );
}

/** The lead's moves, newest first, with how long each step took. */
export function StageTimeline({ item }: { item: Submission }) {
  const history = stageHistory(item);
  if (history.length < 2) return null;
  const rows = history.map((change, index) => ({
    ...change,
    after: index ? Date.parse(change.at) - Date.parse(history[index - 1]!.at) : 0,
  }));
  return (
    <section aria-label="Stage history">
      <h3 className="mb-2 text-[0.82rem] font-semibold text-[var(--lux-ink)]">History</h3>
      <ol className="space-y-1.5 border-l border-slate-200 pl-3.5">
        {rows.reverse().map((change, index) => (
          <li key={`${change.at}-${index}`} className="relative text-[0.78rem] text-slate-600">
            <span
              className="absolute -left-[1.16rem] top-1.5 size-2 rounded-full ring-2 ring-white"
              style={{ background: STAGE_COLOR[change.stage] }}
              aria-hidden="true"
            />
            <span className="font-medium text-slate-800">
              {change.stage === "new" ? "Came in" : leadStageLabel(change.stage)}
            </span>{" "}
            · {dateTime(change.at)}
            {change.after ? (
              <span className="text-slate-400"> · {waitingText(change.after)} later</span>
            ) : null}
          </li>
        ))}
      </ol>
    </section>
  );
}

/* -------------------------------------------------------------- Board -- */

const BOARD_LIMIT = 30;

/**
 * Every lead as a card in its stage's column. Drag a card to another column
 * (or use its next-step button) to move it. Phones show one stage at a time.
 */
export function LeadBoard({
  leads,
  onOpen,
}: {
  leads: Submission[];
  onOpen: (item: Submission, focusValue?: boolean) => void;
}) {
  const update = useUpdateSubmission();
  const [phoneStage, setPhoneStage] = useState<LeadStage>("new");
  const [over, setOver] = useState<LeadStage | null>(null);
  const dragged = useRef<string | null>(null);

  const column = (stage: LeadStage) =>
    leads
      .filter((item) => leadStage(item) === stage)
      .sort((a, b) =>
        stage === "won" || stage === "lost"
          ? stageSince(b).localeCompare(stageSince(a))
          : stageSince(a).localeCompare(stageSince(b)),
      );

  const move = (item: Submission, stage: LeadStage) => {
    if (leadStage(item) === stage) return;
    update.mutate({ id: item.id, stage });
    // Quoted or won with no amount: open it so the value can go in straight away.
    if ((stage === "quoted" || stage === "won") && item.value === undefined)
      onOpen({ ...item, stage }, true);
  };

  const drop = (event: DragEvent, stage: LeadStage) => {
    event.preventDefault();
    setOver(null);
    const id = dragged.current ?? event.dataTransfer.getData("text/plain");
    dragged.current = null;
    const item = leads.find((lead) => lead.id === id);
    if (item) move(item, stage);
  };

  const card = (item: Submission) => (
    <LeadCard
      key={item.id}
      item={item}
      onOpen={() => onOpen(item)}
      onAdvance={(stage) => move(item, stage)}
      onDragStart={(event) => {
        dragged.current = item.id;
        event.dataTransfer.setData("text/plain", item.id);
        event.dataTransfer.effectAllowed = "move";
      }}
    />
  );

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {/* Phones: one stage at a time. */}
      <div className="lg:hidden">
        <div
          role="tablist"
          aria-label="Pipeline stage"
          className="flex gap-1.5 overflow-x-auto border-b border-slate-100 px-3 py-2.5 [scrollbar-width:none]"
        >
          {LEAD_STAGES.map((stage) => {
            const on = phoneStage === stage.id;
            return (
              <button
                key={stage.id}
                type="button"
                role="tab"
                aria-selected={on}
                onClick={() => setPhoneStage(stage.id)}
                className={cn(
                  "inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-[0.82rem] font-medium transition-colors",
                  on
                    ? "bg-[var(--lux-accent)] text-white"
                    : "bg-white text-slate-600 ring-1 ring-inset ring-slate-200",
                )}
              >
                {stage.label}
                <span className={cn("tabular-nums", on ? "text-white/80" : "text-slate-400")}>
                  {column(stage.id).length}
                </span>
              </button>
            );
          })}
        </div>
        <ul className="space-y-2.5 p-3">
          {column(phoneStage).map((item) => (
            <li key={item.id}>{card(item)}</li>
          ))}
          {!column(phoneStage).length ? (
            <li className="px-2 py-8 text-center text-[0.84rem] text-slate-500">
              No leads in {leadStageLabel(phoneStage).toLowerCase()} right now.
            </li>
          ) : null}
        </ul>
      </div>

      {/* Desktop: the board. */}
      <div className="hidden min-h-0 flex-1 gap-3 overflow-x-auto p-3 lg:grid lg:grid-cols-5 xl:p-4">
        {LEAD_STAGES.map((stage) => {
          const list = column(stage.id);
          const total = list.reduce((sum, item) => sum + (item.value ?? 0), 0);
          return (
            <section
              key={stage.id}
              aria-label={stage.label}
              onDragOver={(event) => {
                event.preventDefault();
                event.dataTransfer.dropEffect = "move";
                if (over !== stage.id) setOver(stage.id);
              }}
              onDragLeave={(event) => {
                if (!event.currentTarget.contains(event.relatedTarget as Node | null))
                  setOver(null);
              }}
              onDrop={(event) => drop(event, stage.id)}
              className={cn(
                "flex min-h-0 min-w-[12rem] flex-col rounded-2xl bg-[#f5f7fa] ring-1 ring-inset ring-[rgb(13_24_48/0.05)] transition-[box-shadow,background] duration-150",
                over === stage.id &&
                  "bg-[var(--lux-accent-wash)] ring-2 ring-[var(--lux-accent-bright)]",
              )}
            >
              <header className="flex shrink-0 items-center justify-between gap-2 px-3 pb-2 pt-2.5">
                <h3 className="flex min-w-0 items-center gap-2 text-[0.82rem] font-semibold text-[var(--lux-ink)]">
                  <span
                    className="size-2 shrink-0 rounded-full"
                    style={{ background: STAGE_COLOR[stage.id] }}
                    aria-hidden="true"
                  />
                  {stage.label}
                  <span className="font-normal tabular-nums text-slate-500">{list.length}</span>
                </h3>
                {total ? (
                  <span className="truncate text-[0.74rem] font-medium tabular-nums text-slate-600">
                    {money(total)}
                  </span>
                ) : null}
              </header>
              <ul className="min-h-0 flex-1 space-y-2 overflow-y-auto px-2 pb-2">
                {list.slice(0, BOARD_LIMIT).map((item) => (
                  <li key={item.id}>{card(item)}</li>
                ))}
                {list.length > BOARD_LIMIT ? (
                  <li className="px-2 py-2 text-center text-[0.74rem] text-slate-500">
                    And {list.length - BOARD_LIMIT} more. Use the list to search them.
                  </li>
                ) : null}
                {!list.length ? (
                  <li className="rounded-xl border border-dashed border-slate-300 px-3 py-6 text-center text-[0.76rem] text-slate-600">
                    {stage.hint}
                  </li>
                ) : null}
              </ul>
            </section>
          );
        })}
      </div>
    </div>
  );
}

function LeadCard({
  item,
  onOpen,
  onAdvance,
  onDragStart,
}: {
  item: Submission;
  onOpen: () => void;
  onAdvance: (stage: LeadStage) => void;
  onDragStart: (event: DragEvent) => void;
}) {
  const stage = leadStage(item);
  const due = followUp(item);
  const next = WIN_PATH[WIN_PATH.indexOf(stage) + 1];
  const emergency = item.tags?.includes("emergency");
  return (
    <article
      draggable
      onDragStart={onDragStart}
      className={cn(
        "group relative cursor-grab rounded-xl bg-white p-3 shadow-[0_1px_2px_rgb(13_24_48/0.06)] ring-1 ring-[rgb(13_24_48/0.07)] transition-shadow hover:shadow-[0_4px_14px_rgb(13_24_48/0.08)] active:cursor-grabbing",
        due && "ring-amber-300",
      )}
    >
      <GripVertical
        className="absolute right-1.5 top-2.5 size-3.5 text-slate-300 opacity-0 transition-opacity group-hover:opacity-100 max-lg:hidden"
        aria-hidden="true"
      />
      <button
        type="button"
        onClick={onOpen}
        className="block w-full pr-3 text-left after:absolute after:inset-0 after:rounded-xl focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-[var(--lux-accent-bright)]"
      >
        <span className="flex items-center gap-1.5">
          {!item.read ? (
            <span className="size-2 shrink-0 rounded-full bg-brand" aria-label="Unread" />
          ) : null}
          <span className="truncate text-[0.86rem] font-semibold leading-snug text-[var(--lux-ink)]">
            {leadName(item)}
          </span>
        </span>
        <span className="mt-0.5 block truncate text-[0.74rem] text-slate-500">
          {[item.fields.business, item.fields.interest].filter(Boolean).join(" · ") || "—"}
        </span>
      </button>
      <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1">
        {emergency ? <Pill tone="red">Emergency</Pill> : null}
        {item.value !== undefined ? (
          <span className="text-[0.8rem] font-semibold tabular-nums text-slate-800">
            {moneyFull(item.value)}
          </span>
        ) : stage === "quoted" || stage === "won" ? (
          <span className="text-[0.74rem] font-medium text-amber-700">No amount yet</span>
        ) : null}
        {stage === "lost" && item.lostReason ? (
          <span className="text-[0.74rem] text-slate-500">{item.lostReason}</span>
        ) : null}
      </div>
      <div className="mt-2 flex items-center justify-between gap-2">
        <span className="flex min-w-0 items-center gap-2">
          <ChannelTag item={item} />
        </span>
        <span
          className={cn(
            "shrink-0 text-[0.7rem] tabular-nums",
            due ? "font-semibold text-amber-700" : "text-slate-500",
          )}
          title={
            due ? due.reason : `In ${leadStageLabel(stage)} since ${dateTime(stageSince(item))}`
          }
        >
          {due ? `${waitingText(due.waitingMs)} waiting` : timeAgo(stageSince(item))}
        </span>
      </div>
      {next && stage !== "lost" ? (
        <button
          type="button"
          onClick={() => onAdvance(next)}
          className="relative z-[1] mt-2 inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[0.72rem] font-semibold text-[var(--lux-accent)] transition-colors hover:bg-[var(--lux-accent-wash)] lg:absolute lg:bottom-2 lg:right-2 lg:mt-0 lg:bg-white lg:opacity-0 lg:shadow-[0_0_0_4px_white] lg:focus-visible:opacity-100 lg:group-hover:opacity-100"
          title={`Move to ${leadStageLabel(next)}`}
        >
          {leadStageLabel(next)}
          <ArrowRight className="size-3.5" />
        </button>
      ) : null}
    </article>
  );
}

/* ------------------------------------------------------ Add / edit lead -- */

const SERVICES = [...divisions.map((division) => division.title), "Other"];

type Draft = {
  channel: Exclude<LeadChannel, "form">;
  receivedOn: string;
  firstName: string;
  lastName: string;
  business: string;
  phone: string;
  email: string;
  location: string;
  interest: string;
  message: string;
  stage: LeadStage;
  value: string;
};

const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

/**
 * Logs a lead that didn't come through the contact form (a call, a Jobber
 * request, an email or a referral), or edits one logged earlier.
 */
export function LeadForm({
  existing,
  onClose,
  onSaved,
}: {
  /** A hand-logged lead to edit; leave out to add one. */
  existing?: Submission;
  onClose: () => void;
  onSaved?: (item: Submission) => void;
}) {
  const create = useCreateLead();
  const update = useUpdateSubmission();
  const [draft, setDraft] = useState<Draft>(() => ({
    channel: existing ? (channelOf(existing) as Draft["channel"]) : "call",
    receivedOn: pacificDate(existing ? new Date(existing.createdAt) : new Date()),
    firstName: existing?.fields.firstName ?? "",
    lastName: existing?.fields.lastName ?? "",
    business: existing?.fields.business ?? "",
    phone: existing?.fields.phone ?? "",
    email: existing?.fields.email ?? "",
    location: existing?.fields.location ?? "",
    interest: existing?.fields.interest ?? "",
    message: existing?.fields.message ?? "",
    stage: "new",
    value: "",
  }));
  const [tried, setTried] = useState(false);
  const [problem, setProblem] = useState("");
  const set = <K extends keyof Draft>(key: K, value: Draft[K]) =>
    setDraft((current) => ({ ...current, [key]: value }));

  const value = parseMoney(draft.value);
  const errors = {
    who:
      draft.firstName.trim() || draft.lastName.trim() || draft.business.trim()
        ? undefined
        : "Add a name or a company.",
    email:
      draft.email.trim() && !EMAIL.test(draft.email.trim())
        ? "Check the email address."
        : undefined,
    value: moneyError(value),
    receivedOn: draft.receivedOn > pacificDate() ? "The date can’t be in the future." : undefined,
  };
  const invalid = Object.values(errors).some(Boolean);
  const busy = create.isPending || update.isPending;

  const save = () => {
    setTried(true);
    setProblem("");
    if (invalid || busy) return;
    const fields = {
      firstName: draft.firstName.trim(),
      lastName: draft.lastName.trim(),
      business: draft.business.trim(),
      phone: draft.phone.trim(),
      email: draft.email.trim(),
      location: draft.location.trim(),
      interest: draft.interest,
      message: draft.message.trim(),
    };
    const fail = (cause: unknown) =>
      setProblem(
        cause instanceof Error && cause.message
          ? cause.message
          : "Couldn’t save. Check the connection and try again.",
      );
    if (existing) {
      update.mutate(
        { id: existing.id, channel: draft.channel, fields },
        {
          onSuccess: (saved) => {
            onSaved?.(saved as Submission);
            onClose();
          },
          onError: fail,
        },
      );
      return;
    }
    const lead: NewLead = {
      ...fields,
      channel: draft.channel,
      receivedOn: draft.receivedOn,
      stage: draft.stage,
      value: value === null || Number.isNaN(value) ? null : value,
    };
    create.mutate(lead, {
      onSuccess: (saved) => {
        onSaved?.(saved);
        onClose();
      },
      onError: fail,
    });
  };

  return (
    <Drawer
      label={existing ? "Edit lead" : "Add a lead"}
      title={existing ? "Edit lead details" : "Add a lead"}
      subtitle={
        existing
          ? "Contact details for a lead you logged."
          : "Log a call, Jobber request or email so the job shows in the pipeline and revenue."
      }
      icon={<UserRoundPlus className="size-5" />}
      onClose={onClose}
      onSubmit={save}
      footer={
        <DrawerFooter
          shortcut
          error={Boolean(problem) || (tried && invalid)}
          message={
            problem || (tried && invalid ? "Fix the highlighted fields to save." : undefined)
          }
        >
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={save} disabled={busy}>
            {existing ? "Save details" : "Add lead"}
          </Button>
        </DrawerFooter>
      }
    >
      <div className="space-y-5">
        <Field label="How it came in" required>
          <span className="grid gap-1.5 sm:grid-cols-2">
            {MANUAL_CHANNELS.map((channel) => {
              const on = draft.channel === channel.id;
              return (
                <button
                  key={channel.id}
                  type="button"
                  aria-pressed={on}
                  onClick={() => set("channel", channel.id as Draft["channel"])}
                  className={cn(
                    "flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-left ring-1 ring-inset transition-[background,box-shadow]",
                    on
                      ? "bg-[var(--lux-accent-wash)] ring-2 ring-[var(--lux-accent-bright)]"
                      : "bg-white ring-slate-200 hover:ring-slate-300",
                  )}
                >
                  <span
                    className={cn(
                      "grid size-7 shrink-0 place-items-center rounded-lg",
                      on ? "bg-white text-[var(--lux-accent)]" : "bg-slate-100 text-slate-500",
                    )}
                    aria-hidden="true"
                  >
                    {CHANNEL_ICON[channel.id]}
                  </span>
                  <span className="min-w-0">
                    <span className="block text-[0.84rem] font-medium text-slate-900">
                      {channel.label}
                    </span>
                    <span className="block truncate text-[0.72rem] text-slate-500">
                      {channel.long}
                    </span>
                  </span>
                </button>
              );
            })}
          </span>
        </Field>
        {draft.channel !== "other" ? (
          <p className="-mt-2 flex items-center gap-1.5 text-[0.76rem] text-slate-500">
            <Globe2 className="size-3.5 text-emerald-600" aria-hidden="true" />
            Counts toward what the website earns.
          </p>
        ) : null}

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="First name" error={tried ? errors.who : undefined}>
            <input
              className={inputClass}
              value={draft.firstName}
              onChange={(event) => set("firstName", event.target.value)}
              autoComplete="off"
            />
          </Field>
          <Field label="Last name">
            <input
              className={inputClass}
              value={draft.lastName}
              onChange={(event) => set("lastName", event.target.value)}
              autoComplete="off"
            />
          </Field>
          <Field label="Company" className="sm:col-span-2">
            <input
              className={inputClass}
              value={draft.business}
              onChange={(event) => set("business", event.target.value)}
              autoComplete="off"
            />
          </Field>
          <Field label="Phone">
            <input
              type="tel"
              className={inputClass}
              value={draft.phone}
              onChange={(event) => set("phone", event.target.value)}
              autoComplete="off"
            />
          </Field>
          <Field label="Email" error={tried ? errors.email : undefined}>
            <input
              type="email"
              className={inputClass}
              value={draft.email}
              onChange={(event) => set("email", event.target.value)}
              autoComplete="off"
            />
          </Field>
          <Field label="Project location" hint="City, State">
            <input
              className={inputClass}
              value={draft.location}
              onChange={(event) => set("location", event.target.value)}
              placeholder="e.g. Riverside, CA"
            />
          </Field>
          <Field label="Service">
            <select
              className={inputClass}
              value={draft.interest}
              onChange={(event) => set("interest", event.target.value)}
            >
              <option value="">Not sure yet</option>
              {SERVICES.map((service) => (
                <option key={service}>{service}</option>
              ))}
              {draft.interest && !SERVICES.includes(draft.interest) ? (
                <option>{draft.interest}</option>
              ) : null}
            </select>
          </Field>
          <Field label="About the job" className="sm:col-span-2">
            <textarea
              rows={3}
              className={inputClass}
              value={draft.message}
              onChange={(event) => set("message", event.target.value)}
              placeholder="What they need, site details, anything said on the call."
            />
          </Field>
          {existing ? null : (
            <Field label="Date received" error={errors.receivedOn}>
              <input
                type="date"
                className={inputClass}
                value={draft.receivedOn}
                max={pacificDate()}
                onChange={(event) => set("receivedOn", event.target.value)}
              />
            </Field>
          )}
        </div>

        {existing ? null : (
          <div className="space-y-4 border-t border-slate-100 pt-4">
            <Field label="Where it stands">
              <span className="block overflow-x-auto [scrollbar-width:none]">
                <Segmented
                  label="Stage"
                  value={draft.stage}
                  onChange={(stage) => set("stage", stage)}
                  options={LEAD_STAGES.map((stage) => ({ value: stage.id, label: stage.label }))}
                />
              </span>
            </Field>
            <Field
              label={draft.stage === "won" ? "Job value" : "Quote or estimated value"}
              error={errors.value}
              hint="Optional. Add it now or later."
            >
              <span className="relative block">
                <CircleDollarSign
                  className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400"
                  aria-hidden="true"
                />
                <input
                  inputMode="decimal"
                  className={cn(inputClass, "pl-9 tabular-nums")}
                  placeholder="e.g. 48,250"
                  value={draft.value}
                  onChange={(event) => set("value", event.target.value)}
                />
              </span>
            </Field>
          </div>
        )}
      </div>
    </Drawer>
  );
}
