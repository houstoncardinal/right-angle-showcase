/**
 * /admin › Leads: every lead from the website and where it stands. Contact
 * form messages arrive on their own; calls, Jobber requests and emails are
 * added with "Add lead". Each lead moves New → Contacted → Quoted → Won or
 * Lost with its job value, as a list (to read and reply) or a board.
 */
import { useNavigate, useSearch } from "@tanstack/react-router";
import {
  ArrowLeft,
  BellRing,
  ChevronDown,
  ChevronUp,
  Download,
  FileText,
  Inbox,
  KanbanSquare,
  List,
  Mail,
  PencilLine,
  Phone,
  Plus,
  Search,
  ShieldAlert,
  Siren,
  Trash2,
  Trophy,
} from "lucide-react";
import { useEffect, useMemo, useState, type ReactNode } from "react";

import {
  SUBMISSION_TAGS,
  csvEscape,
  submissionRef,
  type Submission,
  type SubmissionTag,
} from "@/data/admin";
import {
  LEAD_STAGES,
  channelInfo,
  channelOf,
  followUp,
  isWebsiteLead,
  leadStage,
  leadStageLabel,
  leadSummary,
  waitingText,
  type LeadStage,
} from "@/data/leads";
import { cn } from "@/lib/utils";
import { InboxInsights } from "./InboxInsights";
import {
  ChannelTag,
  LeadBoard,
  LeadForm,
  StagePicker,
  StageTimeline,
  ValueField,
} from "./LeadPipeline";
import { leadName, stageTone } from "./lead-ui";
import { money, moneyFull } from "./contract-fit";
import {
  Button,
  Drawer,
  Empty,
  Field,
  Fill,
  Kpi,
  KpiRow,
  Loading,
  PageHeader,
  Panel,
  Pill,
  Screen,
  Segmented,
  inputClass,
  timeAgo,
  useAdminData,
  useDeleteSubmission,
  useUpdateSubmission,
  type PillTone,
} from "./kit";

const tagTone: Record<SubmissionTag, PillTone> = {
  emergency: "red",
  partner: "green",
  government: "brand",
  repeat: "slate",
};

const reference = (item: Submission) => (item.number ? submissionRef(item.number) : "");

/** "Riverside, CA" / "Riverside, CA, US" from the stored visit details. */
const placeOf = (item: Submission) => {
  const c = item.context;
  if (!c) return "";
  return [c.city, c.region, c.country && c.country !== "US" ? c.country : ""]
    .filter(Boolean)
    .join(", ");
};

/** "Desktop · Chrome · Windows" */
const deviceLine = (item: Submission) =>
  [item.context?.device, item.context?.browser, item.context?.os].filter(Boolean).join(" · ");

const duration = (seconds?: number) =>
  seconds === undefined
    ? ""
    : seconds < 60
      ? `${seconds} sec`
      : `${Math.floor(seconds / 60)} min ${seconds % 60 ? `${seconds % 60} sec` : ""}`.trim();

const isOpen = (item: Submission) => {
  const stage = leadStage(item);
  return stage !== "won" && stage !== "lost";
};

function Tags({ item }: { item: Submission }) {
  if (!item.tags?.length) return null;
  return (
    <span className="flex flex-wrap gap-1">
      {item.tags.map((tag) => (
        <Pill key={tag} tone={tagTone[tag]}>
          {tag === "emergency" ? <Siren className="size-3" aria-hidden="true" /> : null}
          {SUBMISSION_TAGS[tag]}
        </Pill>
      ))}
    </span>
  );
}

type View = "all" | LeadStage | "follow" | "emergency" | "spam";

export function RequestsScreen() {
  const { data, isLoading } = useAdminData();
  const update = useUpdateSubmission();
  const remove = useDeleteSubmission();
  const { layout = "list" } = useSearch({ from: "/admin/requests" });
  const navigate = useNavigate();
  const [view, setView] = useState<View>("all");
  const [query, setQuery] = useState("");
  const [openId, setOpenId] = useState<string | null>(null);
  const [focusValue, setFocusValue] = useState(false);
  const [form, setForm] = useState<{ existing?: Submission } | null>(null);

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (data?.submissions ?? []).filter((item) => {
      if (view === "spam" ? !item.spam : item.spam) return false;
      if (view === "emergency" && !(item.tags?.includes("emergency") && isOpen(item))) return false;
      if (view === "follow" && !followUp(item)) return false;
      if (LEAD_STAGES.some((stage) => stage.id === view) && leadStage(item) !== view) return false;
      if (!q) return true;
      const haystack = [
        ...Object.values(item.fields),
        reference(item),
        ...(item.tags ?? []).map((tag) => SUBMISSION_TAGS[tag]),
        item.page ?? "",
        item.context?.source ?? "",
        placeOf(item),
        item.notes,
        leadStageLabel(leadStage(item)),
        channelInfo(channelOf(item)).label,
        item.lostReason ?? "",
      ];
      return haystack.join(" ").toLowerCase().includes(q);
    });
  }, [data?.submissions, view, query]);

  if (isLoading || !data) return <Loading />;
  const real = data.submissions.filter((s) => !s.spam);
  const summary = leadSummary(real);
  const fromWebsite = leadSummary(real.filter(isWebsiteLead));
  const selected = data.submissions.find((item) => item.id === openId);
  const unread = real.filter((s) => !s.read).length;
  const emergencies = real.filter((s) => isOpen(s) && s.tags?.includes("emergency")).length;
  const oldest = summary.followUps[0];

  const setLayout = (next: "list" | "board") =>
    void navigate({
      to: "/admin/requests",
      search: next === "board" ? { layout: "board" } : {},
      replace: true,
    });

  const exportCsv = () => {
    const header = [
      "Reference",
      "Received",
      "Came in by",
      "Stage",
      "Job value",
      "Lost reason",
      "Tags",
      "First name",
      "Last name",
      "Email",
      "Phone",
      "Business",
      "Location",
      "Interested in",
      "Timeline",
      "Message",
      "Notes",
      "Sent from page",
      "Visit source",
      "Campaign",
      "Landing page",
      "Device",
      "Visitor location",
      "Time to complete",
    ];
    const lines = rows.map((item) => [
      reference(item),
      new Date(item.createdAt).toLocaleString(),
      channelInfo(channelOf(item)).long,
      leadStageLabel(leadStage(item)),
      item.value ?? "",
      item.lostReason ?? "",
      (item.tags ?? []).map((tag) => SUBMISSION_TAGS[tag]).join("; "),
      item.fields.firstName,
      item.fields.lastName,
      item.fields.email,
      item.fields.phone,
      item.fields.business,
      item.fields.location ?? "",
      item.fields.interest,
      item.fields.timeline ?? "",
      item.fields.message,
      item.notes,
      item.page ?? "",
      item.context?.source ?? "",
      item.context?.campaign ?? "",
      item.context?.landing ?? "",
      deviceLine(item),
      placeOf(item),
      duration(item.context?.seconds),
    ]);
    const csv = [header, ...lines].map((line) => line.map(csvEscape).join(",")).join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    Object.assign(document.createElement("a"), {
      href: url,
      download: `ras-leads-${new Date().toISOString().slice(0, 10)}.csv`,
    }).click();
    URL.revokeObjectURL(url);
  };

  const visible = selected && rows.some((row) => row.id === selected.id) ? selected : null;
  const open = (item: Submission, withValue = false) => {
    setOpenId(item.id);
    setFocusValue(withValue);
    if (!item.read) update.mutate({ id: item.id, read: true });
  };
  const index = visible ? rows.findIndex((row) => row.id === visible.id) : -1;
  const deleteLead = (item: Submission) => {
    const next = rows[index + 1] ?? rows[index - 1];
    remove.mutate(item.id);
    setOpenId(layout === "list" ? (next?.id ?? null) : null);
  };
  const percent = (rate: number | null) => (rate === null ? "—" : `${Math.round(rate * 100)}%`);

  return (
    <Screen>
      <PageHeader
        title="Leads"
        description="Every lead from the website and where it stands. Contact form messages arrive on their own; add calls and Jobber requests with Add lead."
        actions={
          <>
            <Segmented
              label="Layout"
              value={layout}
              onChange={setLayout}
              options={[
                {
                  value: "list",
                  label: (
                    <span className="inline-flex items-center gap-1.5">
                      <List className="size-3.5" /> List
                    </span>
                  ),
                },
                {
                  value: "board",
                  label: (
                    <span className="inline-flex items-center gap-1.5">
                      <KanbanSquare className="size-3.5" /> Pipeline
                    </span>
                  ),
                },
              ]}
            />
            <Button variant="secondary" onClick={exportCsv} disabled={!rows.length}>
              <Download className="size-4" /> <span className="max-sm:sr-only">Export CSV</span>
            </Button>
            <Button onClick={() => setForm({})}>
              <Plus className="size-4" /> Add lead
            </Button>
          </>
        }
      />

      <KpiRow>
        <Kpi
          label="New leads"
          value={summary.byStage.new.count}
          icon={emergencies ? <Siren /> : <Inbox />}
          tone={emergencies ? "alert" : "default"}
          hint={emergencies ? `${emergencies} emergency · call them first` : `${unread} unread`}
        />
        <Kpi
          label="Need a follow-up"
          value={summary.followUps.length}
          icon={<BellRing />}
          hint={
            oldest
              ? `${leadName(oldest.item)}: ${waitingText(oldest.followUp.waitingMs)} waiting`
              : "Everyone has heard back"
          }
        />
        <Kpi
          label="Open quotes"
          value={money(summary.quotedValue)}
          icon={<FileText />}
          hint={`${summary.quotedCount} quote${summary.quotedCount === 1 ? "" : "s"} waiting on a decision`}
        />
        <Kpi
          label={`Won in ${summary.year}`}
          value={money(summary.wonValue)}
          current={summary.wonValue}
          previous={summary.wonValueLastYear}
          icon={<Trophy />}
          hint={
            summary.wonCount
              ? `${summary.wonCount} job${summary.wonCount === 1 ? "" : "s"} · ${percent(summary.winRate)} win rate · ${money(fromWebsite.wonValue)} from the website`
              : "Mark leads Won with a job value to track revenue"
          }
        />
      </KpiRow>

      {layout === "board" ? (
        <Fill className="flex">
          <Panel fill flush className="flex-1" bodyClassName="flex flex-col lg:overflow-hidden">
            {real.length ? (
              <LeadBoard leads={real} onOpen={open} />
            ) : (
              <div className="p-4">
                <NoLeads onAdd={() => setForm({})} />
              </div>
            )}
          </Panel>
          {selected ? (
            <Drawer
              label="Lead"
              title={leadName(selected)}
              subtitle={<LeadSubtitle item={selected} />}
              width="max-w-2xl"
              onClose={() => setOpenId(null)}
              footer={
                <LeadFooter
                  item={selected}
                  onDelete={() => deleteLead(selected)}
                  onEdit={() => setForm({ existing: selected })}
                />
              }
            >
              <LeadBody item={selected} focusValue={focusValue} />
            </Drawer>
          ) : null}
        </Fill>
      ) : (
        <Fill className="grid gap-4 lg:grid-cols-[minmax(20rem,26rem)_minmax(0,1fr)]">
          <Panel
            fill
            flush
            className={cn(visible && "hidden lg:flex")}
            bodyClassName="flex flex-col lg:overflow-hidden"
          >
            <div className="shrink-0 space-y-2 border-b border-slate-100 p-3">
              <label className="relative block">
                <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
                <input
                  className={cn(inputClass, "pl-9")}
                  placeholder="Search name, company, reference, stage…"
                  aria-label="Search leads"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
              </label>
              <div className="overflow-x-auto [scrollbar-width:none]">
                <Segmented
                  label="Filter by stage"
                  value={view}
                  onChange={setView}
                  options={[
                    { value: "all", label: `All (${real.length})` },
                    ...LEAD_STAGES.map((stage) => ({ value: stage.id, label: stage.label })),
                    ...(summary.followUps.length
                      ? [
                          {
                            value: "follow" as const,
                            label: `Follow up (${summary.followUps.length})`,
                          },
                        ]
                      : []),
                    ...(emergencies ? [{ value: "emergency" as const, label: "Emergency" }] : []),
                    { value: "spam", label: "Spam" },
                  ]}
                />
              </div>
            </div>
            {rows.length ? (
              <ul className="divide-y divide-slate-100 lg:min-h-0 lg:flex-1 lg:overflow-y-auto">
                {rows.map((item) => (
                  <li key={item.id}>
                    <LeadRow
                      item={item}
                      current={visible?.id === item.id}
                      onOpen={() => open(item)}
                    />
                  </li>
                ))}
              </ul>
            ) : (
              <div className="p-4">
                {!real.length && view === "all" && !query ? (
                  <NoLeads onAdd={() => setForm({})} />
                ) : (
                  <Empty
                    title={view === "spam" ? "No spam caught" : "No leads here"}
                    icon={<Inbox className="size-5" />}
                  >
                    {view === "spam"
                      ? "Spam bots are filtered automatically."
                      : view === "emergency"
                        ? "No open emergency requests."
                        : view === "follow"
                          ? "Every lead has heard back."
                          : query
                            ? "Try another search."
                            : `No leads are ${leadStageLabel(view as LeadStage).toLowerCase()} right now.`}
                  </Empty>
                )}
              </div>
            )}
          </Panel>

          {visible ? (
            <LeadPanel
              key={visible.id}
              item={visible}
              focusValue={focusValue}
              onClose={() => setOpenId(null)}
              onStep={(step) => {
                const next = rows[index + step];
                if (next) open(next);
              }}
              canStep={{ prev: index > 0, next: index >= 0 && index < rows.length - 1 }}
              onDelete={() => deleteLead(visible)}
              onEdit={() => setForm({ existing: visible })}
            />
          ) : (
            <InboxInsights
              submissions={data.submissions}
              onView={(next) => {
                setView(next);
                setQuery("");
              }}
              onSearch={(text) => {
                setView("all");
                setQuery(text);
              }}
            />
          )}
        </Fill>
      )}

      {form ? (
        <LeadForm
          {...(form.existing ? { existing: form.existing } : {})}
          onClose={() => setForm(null)}
          onSaved={(item) => {
            setOpenId(item.id);
            setFocusValue(false);
          }}
        />
      ) : null}
    </Screen>
  );
}

function NoLeads({ onAdd }: { onAdd: () => void }) {
  return (
    <Empty title="No leads yet" icon={<Inbox className="size-5" />}>
      <span className="block">
        Contact form messages appear here the moment they’re sent. Log phone calls and Jobber
        requests with Add lead so every job counts.
      </span>
      <span className="mt-3 inline-block">
        <Button size="sm" onClick={onAdd}>
          <Plus className="size-4" /> Add lead
        </Button>
      </span>
    </Empty>
  );
}

function LeadRow({
  item,
  current,
  onOpen,
}: {
  item: Submission;
  current: boolean;
  onOpen: () => void;
}) {
  const stage = leadStage(item);
  const due = followUp(item);
  return (
    <button
      type="button"
      onClick={onOpen}
      aria-current={current ? "true" : undefined}
      className={cn(
        "block w-full px-3.5 py-3 text-left transition-colors",
        current ? "bg-brand/[0.06] shadow-[inset_3px_0_0_var(--brand)]" : "hover:bg-slate-50",
      )}
    >
      <span className="flex items-center gap-2">
        {!item.read ? (
          <span className="size-2 shrink-0 rounded-full bg-brand" aria-label="Unread" />
        ) : null}
        <span
          className={cn(
            "min-w-0 flex-1 truncate text-sm text-slate-900",
            !item.read && "font-semibold",
          )}
        >
          {leadName(item)}
        </span>
        {item.value !== undefined ? (
          <span className="shrink-0 text-xs font-semibold tabular-nums text-slate-700">
            {money(item.value)}
          </span>
        ) : null}
        <span
          className={cn("shrink-0 text-xs", due ? "font-medium text-amber-700" : "text-slate-400")}
          title={due?.reason}
        >
          {due ? `${waitingText(due.waitingMs)} waiting` : timeAgo(item.createdAt)}
        </span>
      </span>
      <span className="mt-0.5 flex items-center gap-2 text-xs text-slate-500">
        <span className="min-w-0 flex-1 truncate">
          {[item.fields.business || item.fields.email, item.fields.interest]
            .filter(Boolean)
            .join(" · ") || channelInfo(channelOf(item)).long}
        </span>
        {item.tags?.includes("emergency") && isOpen(item) ? (
          <Pill tone="red">Emergency</Pill>
        ) : (
          <Pill tone={stageTone[stage]}>{leadStageLabel(stage)}</Pill>
        )}
      </span>
      <span className="mt-1 line-clamp-1 text-xs text-slate-400">
        {item.fields.message || (item.form === "manual" ? channelInfo(channelOf(item)).long : "—")}
      </span>
    </button>
  );
}

function LeadSubtitle({ item }: { item: Submission }) {
  return (
    <>
      {item.fields.business || "No company provided"} · {reference(item) || "No reference"} ·{" "}
      {new Date(item.createdAt).toLocaleDateString(undefined, {
        month: "short",
        day: "numeric",
        year: "numeric",
      })}
    </>
  );
}

/** The open lead in the list layout. */
function LeadPanel({
  item,
  focusValue,
  onClose,
  onDelete,
  onEdit,
  onStep,
  canStep,
}: {
  item: Submission;
  focusValue: boolean;
  onClose: () => void;
  onDelete: () => void;
  onEdit: () => void;
  onStep: (step: 1 | -1) => void;
  canStep: { prev: boolean; next: boolean };
}) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target && /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName)) return;
      if (event.key === "Escape") onClose();
      if (event.key === "j" || event.key === "ArrowDown") onStep(1);
      if (event.key === "k" || event.key === "ArrowUp") onStep(-1);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose, onStep]);

  return (
    <Panel fill flush bodyClassName="flex flex-col lg:overflow-hidden">
      <header className="flex shrink-0 items-center gap-2 border-b border-slate-100 px-4 py-3">
        <button
          type="button"
          onClick={onClose}
          className="-ml-1 grid size-8 place-items-center rounded-lg text-slate-500 hover:bg-slate-100 lg:hidden"
          aria-label="Back to the list"
        >
          <ArrowLeft className="size-4" />
        </button>
        <div className="min-w-0 flex-1">
          <h2 className="truncate text-[1rem] font-semibold text-slate-900">{leadName(item)}</h2>
          <p className="truncate text-xs text-slate-500">
            <LeadSubtitle item={item} />
          </p>
        </div>
        <div className="hidden items-center lg:flex">
          <button
            type="button"
            disabled={!canStep.prev}
            onClick={() => onStep(-1)}
            className="grid size-8 place-items-center rounded-lg text-slate-500 hover:bg-slate-100 disabled:opacity-30"
            aria-label="Previous lead (K)"
            title="Previous (K)"
          >
            <ChevronUp className="size-4" />
          </button>
          <button
            type="button"
            disabled={!canStep.next}
            onClick={() => onStep(1)}
            className="grid size-8 place-items-center rounded-lg text-slate-500 hover:bg-slate-100 disabled:opacity-30"
            aria-label="Next lead (J)"
            title="Next (J)"
          >
            <ChevronDown className="size-4" />
          </button>
        </div>
      </header>

      <div className="px-4 py-4 lg:min-h-0 lg:flex-1 lg:overflow-y-auto">
        <LeadBody item={item} focusValue={focusValue} />
      </div>

      <footer className="shrink-0 border-t border-slate-200 px-4 py-2.5">
        <LeadFooter item={item} onDelete={onDelete} onEdit={onEdit} />
      </footer>
    </Panel>
  );
}

function DetailGrid({ rows }: { rows: [string, ReactNode][] }) {
  return (
    <dl className="grid grid-cols-2 gap-x-4 gap-y-3 rounded-lg border border-slate-200 p-3.5">
      {rows.map(([label, value]) => (
        <div key={label} className="min-w-0">
          <dt className="text-xs text-slate-500">{label}</dt>
          <dd className="mt-0.5 break-words text-sm text-slate-800">{value || "—"}</dd>
        </div>
      ))}
    </dl>
  );
}

/** Everything about one lead: where it stands, its value, the message and notes. */
function LeadBody({ item, focusValue }: { item: Submission; focusValue: boolean }) {
  const update = useUpdateSubmission();
  const [notes, setNotes] = useState(item.notes);
  useEffect(() => {
    setNotes(item.notes);
  }, [item.id, item.notes]);
  const saveNotes = () => {
    if (notes !== item.notes) update.mutate({ id: item.id, notes });
  };
  const manual = item.form === "manual";

  const details: [string, ReactNode][] = [
    ["Email", item.fields.email],
    ["Phone", item.fields.phone],
    ["Business", item.fields.business],
    ["Project location", item.fields.location || "—"],
    ["Interested in", item.fields.interest],
    ["Came in by", channelInfo(channelOf(item)).long],
    ...(manual ? [] : ([["Timeline", item.fields.timeline || "—"]] as [string, string][])),
    ["Reference", reference(item) || "—"],
    ["Received", new Date(item.createdAt).toLocaleString()],
  ];
  const c = item.context ?? {};
  // Visit details exist only for messages sent from the website's form.
  const visit = (
    manual
      ? []
      : [
          ["Sent from page", item.page ?? "/contact"],
          ["Found you via", c.source ?? ""],
          ["Campaign", c.campaign ?? ""],
          ["First page of visit", c.landing ?? ""],
          ["Pages viewed", c.pages ? String(c.pages) : ""],
          ["Time to complete", duration(c.seconds)],
          ["Device", deviceLine(item)],
          ["Visitor location", placeOf(item)],
        ]
  ).filter(([, value]) => value) as [string, string][];

  return (
    <div className="space-y-5">
      {item.spam && item.spamReason ? (
        <p className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-sm text-amber-900">
          <ShieldAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          Caught by the spam filter: {item.spamReason.toLowerCase()}.
        </p>
      ) : null}
      <div className="flex flex-wrap items-center gap-2">
        {item.fields.email ? (
          <a
            href={`mailto:${item.fields.email}?subject=${encodeURIComponent(`Re: your request to Right Angle Solutions${reference(item) ? ` (${reference(item)})` : ""}`)}`}
            className="inline-flex h-9 items-center gap-2 rounded-lg bg-brand px-3 text-sm font-medium text-white hover:bg-primary-hover"
          >
            <Mail className="size-4" /> Reply by email
          </a>
        ) : null}
        {item.fields.phone ? (
          <a
            href={`tel:${item.fields.phone.replace(/[^\d+]/g, "")}`}
            className="inline-flex h-9 items-center gap-2 rounded-lg border border-slate-200 px-3 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            <Phone className="size-4" /> Call {item.fields.phone}
          </a>
        ) : null}
        {manual ? <ChannelTag item={item} /> : null}
        {item.tags?.length ? <Tags item={item} /> : null}
      </div>

      <div className="space-y-3">
        <StagePicker item={item} />
        <div className="max-w-sm">
          <ValueField key={item.id} item={item} autoFocus={focusValue} />
        </div>
      </div>

      {item.fields.message || !manual ? (
        <div className="rounded-lg border border-slate-200 bg-slate-50/60 p-4">
          {manual ? <p className="mb-1 text-xs font-medium text-slate-500">About the job</p> : null}
          <p className="whitespace-pre-wrap text-sm leading-relaxed text-slate-800">
            {item.fields.message || "No message."}
          </p>
        </div>
      ) : null}

      <div className="grid gap-4 xl:grid-cols-2">
        <DetailGrid rows={details} />
        {visit.length ? (
          <div>
            <DetailGrid rows={visit} />
            <p className="mt-1.5 text-xs text-slate-400">
              Visit details are collected without cookies. Location is city-level; no IP address is
              stored.
            </p>
          </div>
        ) : null}
      </div>

      <StageTimeline item={item} />

      <Field
        label="Internal notes"
        hint={notes !== item.notes ? "Saves when you click away." : "Only visible in this portal."}
      >
        <textarea
          rows={3}
          className={inputClass}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          onBlur={saveNotes}
          placeholder="e.g. Called back 12/21. Site walk scheduled for Tuesday."
        />
      </Field>
    </div>
  );
}

function LeadFooter({
  item,
  onDelete,
  onEdit,
}: {
  item: Submission;
  onDelete: () => void;
  onEdit: () => void;
}) {
  const update = useUpdateSubmission();
  return (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <div className="flex gap-1">
        {item.form === "manual" ? (
          <Button variant="ghost" size="sm" onClick={onEdit}>
            <PencilLine className="size-4" /> Edit details
          </Button>
        ) : (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => update.mutate({ id: item.id, spam: !item.spam })}
          >
            <ShieldAlert className="size-4" /> {item.spam ? "Not spam" : "Mark as spam"}
          </Button>
        )}
        <Button
          variant="ghost"
          size="sm"
          onClick={() => window.confirm("Delete this lead permanently?") && onDelete()}
        >
          <Trash2 className="size-4" /> Delete
        </Button>
      </div>
      {item.value !== undefined ? (
        <span className="text-[0.8rem] text-slate-500">
          {leadStage(item) === "won" ? "Won" : "Value"}:{" "}
          <strong className="font-semibold tabular-nums text-slate-800">
            {moneyFull(item.value)}
          </strong>
        </span>
      ) : null}
    </div>
  );
}
