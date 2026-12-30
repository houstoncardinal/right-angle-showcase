/**
 * /admin › Credentials, built to be simple and to fit the screen.
 *
 * Desktop: the page never scrolls. Groups (with counts) sit on the left; the
 * chosen group fills the right in compact rows, so a whole group is in view at
 * once. The number, the expiration date and "Show on website" change right in
 * the row and save on their own; everything else is one click away in Edit.
 * Phones: the same groups as a chip row, with roomy cards that scroll.
 *
 * Every change updates the live website immediately (no redeploy) and is
 * confirmed by reading it back the way a visitor would.
 */
import {
  AlertTriangle,
  BadgeCheck,
  CheckCircle2,
  Download,
  Loader2,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Trash2,
  Undo2,
  X,
  ChevronDown,
} from "lucide-react";
import { useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from "react";

import {
  daysUntil,
  formatDate,
  isValidDate,
  todayPacific,
  type AdminCredential,
  type Category,
} from "@/lib/credentials/model";
import { cn } from "@/lib/utils";
import { CredentialIcon } from "@/components/site/credentials/parts";
import { CredentialEditor, LiveLine } from "./CredentialEditor";
import { CredentialsOverview } from "./CredentialsOverview";
import {
  GROUPS,
  NUMBER_LABEL,
  TYPE_LABELS,
  blankInput,
  credentialAlerts,
  downloadCsv,
  errorText,
  isFinalError,
  summarizeLive,
  toInput,
  useAdminCredentials,
  useCredentialActions,
  useEditorName,
  websiteState,
  type LiveStatus,
} from "./credentials-data";
import { Button, Empty, Loading, PageHeader, Screen, Segmented } from "./kit";

/** What the right-hand panel shows: a group, everything, what needs attention, or removed. */
type View = { kind: "group"; index: number } | { kind: "all" | "attention" | "removed" };
type Show = "all" | "showing" | "hidden";
type Sort = "order" | "expiry" | "name";
type Status = {
  text: string;
  live?: LiveStatus;
  undo?: () => void;
  /** The change didn't save even after retrying: offer to try again. */
  retry?: () => void;
};
type Change = Partial<ReturnType<typeof toInput>>;

/** Types shown as compact tiles (no number or dates to edit in the row). */
const TILE_CATEGORIES: Category[] = ["naics"];

export function CredentialsScreen({ startNew = false }: { startNew?: boolean }) {
  const { data, isLoading, error } = useAdminCredentials();
  const navigate = useNavigate();
  const [actor, setActor] = useEditorName();
  const actions = useCredentialActions(actor);
  const today = todayPacific();

  // Opens on every credential, ready to edit; the filters narrow it down.
  const [view, setView] = useState<View>({ kind: "all" });
  const [show, setShow] = useState<Show>("all");
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<Sort>("order");
  const [editing, setEditing] = useState<{
    item?: AdminCredential;
    start: ReturnType<typeof blankInput>;
  } | null>(null);
  const [status, setStatus] = useState<Status | null>(null);
  const statusTimer = useRef<number | undefined>(undefined);

  const items = useMemo(() => data?.items ?? [], [data]);
  const active = useMemo(
    () =>
      items
        .filter((item) => !item.deletedAt)
        .sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name)),
    [items],
  );
  const removed = useMemo(() => items.filter((item) => item.deletedAt), [items]);
  const alerts = useMemo(() => credentialAlerts(items, today), [items, today]);
  const attentionIds = useMemo(
    () =>
      new Set([...alerts.expired, ...alerts.expiring, ...alerts.unchecked].map((item) => item.id)),
    [alerts],
  );

  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const searching = words.length > 0;
  const matches = (item: AdminCredential) => {
    if (!searching) return true;
    const text = [
      item.name,
      item.shortLabel,
      item.number,
      item.issuer,
      item.state,
      item.classifications.join(" "),
      TYPE_LABELS[item.category],
    ]
      .join(" ")
      .toLowerCase();
    return words.every((word) => text.includes(word));
  };
  const passesShow = (item: AdminCredential) => {
    if (show === "all") return true;
    const showing = websiteState(item, today).showing;
    return show === "showing" ? showing : !showing;
  };

  // A search always looks through everything.
  const current: View = searching ? { kind: "all" } : view;
  const group = current.kind === "group" ? GROUPS[current.index] : undefined;
  const inView = (item: AdminCredential) =>
    current.kind === "attention"
      ? attentionIds.has(item.id)
      : group
        ? group.categories.includes(item.category)
        : true;
  const shown = active
    .filter((item) => inView(item) && matches(item) && passesShow(item))
    .sort((a, b) =>
      sort === "name"
        ? a.name.localeCompare(b.name)
        : sort === "expiry"
          ? (a.expirationDate ?? "9999").localeCompare(b.expirationDate ?? "9999") ||
            a.name.localeCompare(b.name)
          : 0,
    );
  // Phones: "All credentials" opens as a list of groups; tap one to open it.
  const phone = usePhone();
  const [opened, setOpened] = useState<Set<string>>(() => new Set());
  const collapsible = phone && !group && !searching && current.kind !== "attention";
  const toggleSection = (title: string) =>
    setOpened((prev) => {
      const next = new Set(prev);
      if (next.has(title)) next.delete(title);
      else next.add(title);
      return next;
    });
  const sections = (group ? [group] : GROUPS)
    .map((entry) => ({
      ...entry,
      rows: shown.filter((item) => entry.categories.includes(item.category)),
    }))
    .filter((entry) => entry.rows.length);

  /** Show a status message; finished ones fade on their own. */
  const say = (next: Status) => {
    window.clearTimeout(statusTimer.current);
    setStatus(next);
    // Problems stay on screen until dismissed or fixed; good news fades.
    if (!next.retry && next.live?.state !== "error" && next.live?.state !== "checking")
      statusTimer.current = window.setTimeout(() => setStatus(null), next.undo ? 9000 : 5000);
  };

  /** Run a change and report whether the website shows it. */
  const run = async (
    label: string,
    ids: string[],
    task: () => Promise<{ live: Parameters<typeof summarizeLive>[0] }>,
    undo?: () => void,
  ) => {
    say({ text: label, live: { state: "checking", ids } });
    // A network or database blip is retried twice on its own (after 1 s, then 3 s).
    for (let attempt = 0; ; attempt++) {
      try {
        const result = await task();
        say({ text: label, live: summarizeLive(result.live), ...(undo ? { undo } : {}) });
        return;
      } catch (cause) {
        const message = errorText(cause);
        if (attempt < 2 && !isFinalError(message)) {
          await new Promise((done) => window.setTimeout(done, attempt ? 3000 : 1000));
          continue;
        }
        say({
          text: `Couldn’t save: ${message}`,
          ...(isFinalError(message) ? {} : { retry: () => void run(label, ids, task, undo) }),
        });
        return;
      }
    }
  };

  const update = (item: AdminCredential, change: Change) =>
    run(`Saved ${item.name}`, [item.id], () =>
      actions.save.mutateAsync({
        id: item.id,
        expectedUpdatedAt: item.updatedAt,
        input: { ...toInput(item), ...change },
      }),
    );

  const setShowing = (item: AdminCredential, value: boolean) =>
    run(value ? `${item.name} is on the website` : `${item.name} is hidden`, [item.id], () =>
      actions.patch.mutateAsync({ ids: [item.id], patch: { isPublished: value } }),
    );

  const restore = (item: AdminCredential) =>
    run(`Restored ${item.name}`, [item.id], () =>
      actions.patch.mutateAsync({ ids: [item.id], patch: { trashed: false } }),
    );

  const removeItem = (item: AdminCredential) =>
    run(
      `Removed ${item.name}`,
      [item.id],
      () => actions.patch.mutateAsync({ ids: [item.id], patch: { trashed: true } }),
      () => void restore(item),
    );

  const deleteForever = (item: AdminCredential) => {
    if (!window.confirm(`Delete “${item.name}” permanently? This can’t be undone.`)) return;
    actions.removeForever.mutate([item.id], {
      onSuccess: () => say({ text: `Deleted ${item.name} permanently` }),
      onError: (cause) => say({ text: `Couldn’t delete: ${errorText(cause)}` }),
    });
  };

  const addNew = (category: Category = group?.categories[0] ?? "certification") =>
    setEditing({
      start: blankInput(category, Math.max(0, ...items.map((item) => item.sortOrder)) + 10),
    });
  const open = (item: AdminCredential) => setEditing({ item, start: toInput(item) });

  // ?new=1 (Create menu, command palette) opens a blank form once data is in.
  const openedNew = useRef(false);
  useEffect(() => {
    if (!startNew || !data || openedNew.current) return;
    openedNew.current = true;
    addNew("certification");
    void navigate({ to: "/admin/credentials", search: {}, replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [startNew, data]);

  if (isLoading) return <Loading label="Loading credentials…" />;
  if (error)
    return (
      <Screen>
        <PageHeader title="Licenses & Credentials" />
        <p className="rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-800 ring-1 ring-inset ring-rose-200">
          {errorText(error)}
        </p>
      </Screen>
    );

  const views: { key: string; view: View; label: string; count: number; tone?: string }[] = [
    {
      key: "attention",
      view: { kind: "attention" },
      label: "Needs attention",
      count: attentionIds.size,
      tone: attentionIds.size ? "amber" : "green",
    },
    { key: "all", view: { kind: "all" }, label: "All credentials", count: active.length },
    ...GROUPS.map((entry, index) => ({
      key: entry.title,
      view: { kind: "group", index } as View,
      label: entry.title,
      count: active.filter((item) => entry.categories.includes(item.category)).length,
    })),
    ...(removed.length
      ? [
          {
            key: "removed",
            view: { kind: "removed" } as View,
            label: "Recently removed",
            count: removed.length,
          },
        ]
      : []),
  ];
  const isCurrent = (candidate: View) =>
    !searching &&
    candidate.kind === view.kind &&
    (candidate.kind !== "group" || (view.kind === "group" && candidate.index === view.index));
  const title = searching
    ? `Results for “${query.trim()}”`
    : current.kind === "attention"
      ? "Needs attention"
      : current.kind === "removed"
        ? "Recently removed"
        : (group?.title ?? "All credentials");

  return (
    <Screen className="pb-24 lg:pb-0">
      <PageHeader
        title="Licenses & Credentials"
        description="Licenses, registrations, training, NAICS codes and bonding. Changes show on the website as soon as you save."
        actions={
          <>
            <Button variant="secondary" onClick={() => downloadCsv(active)}>
              <Download className="size-4" /> Export
            </Button>
            <Button onClick={() => addNew()}>
              <Plus className="size-4" /> Add credential
            </Button>
          </>
        }
      />

      {data?.mode === "setup" ? (
        <Notice>
          One-time setup needed: run <code>docs/supabase/credentials.sql</code> in the Supabase SQL
          editor. This page fills in on its own afterwards.
        </Notice>
      ) : null}
      {data?.mode === "preview" ? (
        <Notice>
          Local preview: changes here are held in memory and reset when the dev server restarts.
        </Notice>
      ) : null}
      {active.length ? (
        <CredentialsOverview
          items={active}
          alerts={alerts}
          today={today}
          onAttention={() => {
            setQuery("");
            setView({ kind: "attention" });
          }}
          onOpen={open}
        />
      ) : null}

      <div className="flex flex-col gap-3 lg:min-h-0 lg:flex-1 xl:grid xl:grid-cols-[17rem_minmax(0,1fr)] xl:gap-4">
        {/* Groups: a sidebar on desktop, a chip row on phones */}
        <nav aria-label="Credential groups" className="flex min-w-0 flex-col gap-2 xl:min-h-0">
          <label className="relative block">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              className="h-11 w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3 text-[0.92rem] outline-none focus:border-brand focus:ring-4 focus:ring-brand/10 xl:h-10"
              placeholder="Search name, number or state"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              aria-label="Search credentials"
            />
          </label>
          <ul className="-mx-4 flex gap-1.5 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0 xl:mx-0 xl:min-h-0 xl:flex-1 xl:flex-col xl:gap-0.5 xl:overflow-y-auto xl:rounded-xl xl:border xl:border-slate-200 xl:bg-white xl:p-1.5">
            {views.map((entry) => {
              const selected = isCurrent(entry.view);
              return (
                <li
                  key={entry.key}
                  className={cn(
                    entry.key === "all" && "xl:mb-1.5 xl:border-b xl:border-slate-100 xl:pb-1.5",
                    entry.key === "removed" && "xl:mt-auto",
                  )}
                >
                  <button
                    type="button"
                    aria-current={selected ? "true" : undefined}
                    onClick={() => {
                      setQuery("");
                      setView(entry.view);
                    }}
                    className={cn(
                      "flex h-10 shrink-0 items-center gap-2 whitespace-nowrap rounded-lg px-3 text-left text-[0.85rem] transition-colors xl:h-9 xl:w-full xl:justify-between",
                      selected
                        ? "bg-brand text-white xl:bg-slate-100 xl:font-medium xl:text-slate-900"
                        : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 xl:border-0 xl:bg-transparent",
                    )}
                  >
                    <span className="flex items-center gap-2 xl:min-w-0 xl:truncate">
                      {entry.key === "attention" ? (
                        entry.count ? (
                          <AlertTriangle
                            className={cn("size-3.5 shrink-0", selected ? "" : "text-amber-600")}
                          />
                        ) : (
                          <CheckCircle2
                            className={cn("size-3.5 shrink-0", selected ? "" : "text-emerald-600")}
                          />
                        )
                      ) : null}
                      {entry.key === "removed" ? <Trash2 className="size-3.5 shrink-0" /> : null}
                      <span className="xl:truncate">{entry.label}</span>
                    </span>
                    <span
                      className={cn(
                        "rounded-full px-1.5 text-[0.72rem] tabular-nums",
                        selected
                          ? "bg-white/20 xl:bg-white xl:text-slate-700"
                          : entry.tone === "amber"
                            ? "bg-amber-100 text-amber-900"
                            : "bg-slate-100 text-slate-600",
                      )}
                    >
                      {entry.count}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
          <p className="hidden text-[0.74rem] leading-snug text-slate-500 xl:block">
            Saved as{" "}
            <button
              type="button"
              className="font-medium text-brand underline-offset-2 hover:underline"
              onClick={() => {
                const next = window.prompt("Your name, saved with each change you make:", actor);
                if (next?.trim()) setActor(next.trim().slice(0, 60));
              }}
            >
              {actor}
            </button>
          </p>
        </nav>

        {/* The chosen group */}
        <section
          aria-label={title}
          className="flex min-w-0 flex-col lg:min-h-0 lg:flex-1 lg:overflow-hidden lg:rounded-xl lg:border lg:border-slate-200 lg:bg-white"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2 lg:border-b lg:border-slate-200 lg:px-4 lg:py-2.5">
            <h2 className="text-[0.95rem] font-semibold text-slate-900">
              {title}{" "}
              <span className="font-normal text-slate-500">
                ({current.kind === "removed" ? removed.length : shown.length})
              </span>
            </h2>
            {current.kind !== "removed" ? (
              <div className="flex flex-wrap items-center gap-2">
                <label className="flex items-center gap-1.5 text-[0.76rem] text-slate-500">
                  <span className="sr-only sm:not-sr-only">Sort</span>
                  <select
                    value={sort}
                    onChange={(event) => setSort(event.target.value as Sort)}
                    className="h-8 rounded-lg border border-slate-200 bg-white px-2 text-[0.8rem] text-slate-700 outline-none focus:border-brand"
                  >
                    <option value="order">List order</option>
                    <option value="expiry">Expires soonest</option>
                    <option value="name">Name A–Z</option>
                  </select>
                </label>
                <Segmented
                  label="Show"
                  value={show}
                  onChange={setShow}
                  options={[
                    { value: "all", label: "All" },
                    { value: "showing", label: "On website" },
                    { value: "hidden", label: "Hidden" },
                  ]}
                />
                {group ? (
                  <Button size="sm" variant="secondary" onClick={() => addNew()}>
                    <Plus className="size-3.5" /> Add
                  </Button>
                ) : null}
              </div>
            ) : null}
          </div>

          {current.kind === "attention" && !attentionIds.size ? (
            <p className="m-3 flex items-center gap-2 rounded-xl bg-emerald-50 px-4 py-3 text-[0.88rem] font-medium text-emerald-800 ring-1 ring-inset ring-emerald-200 lg:m-4">
              <CheckCircle2 className="size-4" /> Everything is current and checked.
            </p>
          ) : null}
          {current.kind === "attention" && alerts.unchecked.length ? (
            <p className="mb-2 text-[0.8rem] text-slate-600 lg:m-0 lg:border-b lg:border-slate-100 lg:bg-amber-50/50 lg:px-4 lg:py-2">
              “Not checked yet” means nobody has confirmed it against the official record. Open it,
              confirm the details, then choose <b>I checked it today</b>.
            </p>
          ) : null}

          <div className="relative lg:min-h-0 lg:flex-1 lg:overflow-y-auto">
            {current.kind === "removed" ? (
              <ul className="divide-y divide-slate-100 overflow-hidden rounded-xl border border-slate-200 bg-white lg:rounded-none lg:border-0">
                {removed.map((item) => (
                  <li
                    key={item.id}
                    className="flex flex-wrap items-center justify-between gap-3 px-4 py-3"
                  >
                    <span className="min-w-0 text-[0.9rem] text-slate-700">
                      {item.name}
                      {item.number ? (
                        <span className="ml-2 font-mono text-slate-500">{item.number}</span>
                      ) : null}
                    </span>
                    <span className="flex gap-2">
                      <Button size="sm" variant="secondary" onClick={() => void restore(item)}>
                        <Undo2 className="size-3.5" /> Restore
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        className="text-rose-700 hover:bg-rose-50"
                        onClick={() => deleteForever(item)}
                      >
                        Delete permanently
                      </Button>
                    </span>
                  </li>
                ))}
              </ul>
            ) : sections.length ? (
              sections.map((section) => (
                <div key={section.title} className="mb-4 lg:mb-0">
                  {!group && collapsible ? (
                    <SectionToggle
                      title={section.title}
                      count={section.rows.length}
                      attention={section.rows.filter((item) => attentionIds.has(item.id)).length}
                      open={opened.has(section.title)}
                      onToggle={() => toggleSection(section.title)}
                    />
                  ) : !group ? (
                    <h3 className="sticky top-0 z-[1] bg-[#f6f7f9] py-1.5 text-[0.78rem] font-semibold text-slate-600 lg:border-b lg:border-slate-100 lg:bg-slate-50/95 lg:px-4 lg:backdrop-blur">
                      {section.title}{" "}
                      <span className="font-normal text-slate-500">({section.rows.length})</span>
                    </h3>
                  ) : null}
                  {collapsible && !opened.has(section.title) ? null : section.categories.some(
                      (category) => TILE_CATEGORIES.includes(category),
                    ) ? (
                    <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:p-3 xl:grid-cols-3">
                      {section.rows.map((item) => (
                        <Tile
                          key={item.id}
                          item={item}
                          today={today}
                          onShowing={(value) => void setShowing(item, value)}
                          onEdit={() => open(item)}
                          onDelete={() => void removeItem(item)}
                        />
                      ))}
                    </ul>
                  ) : (
                    <>
                      <div className="hidden grid-cols-[minmax(0,1fr)_9rem_9.5rem_2.75rem_4.75rem] gap-3 2xl:grid-cols-[minmax(0,1fr)_10rem_10.5rem_8.5rem_4.75rem] border-b border-slate-100 px-4 py-1.5 text-[0.7rem] font-medium text-slate-500 lg:grid">
                        <span>Credential</span>
                        <span>Number</span>
                        <span>Expires</span>
                        <span>Website</span>
                        <span className="sr-only">Edit or delete</span>
                      </div>
                      <ul className="divide-y divide-slate-100 overflow-hidden rounded-xl border border-slate-200 bg-white lg:rounded-none lg:border-0">
                        {section.rows.map((item) => (
                          <Row
                            key={item.id}
                            item={item}
                            today={today}
                            onChange={(change) => void update(item, change)}
                            onShowing={(value) => void setShowing(item, value)}
                            onEdit={() => open(item)}
                            onDelete={() => void removeItem(item)}
                          />
                        ))}
                      </ul>
                    </>
                  )}
                </div>
              ))
            ) : current.kind === "attention" ? null : (
              <div className="p-4">
                <Empty title={searching ? "Nothing matches your search" : "Nothing here"}>
                  {searching
                    ? "Try a different word or number."
                    : "Choose another group or filter, or add a credential."}
                </Empty>
              </div>
            )}
          </div>
        </section>
      </div>

      <p className="text-[0.78rem] text-slate-500 xl:hidden">
        Saved as{" "}
        <button
          type="button"
          className="font-medium text-brand underline-offset-2 hover:underline"
          onClick={() => {
            const next = window.prompt("Your name, saved with each change you make:", actor);
            if (next?.trim()) setActor(next.trim().slice(0, 60));
          }}
        >
          {actor}
        </button>
      </p>

      {editing ? (
        <CredentialEditor
          key={editing.item?.id ?? "new"}
          item={editing.item}
          start={editing.start}
          all={items}
          actions={actions}
          onClose={() => setEditing(null)}
          onSaved={(live, name) => say({ text: `Saved ${name}`, live })}
          onRemove={(item) => void removeItem(item)}
        />
      ) : null}

      {status ? (
        <StatusToast
          status={status}
          onRetry={
            status.live?.state === "error" && status.live.ids.length
              ? () => {
                  const ids = status.live?.ids ?? [];
                  void run(status.text, ids, async () => ({
                    live: await actions.check.mutateAsync(ids),
                  }));
                }
              : undefined
          }
          onClose={() => setStatus(null)}
        />
      ) : null}
    </Screen>
  );
}

/* -------------------------------------------------------------- Pieces -- */

function Notice({ children }: { children: ReactNode }) {
  return (
    <p className="flex shrink-0 items-start gap-2 rounded-xl bg-amber-50 px-4 py-2.5 text-[0.86rem] text-amber-900 ring-1 ring-inset ring-amber-200">
      <AlertTriangle className="mt-0.5 size-4 shrink-0" /> <span>{children}</span>
    </p>
  );
}

/** "Expired", "Expires in 12 days", "Current" or "No expiration". */
function expiryText(item: AdminCredential, today: string) {
  if (!item.expirationDate) return "No expiration";
  const days = daysUntil(item.expirationDate, today);
  if (days < 0) return "Expired";
  if (days === 0) return "Expires today";
  if (days <= 90) return `Expires in ${days} day${days === 1 ? "" : "s"}`;
  return "Current";
}

function expiryTone(item: AdminCredential, today: string) {
  if (!item.expirationDate) return "none" as const;
  const days = daysUntil(item.expirationDate, today);
  return days < 0 ? ("expired" as const) : days <= 90 ? ("soon" as const) : ("ok" as const);
}

function Switch({
  item,
  today,
  onShowing,
  compact = false,
}: {
  item: AdminCredential;
  today: string;
  onShowing: (value: boolean) => void;
  compact?: boolean;
}) {
  const state = websiteState(item, today);
  return (
    <label
      className={cn(
        "flex cursor-pointer items-center gap-2",
        compact ? "min-h-9" : "min-h-11 lg:min-h-9",
      )}
    >
      <input
        type="checkbox"
        role="switch"
        className="peer sr-only"
        checked={item.isPublished}
        onChange={(event) => onShowing(event.target.checked)}
        aria-label={`Show ${item.name} on the website`}
      />
      <span
        aria-hidden="true"
        className={cn(
          "relative inline-flex h-6 w-11 shrink-0 rounded-full transition-colors peer-focus-visible:ring-4 peer-focus-visible:ring-brand/20 lg:h-5 lg:w-9",
          item.isPublished ? "bg-emerald-500" : "bg-slate-300",
        )}
      >
        <span
          className={cn(
            "absolute top-0.5 size-5 rounded-full bg-white shadow transition-transform lg:size-4",
            item.isPublished ? "translate-x-5 lg:translate-x-[1.125rem]" : "translate-x-0.5",
          )}
        />
      </span>
      {compact ? null : (
        <span
          className={cn(
            "hidden text-[0.76rem] leading-tight 2xl:inline",
            state.showing ? "font-medium text-emerald-700" : "text-slate-500",
          )}
        >
          {state.showing ? "On website" : state.reason}
        </span>
      )}
    </label>
  );
}

function Meta({ item, today }: { item: AdminCredential; today: string }) {
  const tone = expiryTone(item, today);
  return (
    <span className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[0.75rem] text-slate-500">
      {item.state ? <span>{item.state}</span> : null}
      {tone === "expired" || tone === "soon" ? (
        <span
          className={cn("font-medium", tone === "expired" ? "text-rose-700" : "text-amber-700")}
        >
          {expiryText(item, today)}
        </span>
      ) : null}
      {item.isFeatured ? <span className="text-amber-700">Highlighted</span> : null}
      {item.private.verificationStatus === "verified" ? (
        <span className="flex items-center gap-1 text-emerald-700">
          <BadgeCheck className="size-3.5" /> Checked
        </span>
      ) : (
        <span className="text-amber-700">Not checked yet</span>
      )}
    </span>
  );
}

function Row({
  item,
  today,
  onChange,
  onShowing,
  onEdit,
  onDelete,
}: {
  item: AdminCredential;
  today: string;
  onChange: (change: Change) => void;
  onShowing: (value: boolean) => void;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const state = websiteState(item, today);
  const hasNumber = item.category !== "business_classification";
  const hasDates = !["naics", "business_classification"].includes(item.category);
  return (
    <li className="group/row grid gap-3 px-3.5 py-3 sm:px-4 lg:grid-cols-[minmax(0,1fr)_9rem_9.5rem_2.75rem_4.75rem] lg:items-center 2xl:grid-cols-[minmax(0,1fr)_10rem_10.5rem_8.5rem_4.75rem] lg:gap-3 lg:py-2">
      <div className="flex items-start justify-between gap-3 lg:contents">
        <button
          type="button"
          onClick={onEdit}
          aria-label={`Edit ${item.name}`}
          className="group flex min-w-0 items-start gap-3 text-left lg:items-center"
        >
          <span
            className={cn(
              "grid size-10 shrink-0 place-items-center rounded-lg lg:size-8",
              state.showing ? "bg-mist-soft text-brand" : "bg-slate-100 text-slate-400",
            )}
          >
            <CredentialIcon name={item.icon} className="size-[18px] lg:size-4" />
          </span>
          <span className="min-w-0">
            <span className="block text-[0.95rem] font-medium leading-snug text-slate-900 group-hover:text-brand lg:truncate lg:text-[0.88rem]">
              {item.name}
              <Pencil
                className="mb-0.5 ml-1.5 inline size-3.5 text-slate-400 lg:hidden"
                aria-hidden="true"
              />
            </span>
            <Meta item={item} today={today} />
            {hasNumber || (hasDates && item.expirationDate) ? (
              <span className="mt-1 flex flex-wrap items-center gap-x-2 text-[0.78rem] text-slate-700 lg:hidden">
                {hasNumber && item.number ? (
                  <span className="font-mono tracking-tight">{item.number}</span>
                ) : hasNumber ? (
                  <span className="text-slate-400">No number yet</span>
                ) : null}
                {hasDates && item.expirationDate ? (
                  <span className="text-slate-500">
                    {hasNumber ? "· " : ""}Expires {formatDate(item.expirationDate, "short")}
                  </span>
                ) : null}
              </span>
            ) : null}
            {!state.showing ? (
              <span className="mt-0.5 block text-[0.75rem] font-medium text-slate-600 2xl:hidden">
                {state.reason}
              </span>
            ) : null}
          </span>
        </button>
        {/* Phones: the website switch only; number, dates and delete live in the editor. */}
        <span className="flex shrink-0 items-center pt-1 lg:hidden">
          <Switch item={item} today={today} onShowing={onShowing} compact />
        </span>
      </div>

      <div className={cn("hidden lg:contents")}>
        {hasNumber ? (
          <InlineField
            key={`n-${item.updatedAt}`}
            label={NUMBER_LABEL[item.category]}
            value={item.number}
            onSave={(number) => onChange({ number })}
          />
        ) : (
          <span className="hidden text-[0.78rem] text-slate-300 lg:block">—</span>
        )}
        {hasDates ? (
          <ExpirationField
            key={`e-${item.updatedAt}`}
            item={item}
            today={today}
            onSave={(expirationDate) => onChange({ expirationDate })}
          />
        ) : (
          <span className="hidden text-[0.78rem] text-slate-300 lg:block">—</span>
        )}
      </div>

      <div className="hidden lg:contents">
        <Switch item={item} today={today} onShowing={onShowing} />
        <span className="flex items-center justify-end gap-1">
          <Button
            variant="secondary"
            onClick={onEdit}
            aria-label={`Edit ${item.name}`}
            className="h-11 px-4 lg:size-9 lg:p-0"
          >
            <Pencil className="size-4" /> <span className="lg:sr-only">Edit</span>
          </Button>
          <DeleteButton name={item.name} onDelete={onDelete} />
        </span>
      </div>
    </li>
  );
}

/** A NAICS code: code, name, and the website switch. */
function Tile({
  item,
  today,
  onShowing,
  onEdit,
  onDelete,
}: {
  item: AdminCredential;
  today: string;
  onShowing: (value: boolean) => void;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const state = websiteState(item, today);
  return (
    <li
      className={cn(
        "flex items-center gap-3 rounded-xl border bg-white px-3 py-2.5",
        state.showing ? "border-slate-200" : "border-dashed border-slate-300 bg-slate-50/60",
      )}
    >
      <button type="button" onClick={onEdit} className="group min-w-0 flex-1 text-left">
        <span className="block font-mono text-[0.9rem] font-semibold text-slate-900 group-hover:text-brand">
          {item.number}
        </span>
        <span className="block truncate text-[0.78rem] text-slate-600" title={item.name}>
          {item.name}
        </span>
        {!state.showing ? (
          <span className="block truncate text-[0.72rem] text-slate-500">{state.reason}</span>
        ) : null}
      </button>
      <Switch item={item} today={today} onShowing={onShowing} compact />
      <DeleteButton name={item.name} onDelete={onDelete} />
    </li>
  );
}

/** Moves a credential to Trash in one click; the toast offers Undo. */
function DeleteButton({ name, onDelete }: { name: string; onDelete: () => void }) {
  return (
    <button
      type="button"
      onClick={onDelete}
      aria-label={`Delete ${name}`}
      title="Delete (moves to Trash, with Undo)"
      className="grid size-11 shrink-0 place-items-center rounded-lg text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600 focus-visible:text-rose-600 lg:size-9"
    >
      <Trash2 className="size-4" />
    </button>
  );
}

/** A labelled text box that saves when you leave it or press Enter. */
function InlineField({
  label,
  value,
  onSave,
}: {
  label: string;
  value: string;
  onSave: (value: string) => void;
}) {
  const [draft, setDraft] = useState(value);
  const commit = () => {
    const next = draft.trim();
    if (next !== value) onSave(next);
  };
  return (
    <label className="block min-w-0">
      <span className="mb-1 block text-[0.72rem] font-medium text-slate-500 lg:sr-only">
        {label}
      </span>
      <input
        className="h-11 w-full rounded-lg border border-transparent bg-slate-50 px-3 font-mono text-[0.9rem] text-slate-900 outline-none transition placeholder:font-sans placeholder:text-slate-400 hover:border-slate-200 focus:border-brand focus:bg-white focus:ring-4 focus:ring-brand/10 lg:h-8 lg:px-2.5 lg:text-[0.84rem]"
        value={draft}
        placeholder="Add number"
        aria-label={label}
        maxLength={80}
        onChange={(event) => setDraft(event.target.value)}
        onBlur={commit}
        onKeyDown={(event) => {
          if (event.key === "Enter") event.currentTarget.blur();
          if (event.key === "Escape") {
            setDraft(value);
            event.currentTarget.blur();
          }
        }}
      />
    </label>
  );
}

/** The expiration date, colored by status; saves when you leave the box. */
function ExpirationField({
  item,
  today,
  onSave,
}: {
  item: AdminCredential;
  today: string;
  onSave: (value: string | null) => void;
}) {
  const saved = item.expirationDate ?? "";
  const [draft, setDraft] = useState(saved);
  const tone = expiryTone(item, today);
  const commit = () => {
    if (draft === saved) return;
    if (!draft) return onSave(null);
    const year = Number(draft.slice(0, 4));
    if (isValidDate(draft) && year >= 1990 && year <= 2100) onSave(draft);
    else setDraft(saved);
  };
  return (
    <label className="block min-w-0">
      <span className="mb-1 block text-[0.72rem] font-medium text-slate-500 lg:sr-only">
        Expires
      </span>
      <input
        type="date"
        className={cn(
          "h-11 w-full rounded-lg border px-3 text-[0.9rem] outline-none transition focus:border-brand focus:bg-white focus:ring-4 focus:ring-brand/10 lg:h-8 lg:px-2 lg:text-[0.82rem]",
          tone === "none"
            ? "border-transparent bg-slate-50 text-slate-500 hover:border-slate-200"
            : tone === "expired"
              ? "border-rose-300 bg-rose-50 text-rose-800"
              : tone === "soon"
                ? "border-amber-300 bg-amber-50 text-amber-900"
                : "border-transparent bg-slate-50 text-slate-900 hover:border-slate-200",
        )}
        value={draft}
        aria-label={`Expiration date for ${item.name}`}
        onChange={(event) => setDraft(event.target.value)}
        onBlur={commit}
        onKeyDown={(event) => event.key === "Enter" && event.currentTarget.blur()}
      />
      <span
        className={cn(
          "mt-0.5 block text-[0.72rem] lg:hidden",
          tone === "expired"
            ? "font-medium text-rose-700"
            : tone === "soon"
              ? "font-medium text-amber-800"
              : "text-slate-500",
        )}
      >
        {expiryText(item, today)}
      </span>
    </label>
  );
}

function StatusToast({
  status,
  onRetry,
  onClose,
}: {
  status: Status;
  onRetry?: (() => void) | undefined;
  onClose: () => void;
}) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed inset-x-3 bottom-20 z-[60] mx-auto flex max-w-xl flex-wrap items-center gap-x-3 gap-y-1.5 rounded-xl bg-white px-4 py-3 text-[0.88rem] shadow-2xl ring-1 ring-slate-200 lg:bottom-6"
    >
      <span className="min-w-0 flex-1 font-medium text-slate-900">{status.text}</span>
      {status.live ? (
        status.live.state === "checking" ? (
          <span className="flex items-center gap-2 text-slate-600">
            <Loader2 className="size-4 animate-spin" /> Updating website…
          </span>
        ) : (
          <LiveLine status={status.live} onRetry={onRetry} />
        )
      ) : null}
      {status.retry ? (
        <Button size="sm" variant="secondary" onClick={status.retry}>
          <RotateCcw className="size-3.5" /> Try again
        </Button>
      ) : null}
      {status.undo ? (
        <button
          type="button"
          onClick={status.undo}
          className="lux-press flex min-h-9 items-center gap-1 rounded-lg px-3 text-[0.82rem] font-medium"
        >
          <RotateCcw className="size-3.5" /> Undo
        </button>
      ) : null}
      <button
        type="button"
        onClick={onClose}
        aria-label="Dismiss"
        className="grid size-9 place-items-center rounded-lg text-slate-400 hover:bg-slate-100"
      >
        <X className="size-4" />
      </button>
    </div>
  );
}

/** Below the desktop layout (1024px). False while the server renders. */
const PHONE_QUERY = "(max-width: 1023px)";
function usePhone() {
  return useSyncExternalStore(
    (notify) => {
      const query = window.matchMedia(PHONE_QUERY);
      query.addEventListener("change", notify);
      return () => query.removeEventListener("change", notify);
    },
    () => window.matchMedia(PHONE_QUERY).matches,
    () => false,
  );
}

/** A group header on phones: name, count, what needs attention, and open/close. */
function SectionToggle({
  title,
  count,
  attention,
  open,
  onToggle,
}: {
  title: string;
  count: number;
  attention: number;
  open: boolean;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      aria-expanded={open}
      onClick={onToggle}
      className={cn(
        "lux-card flex min-h-14 w-full items-center gap-3 px-4 py-3 text-left transition-shadow active:scale-[0.995]",
        open ? "mb-2 rounded-xl" : "rounded-xl",
      )}
    >
      <span className="min-w-0 flex-1">
        <span className="block text-[0.95rem] font-semibold text-slate-900">{title}</span>
        <span className="mt-0.5 flex items-center gap-2 text-[0.76rem] text-slate-500">
          {count} credential{count === 1 ? "" : "s"}
          {attention ? (
            <span className="inline-flex items-center gap-1 font-medium text-amber-700">
              <AlertTriangle className="size-3.5" /> {attention} need attention
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 text-emerald-700">
              <CheckCircle2 className="size-3.5" /> All good
            </span>
          )}
        </span>
      </span>
      <ChevronDown
        className={cn("size-5 shrink-0 text-slate-400 transition-transform", open && "rotate-180")}
        aria-hidden="true"
      />
    </button>
  );
}
