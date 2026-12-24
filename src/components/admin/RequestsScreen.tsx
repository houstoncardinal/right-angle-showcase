import {
  ArrowLeft,
  ChevronDown,
  ChevronUp,
  Clock3,
  Download,
  Inbox,
  Mail,
  Phone,
  Search,
  ShieldAlert,
  Siren,
  Trash2,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";

import {
  SUBMISSION_STATUSES,
  SUBMISSION_TAGS,
  csvEscape,
  submissionRef,
  type Submission,
  type SubmissionStatus,
  type SubmissionTag,
} from "@/data/admin";
import { cn } from "@/lib/utils";
import { InboxInsights } from "./InboxInsights";
import {
  Button,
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

const statusTone: Record<SubmissionStatus, PillTone> = {
  new: "blue",
  in_progress: "amber",
  closed: "slate",
};
const statusLabel = (status: SubmissionStatus) =>
  SUBMISSION_STATUSES.find((s) => s.id === status)?.label ?? status;
const fullName = (item: Submission) => `${item.fields.firstName} ${item.fields.lastName}`.trim();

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

type View = "all" | SubmissionStatus | "emergency" | "spam";

export function RequestsScreen() {
  const { data, isLoading } = useAdminData();
  const update = useUpdateSubmission();
  const remove = useDeleteSubmission();
  const [view, setView] = useState<View>("all");
  const [query, setQuery] = useState("");
  const [openId, setOpenId] = useState<string | null>(null);

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (data?.submissions ?? []).filter((item) => {
      if (view === "spam" ? !item.spam : item.spam) return false;
      if (view === "emergency" && !item.tags?.includes("emergency")) return false;
      if (view !== "all" && view !== "spam" && view !== "emergency" && item.status !== view)
        return false;
      if (!q) return true;
      const haystack = [
        ...Object.values(item.fields),
        reference(item),
        ...(item.tags ?? []).map((tag) => SUBMISSION_TAGS[tag]),
        item.page ?? "",
        item.context?.source ?? "",
        placeOf(item),
        item.notes,
      ];
      return haystack.join(" ").toLowerCase().includes(q);
    });
  }, [data?.submissions, view, query]);

  if (isLoading || !data) return <Loading />;
  const selected = data.submissions.find((item) => item.id === openId);
  const count = (status: SubmissionStatus) =>
    data.submissions.filter((s) => !s.spam && s.status === status).length;
  const emergencies = data.submissions.filter(
    (s) => !s.spam && s.status !== "closed" && s.tags?.includes("emergency"),
  ).length;

  const exportCsv = () => {
    const header = [
      "Reference",
      "Received",
      "Status",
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
      statusLabel(item.status),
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
      download: `ras-form-submissions-${new Date().toISOString().slice(0, 10)}.csv`,
    }).click();
    URL.revokeObjectURL(url);
  };

  const visible = selected && rows.some((row) => row.id === selected.id) ? selected : null;
  const open = (item: Submission) => {
    setOpenId(item.id);
    if (!item.read) update.mutate({ id: item.id, read: true });
  };
  const index = visible ? rows.findIndex((row) => row.id === visible.id) : -1;

  return (
    <Screen>
      <PageHeader
        title="Form submissions"
        description="Every message from the website’s Contact form, with smart tags and how the visitor found you."
        actions={
          <Button variant="secondary" onClick={exportCsv} disabled={!rows.length}>
            <Download className="size-4" /> Export CSV
          </Button>
        }
      />

      <KpiRow>
        <Kpi
          label="New"
          value={count("new")}
          icon={<Inbox />}
          hint={`${data.submissions.filter((s) => !s.spam && !s.read).length} unread`}
        />
        <Kpi
          label="Open emergencies"
          value={emergencies}
          icon={<Siren />}
          tone={emergencies ? "alert" : "default"}
          hint={emergencies ? "Call them back first" : "None waiting"}
        />
        <Kpi
          label="In progress"
          value={count("in_progress")}
          icon={<Clock3 />}
          hint="Being handled"
        />
        <Kpi
          label="This month"
          value={
            data.submissions.filter(
              (s) => !s.spam && Date.now() - new Date(s.createdAt).getTime() < 30 * 86_400_000,
            ).length
          }
          icon={<Mail />}
          hint={`${count("closed")} closed all time`}
        />
      </KpiRow>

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
                placeholder="Search name, company, reference, message…"
                aria-label="Search form submissions"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </label>
            <div className="overflow-x-auto [scrollbar-width:none]">
              <Segmented
                label="Filter by status"
                value={view}
                onChange={setView}
                options={[
                  {
                    value: "all",
                    label: `All (${data.submissions.filter((s) => !s.spam).length})`,
                  },
                  { value: "new", label: `New` },
                  { value: "in_progress", label: `In progress` },
                  { value: "closed", label: `Closed` },
                  ...(emergencies ? [{ value: "emergency" as const, label: `Emergency` }] : []),
                  { value: "spam", label: "Spam" },
                ]}
              />
            </div>
          </div>
          {rows.length ? (
            <ul className="divide-y divide-slate-100 lg:min-h-0 lg:flex-1 lg:overflow-y-auto">
              {rows.map((item) => (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => open(item)}
                    aria-current={visible?.id === item.id ? "true" : undefined}
                    className={cn(
                      "block w-full px-3.5 py-3 text-left transition-colors",
                      visible?.id === item.id
                        ? "bg-brand/[0.06] shadow-[inset_3px_0_0_var(--brand)]"
                        : "hover:bg-slate-50",
                    )}
                  >
                    <span className="flex items-center gap-2">
                      {!item.read ? (
                        <span
                          className="size-2 shrink-0 rounded-full bg-brand"
                          aria-label="Unread"
                        />
                      ) : null}
                      <span
                        className={cn(
                          "min-w-0 flex-1 truncate text-sm text-slate-900",
                          !item.read && "font-semibold",
                        )}
                      >
                        {fullName(item)}
                      </span>
                      <span className="shrink-0 text-xs text-slate-400">
                        {timeAgo(item.createdAt)}
                      </span>
                    </span>
                    <span className="mt-0.5 flex items-center gap-2 text-xs text-slate-500">
                      <span className="min-w-0 flex-1 truncate">
                        {item.fields.business || item.fields.email}
                        {item.fields.interest ? ` · ${item.fields.interest}` : ""}
                      </span>
                      {item.tags?.includes("emergency") ? (
                        <Pill tone="red">Emergency</Pill>
                      ) : (
                        <Pill tone={statusTone[item.status]}>{statusLabel(item.status)}</Pill>
                      )}
                    </span>
                    <span className="mt-1 line-clamp-1 text-xs text-slate-400">
                      {item.fields.message || "—"}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <div className="p-4">
              <Empty
                title={view === "spam" ? "No spam caught" : "No form submissions here"}
                icon={<Inbox className="size-5" />}
              >
                {view === "spam"
                  ? "Spam bots are filtered automatically."
                  : view === "emergency"
                    ? "No open emergency requests."
                    : query
                      ? "Try another search."
                      : "Messages from the website’s Contact form appear here the moment they’re sent."}
              </Empty>
            </div>
          )}
        </Panel>

        {visible ? (
          <RequestPanel
            key={visible.id}
            item={visible}
            onClose={() => setOpenId(null)}
            onStep={(step) => {
              const next = rows[index + step];
              if (next) open(next);
            }}
            canStep={{ prev: index > 0, next: index >= 0 && index < rows.length - 1 }}
            onDelete={() => {
              const next = rows[index + 1] ?? rows[index - 1];
              remove.mutate(visible.id);
              setOpenId(next?.id ?? null);
            }}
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
    </Screen>
  );
}

function RequestPanel({
  item,
  onClose,
  onDelete,
  onStep,
  canStep,
}: {
  item: Submission;
  onClose: () => void;
  onDelete: () => void;
  onStep: (step: 1 | -1) => void;
  canStep: { prev: boolean; next: boolean };
}) {
  const update = useUpdateSubmission();
  const [notes, setNotes] = useState(item.notes);
  useEffect(() => {
    setNotes(item.notes);
  }, [item.id, item.notes]);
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

  const details: [string, string][] = [
    ["Email", item.fields.email],
    ["Phone", item.fields.phone],
    ["Business", item.fields.business],
    ["Project location", item.fields.location || "—"],
    ["Interested in", item.fields.interest],
    ["Timeline", item.fields.timeline || "—"],
    ["Reference", reference(item) || "—"],
    ["Received", new Date(item.createdAt).toLocaleString()],
  ];
  const c = item.context ?? {};
  const visit: [string, string][] = (
    [
      ["Sent from page", item.page ?? "/contact"],
      ["Found you via", c.source ?? ""],
      ["Campaign", c.campaign ?? ""],
      ["First page of visit", c.landing ?? ""],
      ["Pages viewed", c.pages ? String(c.pages) : ""],
      ["Time to complete", duration(c.seconds)],
      ["Device", deviceLine(item)],
      ["Visitor location", placeOf(item)],
    ] as [string, string][]
  ).filter(([, value]) => value);

  return (
    <Panel fill flush bodyClassName="flex flex-col lg:overflow-hidden">
      <header className="flex shrink-0 flex-wrap items-center gap-2 border-b border-slate-100 px-4 py-3">
        <button
          type="button"
          onClick={onClose}
          className="-ml-1 grid size-8 place-items-center rounded-lg text-slate-500 hover:bg-slate-100 lg:hidden"
          aria-label="Back to the list"
        >
          <ArrowLeft className="size-4" />
        </button>
        <div className="min-w-0 flex-1">
          <h2 className="truncate text-[1rem] font-semibold text-slate-900">{fullName(item)}</h2>
          <p className="truncate text-xs text-slate-500">
            {item.fields.business || "No company provided"} · {reference(item) || "No reference"} ·{" "}
            {new Date(item.createdAt).toLocaleString()}
          </p>
        </div>
        <Segmented
          label="Status"
          value={item.status}
          onChange={(status) => update.mutate({ id: item.id, status })}
          options={SUBMISSION_STATUSES.map((s) => ({ value: s.id, label: s.label }))}
        />
        <div className="hidden items-center lg:flex">
          <button
            type="button"
            disabled={!canStep.prev}
            onClick={() => onStep(-1)}
            className="grid size-8 place-items-center rounded-lg text-slate-500 hover:bg-slate-100 disabled:opacity-30"
            aria-label="Previous submission (K)"
            title="Previous (K)"
          >
            <ChevronUp className="size-4" />
          </button>
          <button
            type="button"
            disabled={!canStep.next}
            onClick={() => onStep(1)}
            className="grid size-8 place-items-center rounded-lg text-slate-500 hover:bg-slate-100 disabled:opacity-30"
            aria-label="Next submission (J)"
            title="Next (J)"
          >
            <ChevronDown className="size-4" />
          </button>
        </div>
      </header>

      <div className="space-y-4 px-4 py-4 lg:min-h-0 lg:flex-1 lg:overflow-y-auto">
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
          {item.tags?.length ? <Tags item={item} /> : null}
        </div>

        <div className="rounded-lg border border-slate-200 bg-slate-50/60 p-4">
          <p className="whitespace-pre-wrap text-sm leading-relaxed text-slate-800">
            {item.fields.message || "No message."}
          </p>
        </div>

        <div className="grid gap-4 xl:grid-cols-2">
          <dl className="grid grid-cols-2 gap-x-4 gap-y-3 rounded-lg border border-slate-200 p-3.5">
            {details.map(([label, value]) => (
              <div key={label} className="min-w-0">
                <dt className="text-xs text-slate-500">{label}</dt>
                <dd className="mt-0.5 break-words text-sm text-slate-800">{value || "—"}</dd>
              </div>
            ))}
          </dl>
          {visit.length ? (
            <div>
              <dl className="grid grid-cols-2 gap-x-4 gap-y-3 rounded-lg border border-slate-200 p-3.5">
                {visit.map(([label, value]) => (
                  <div key={label} className="min-w-0">
                    <dt className="text-xs text-slate-500">{label}</dt>
                    <dd className="mt-0.5 break-words text-sm text-slate-800">{value}</dd>
                  </div>
                ))}
              </dl>
              <p className="mt-1.5 text-xs text-slate-400">
                Visit details are collected without cookies. Location is city-level; no IP address
                is stored.
              </p>
            </div>
          ) : null}
        </div>

        <Field label="Internal notes" hint="Only visible in this portal.">
          <textarea
            rows={3}
            className={inputClass}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="e.g. Called back 12/21. Site walk scheduled for Tuesday."
          />
        </Field>
      </div>

      <footer className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-slate-200 px-4 py-2.5">
        <div className="flex gap-1">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => update.mutate({ id: item.id, spam: !item.spam })}
          >
            <ShieldAlert className="size-4" /> {item.spam ? "Not spam" : "Mark as spam"}
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => window.confirm("Delete this submission permanently?") && onDelete()}
          >
            <Trash2 className="size-4" /> Delete
          </Button>
        </div>
        <Button
          size="sm"
          disabled={notes === item.notes}
          onClick={() => update.mutate({ id: item.id, notes })}
        >
          Save notes
        </Button>
      </footer>
    </Panel>
  );
}
