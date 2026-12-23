/**
 * Why Choose Us › Credentials & Compliance (id="credentials"): a searchable
 * directory of every license, registration, certification, training and
 * NAICS code RAS publishes. Everything is live from /admin › Credentials
 * (the wcu_* placements); nothing here is typed in by hand.
 *
 * Built for the person checking: a short summary column (counts, the
 * identifiers people copy first, next steps) beside one compact register they
 * can narrow by type or search, with every number copyable and a link to the
 * issuer where one exists.
 */
import { ArrowUpRight, ChevronDown, Search, ShieldCheck, X } from "lucide-react";
import { useDeferredValue, useMemo, useState } from "react";

import {
  CATEGORY_LABELS,
  credentialStats,
  featured,
  inPlacement,
  label,
  shownNumber,
  type PublicCredential,
} from "@/lib/credentials/model";
import { cn } from "@/lib/utils";
import { ButtonLink, Reveal } from "../Shared";
import { useCredentials } from "./context";
import { CopyValue, CredentialIcon, ExpiryNote } from "./parts";

type Filter = { id: string; label: string; items: PublicCredential[] };

/** Rows shown before "Show all". */
const PREVIEW = 7;

const haystack = (item: PublicCredential) =>
  [
    item.name,
    item.shortLabel,
    item.issuer,
    item.state,
    shownNumber(item),
    item.description,
    ...item.classifications,
    CATEGORY_LABELS[item.category].one,
  ]
    .join(" ")
    .toLowerCase();

export function CredentialsSection() {
  const { items, status } = useCredentials();
  const top = featured(items, 6);
  const stats = credentialStats(items);

  const filters = useMemo<Filter[]>(() => {
    const groups: Filter[] = [
      { id: "government", label: "Government", items: inPlacement(items, "wcu_government") },
      { id: "licenses", label: "Licenses", items: inPlacement(items, "wcu_licenses") },
      { id: "safety", label: "Safety & training", items: inPlacement(items, "wcu_safety") },
      { id: "identifiers", label: "Certifications", items: inPlacement(items, "wcu_identifiers") },
      { id: "naics", label: "NAICS codes", items: inPlacement(items, "wcu_naics") },
    ].filter((group) => group.items.length);
    // "All" lists each record once, in group order.
    const seen = new Set<string>();
    const all = groups
      .flatMap((group) => group.items)
      .filter((item) => (seen.has(item.id) ? false : (seen.add(item.id), true)));
    return all.length ? [{ id: "all", label: "All", items: all }, ...groups] : [];
  }, [items]);

  const [filterId, setFilterId] = useState("all");
  const [query, setQuery] = useState("");
  const [expanded, setExpanded] = useState(false);
  const search = useDeferredValue(query.trim().toLowerCase());

  const active = filters.find((filter) => filter.id === filterId) ?? filters[0];
  const results = useMemo(() => {
    const list = active?.items ?? [];
    if (!search) return list;
    const words = search.split(/\s+/);
    return list.filter((item) => {
      const text = haystack(item);
      return words.every((word) => text.includes(word));
    });
  }, [active, search]);
  const shown = expanded || search ? results : results.slice(0, PREVIEW);
  const empty = !items.length;

  const stat = [
    [stats.states, stats.states === 1 ? "State licensed" : "States licensed"],
    [stats.naics, stats.naics === 1 ? "NAICS code" : "NAICS codes"],
    [stats.training, stats.training === 1 ? "Safety training" : "Safety trainings"],
  ].filter(([value]) => Number(value) > 0);
  // Quick reference: the identifiers a contracting officer copies first.
  const quick = top.filter((item) => shownNumber(item)).slice(0, 4);

  const actions = (
    <div className="grid grid-cols-2 gap-2.5 sm:flex sm:flex-wrap">
      <ButtonLink
        to="/capabilities"
        className="min-h-11 px-3 text-[0.76rem] sm:px-5 sm:text-[0.8rem]"
      >
        Capability statement
      </ButtonLink>
      <ButtonLink
        to="/contact"
        variant="ghost"
        className="min-h-11 px-3 text-[0.76rem] sm:px-5 sm:text-[0.8rem]"
      >
        Start a project
      </ButtonLink>
    </div>
  );

  return (
    <section
      id="credentials"
      aria-labelledby="credentials-title"
      className="scroll-mt-28 border-b border-border bg-tint"
    >
      <div className="site-container grid gap-7 py-10 sm:py-12 lg:grid-cols-[minmax(0,0.62fr)_minmax(0,1fr)] lg:gap-12 lg:py-14 xl:gap-16">
        {/* Left: what this is, the numbers, quick reference, next step */}
        <Reveal className="lg:sticky lg:top-28 lg:self-start">
          <p className="eyebrow tracking-[0.24em]">Credentials &amp; compliance</p>
          <h2
            id="credentials-title"
            className="display-title mt-2 text-[1.85rem] text-brand-ink sm:text-[2.2rem]"
          >
            Licensed, registered and ready to work.
          </h2>
          <p className="mt-3 max-w-md text-[0.98rem] leading-relaxed text-muted-foreground">
            Every license, registration, certification and training we publish. Search it, copy any
            number and confirm it with the issuing agency.
          </p>

          {!empty && stat.length ? (
            <dl className="mt-5 flex max-w-md divide-x divide-border border-y border-border py-3">
              {stat.map(([value, text]) => (
                <div key={String(text)} className="flex-1 px-3 first:pl-0 last:pr-0">
                  <dd className="font-display text-[1.6rem] font-bold leading-none text-brand-ink tabular-nums">
                    {value}
                  </dd>
                  <dt className="mt-1 text-[0.76rem] leading-tight text-muted-foreground">
                    {text}
                  </dt>
                </div>
              ))}
            </dl>
          ) : null}

          {quick.length ? (
            <div className="mt-5 hidden max-w-md lg:block">
              <p className="text-[0.72rem] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
                Quick reference
              </p>
              <dl className="mt-2 divide-y divide-border rounded-lg border border-border bg-white">
                {quick.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-3 px-3.5 py-2.5"
                  >
                    <dt className="text-[0.86rem] font-semibold text-brand-ink">{label(item)}</dt>
                    <dd className="text-[0.86rem] text-brand-ink">
                      <CopyValue
                        value={shownNumber(item) ?? ""}
                        label={label(item)}
                        className="font-semibold tabular-nums"
                      />
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          ) : null}

          <div className="mt-6 hidden lg:block">{actions}</div>
        </Reveal>

        {/* Right: the register */}
        <div className="min-w-0">
          {empty ? (
            <Unavailable status={status} />
          ) : (
            <Reveal delay={60}>
              <div className="overflow-hidden rounded-xl border border-border bg-white shadow-card">
                <div className="flex flex-col gap-2.5 border-b border-border p-2.5 sm:p-3">
                  <label className="relative block">
                    <span className="sr-only">Search credentials</span>
                    <Search
                      className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                      aria-hidden="true"
                    />
                    <input
                      type="search"
                      value={query}
                      onChange={(event) => setQuery(event.target.value)}
                      placeholder="Search name, number, state or code"
                      className="min-h-11 w-full rounded-lg border border-border bg-tint/60 pl-9 pr-10 text-[16px] text-brand-ink outline-none transition placeholder:text-muted-foreground focus:border-brand focus:bg-white focus:ring-4 focus:ring-brand/10 sm:min-h-10 sm:text-[0.9rem]"
                    />
                    {query ? (
                      <button
                        type="button"
                        onClick={() => setQuery("")}
                        className="absolute right-1 top-1/2 grid size-9 -translate-y-1/2 place-items-center rounded-md text-muted-foreground hover:bg-tint hover:text-brand-ink"
                        aria-label="Clear search"
                      >
                        <X className="size-4" aria-hidden="true" />
                      </button>
                    ) : null}
                  </label>
                  <div
                    role="group"
                    aria-label="Show credentials by type"
                    className="-mx-2.5 flex gap-1 overflow-x-auto px-2.5 [scrollbar-width:none] sm:-mx-3 sm:px-3"
                  >
                    {filters.map((filter) => {
                      const on = filter.id === active?.id;
                      return (
                        <button
                          key={filter.id}
                          type="button"
                          aria-pressed={on}
                          onClick={() => {
                            setFilterId(filter.id);
                            setExpanded(false);
                          }}
                          className={cn(
                            "inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-md px-2.5 text-[0.82rem] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand",
                            on ? "bg-brand-ink text-white" : "text-brand-ink hover:bg-tint",
                          )}
                        >
                          {filter.label}
                          <span
                            className={cn(
                              "text-[0.72rem] tabular-nums",
                              on ? "text-white/70" : "text-muted-foreground",
                            )}
                          >
                            {filter.items.length}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <p className="sr-only" aria-live="polite">
                  {results.length} {results.length === 1 ? "credential" : "credentials"} shown
                </p>
                {shown.length ? (
                  <ul className="divide-y divide-border">
                    {shown.map((item) => (
                      <CredentialRow key={item.id} item={item} showType={active?.id === "all"} />
                    ))}
                  </ul>
                ) : (
                  <div className="px-5 py-8 text-center">
                    <p className="font-semibold text-brand-ink">No credentials match “{query}”.</p>
                    <button
                      type="button"
                      onClick={() => {
                        setQuery("");
                        setFilterId("all");
                      }}
                      className="mt-2 text-sm font-semibold text-brand underline-offset-4 hover:underline"
                    >
                      Clear the search and show all
                    </button>
                  </div>
                )}
                {!search && results.length > PREVIEW ? (
                  <button
                    type="button"
                    onClick={() => setExpanded((value) => !value)}
                    aria-expanded={expanded}
                    className="flex min-h-11 w-full items-center justify-center gap-2 border-t border-border bg-tint/40 font-display text-[0.78rem] font-semibold uppercase tracking-[0.14em] text-brand transition-colors hover:bg-tint"
                  >
                    {expanded
                      ? "Show fewer"
                      : `Show all ${results.length} ${active?.id === "all" ? "credentials" : active?.label.toLowerCase()}`}
                    <ChevronDown
                      className={cn("size-4 transition-transform", expanded && "rotate-180")}
                      aria-hidden="true"
                    />
                  </button>
                ) : null}
              </div>
            </Reveal>
          )}
          {!empty ? (
            <p className="mt-3 text-[0.76rem] leading-relaxed text-muted-foreground">
              Numbers are listed for reference and can be confirmed with the issuing agency or
              organization. A listing does not imply endorsement by that agency.
            </p>
          ) : null}
          <div className="mt-5 lg:hidden">{actions}</div>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ Row -- */

/** One compact register line: icon, name and source, then the number to copy. */
function CredentialRow({ item, showType }: { item: PublicCredential; showType: boolean }) {
  const number = shownNumber(item);
  const naics = item.category === "naics";
  const meta = [
    showType ? CATEGORY_LABELS[item.category].one : "",
    naics ? "" : item.issuer !== label(item) ? item.issuer : "",
    item.state,
    item.classifications.length ? item.classifications.join(", ") : "",
  ].filter(Boolean);

  return (
    <li className="flex items-center gap-3 px-3 py-2.5 sm:px-4">
      {naics ? (
        <span className="grid h-8 w-14 shrink-0 place-items-center rounded-md bg-tint font-display text-[0.92rem] font-bold tabular-nums text-brand-ink">
          {item.number}
        </span>
      ) : (
        <span className="grid size-8 shrink-0 place-items-center rounded-md bg-mist-soft text-brand">
          <CredentialIcon name={item.icon} className="size-4" />
        </span>
      )}
      <div className="min-w-0 flex-1">
        <p className="text-[0.92rem] font-semibold leading-snug text-brand-ink">{item.name}</p>
        {meta.length || item.showExpiration ? (
          <p className="mt-0.5 text-[0.8rem] leading-snug text-muted-foreground">
            {meta.join(" · ")}
            {item.showExpiration && item.expirationDate ? (
              <>
                {meta.length ? " · " : ""}
                <ExpiryNote item={item} />
              </>
            ) : null}
          </p>
        ) : null}
        {number && !naics ? (
          <p className="mt-1 text-[0.84rem] text-brand-ink sm:hidden">
            <span className="text-muted-foreground">No. </span>
            <CopyValue value={number} label={item.name} className="font-semibold" />
          </p>
        ) : null}
      </div>
      {number && !naics ? (
        <span className="hidden shrink-0 text-[0.86rem] text-brand-ink sm:block">
          <CopyValue value={number} label={item.name} className="font-semibold tabular-nums" />
        </span>
      ) : null}
      {item.verifyUrl ? (
        <a
          href={item.verifyUrl}
          target="_blank"
          rel="noreferrer"
          className="grid size-9 shrink-0 place-items-center rounded-md text-brand transition-colors hover:bg-tint"
          title={`Verify ${item.name} with the issuer`}
        >
          <ArrowUpRight className="size-4" aria-hidden="true" />
          <span className="sr-only">Verify {item.name} with the issuer</span>
        </a>
      ) : null}
    </li>
  );
}

/* ---------------------------------------------------------- Unavailable -- */

function Unavailable({ status }: { status: string }) {
  return (
    <div className="mt-8 flex items-start gap-3 rounded-xl border border-border bg-white px-5 py-6 sm:px-7">
      <ShieldCheck className="mt-0.5 size-5 shrink-0 text-brand" aria-hidden="true" />
      <p className="text-[1rem] leading-relaxed text-brand-ink">
        {status === "unavailable"
          ? "Our credential list is refreshing. Please check back shortly, or call our office and we’ll confirm any license or registration you need."
          : "Our credential list will appear here shortly."}
      </p>
    </div>
  );
}
