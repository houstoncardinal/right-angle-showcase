/**
 * /admin › Gov contracts: federal contract intelligence built from the
 * company's own credentials. Its NAICS codes and licensed states scope every
 * search; nothing to set up for the market data.
 *
 * - Open bids: live SAM.gov solicitations, ranked by how well each fits
 *   (NAICS, location, set-aside eligibility, time to respond). Needs the free
 *   SAM_GOV_API_KEY secret; until then the tab explains how to connect it.
 * - Market: federal spend over time, buying agencies, NAICS and states
 *   (USAspending.gov).
 * - Recompete radar: large contracts ending in the next 18 months, the
 *   classic way to get in front of the next award.
 * - Competitors: who wins this work and how much.
 */
import { useQuery } from "@tanstack/react-query";
import {
  AlarmClock,
  ArrowUpRight,
  Building2,
  CalendarClock,
  Check,
  Copy,
  Crosshair,
  ExternalLink,
  KeyRound,
  Landmark,
  MapPin,
  RefreshCw,
  Search,
  Star,
  Trophy,
  TrendingUp,
} from "lucide-react";
import { useEffect, useMemo, useState, type ReactNode } from "react";

import { usStates } from "@/data/us-map";
import {
  getContractIntel,
  getOpportunities,
  type Award,
  type ContractIntel,
  type Opportunity,
} from "@/lib/contracts-api";
import { cn } from "@/lib/utils";
import { BarList, Columns, SegmentBar } from "./charts";
import { SERIES, VIZ } from "./chart-utils";
import { useAdminCredentials } from "./credentials-data";
import {
  Button,
  Empty,
  Fill,
  Kpi,
  KpiRow,
  Loading,
  PageHeader,
  Panel,
  PanelExpandButton,
  Pill,
  Screen,
  Segmented,
  Tabs,
} from "./kit";

/* ------------------------------------------------------------ Helpers -- */

const money = (value: number) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    notation: "compact",
    maximumFractionDigits: value >= 1e9 ? 2 : 1,
  }).format(value);

const moneyFull = (value: number) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(value);

const STATE_BY_NAME = new Map(usStates.map((state) => [state.name.toLowerCase(), state.code]));
const STATE_NAME = new Map(usStates.map((state) => [state.code, state.name]));
const toStateCode = (value: string) => {
  const text = value.trim();
  if (/^[A-Z]{2}$/.test(text)) return text;
  return STATE_BY_NAME.get(text.toLowerCase()) ?? null;
};

const DAY = 86_400_000;
const daysUntil = (iso: string | null) =>
  iso ? Math.ceil((new Date(`${iso.slice(0, 10)}T23:59:59`).getTime() - Date.now()) / DAY) : null;

const shortDate = (iso: string | null) =>
  iso
    ? new Date(`${iso.slice(0, 10)}T12:00:00`).toLocaleDateString(undefined, {
        month: "short",
        day: "numeric",
        year: "numeric",
      })
    : "—";

const monthLabel = (month: string) =>
  new Date(`${month}-15T12:00:00`).toLocaleDateString(undefined, { month: "short" });

/** SAM.gov set-aside codes and the business classification words that qualify. */
const SET_ASIDES: { codes: string[]; label: string; needs: RegExp | null }[] = [
  { codes: ["SBA", "SBP"], label: "Small business", needs: /small business|\bsb\b/i },
  { codes: ["8A", "8AN"], label: "8(a)", needs: /8\s*\(?a\)?/i },
  { codes: ["HZC", "HZS"], label: "HUBZone", needs: /hubzone/i },
  {
    codes: ["SDVOSBC", "SDVOSBS"],
    label: "Service-disabled veteran",
    needs: /service[- ]disabled/i,
  },
  { codes: ["VSA", "VSS"], label: "Veteran-owned", needs: /veteran/i },
  { codes: ["WOSB", "WOSBSS", "EDWOSB", "EDWOSBSS"], label: "Women-owned", needs: /wom[ae]n/i },
  { codes: ["ISBEE", "IEE"], label: "Indian economic enterprise", needs: /indian|native/i },
];

type Market = {
  naics: { code: string; name: string }[];
  states: string[];
  classifications: string;
};

type Fit = { score: number; reasons: string[]; blocked: string | null };

/** How well a notice fits the company: NAICS, place, set-aside and time to respond. */
function fitFor(opp: Opportunity, market: Market): Fit {
  const reasons: string[] = [];
  let score = 30;
  const primary = market.naics[0]?.code;
  if (opp.naics && opp.naics === primary) {
    score += 30;
    reasons.push("Your primary NAICS code");
  } else if (opp.naics && market.naics.some((item) => item.code === opp.naics)) {
    score += 22;
    reasons.push(`NAICS ${opp.naics} is on your record`);
  }
  if (opp.state && market.states.includes(opp.state)) {
    score += 20;
    reasons.push(`In ${STATE_NAME.get(opp.state) ?? opp.state}, where you're licensed`);
  } else if (!opp.state) {
    score += 8;
    reasons.push("No fixed location");
  }
  let blocked: string | null = null;
  const setAside = SET_ASIDES.find(
    (entry) => opp.setAsideCode && entry.codes.includes(opp.setAsideCode),
  );
  if (setAside) {
    if (setAside.needs && setAside.needs.test(market.classifications)) {
      score += 15;
      reasons.push(`${setAside.label} set-aside you qualify for`);
    } else {
      score -= 25;
      blocked = `${setAside.label} set-aside: not on your business classifications`;
    }
  } else if (!opp.setAsideCode) {
    score += 5;
    reasons.push("Open to all businesses");
  }
  const days = daysUntil(opp.due);
  if (days !== null) {
    if (days >= 14) score += 5;
    else if (days < 4) {
      score -= 10;
      reasons.push(`Only ${Math.max(0, days)} day${days === 1 ? "" : "s"} to respond`);
    }
  }
  if (/sources sought|presolicitation|special notice/i.test(opp.type)) {
    reasons.push("Early stage: shape the requirement before the bid");
  }
  return { score: Math.max(0, Math.min(100, score)), reasons, blocked };
}

const fitTone = (score: number) =>
  score >= 75 ? VIZ.good : score >= 55 ? VIZ.brand : score >= 40 ? VIZ.warning : VIZ.slate;
const fitLabel = (score: number) =>
  score >= 75 ? "Strong fit" : score >= 55 ? "Good fit" : score >= 40 ? "Possible" : "Long shot";

/** Bids saved on this device. */
function useSaved() {
  const KEY = "ras-admin-saved-bids";
  const [saved, setSaved] = useState<Set<string>>(() => new Set());
  useEffect(() => {
    try {
      setSaved(new Set(JSON.parse(localStorage.getItem(KEY) ?? "[]") as string[]));
    } catch {
      // Private mode: saving just won't persist.
    }
  }, []);
  const toggle = (id: string) =>
    setSaved((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      try {
        localStorage.setItem(KEY, JSON.stringify([...next]));
      } catch {
        // ignore
      }
      return next;
    });
  return { saved, toggle };
}

/* ------------------------------------------------------------- Screen -- */

type Tab = "bids" | "market" | "recompetes" | "competitors";

/** NAICS chips shown on desktop before "+N more". */
const CHIP_LIMIT = 9;

export function ContractsScreen() {
  const credentials = useAdminCredentials();
  const items = useMemo(
    () => (credentials.data?.items ?? []).filter((item) => !item.deletedAt),
    [credentials.data],
  );

  /** The company's market, straight from its credentials. */
  const market = useMemo<Market>(() => {
    const naics = items
      .filter((item) => item.category === "naics" && /^\d{6}$/.test(item.number.trim()))
      .sort((a, b) => Number(b.isFeatured) - Number(a.isFeatured))
      .map((item) => ({ code: item.number.trim(), name: item.name }));
    const states = [
      ...new Set(
        items
          .filter((item) =>
            ["contractor_license", "government_registration"].includes(item.category),
          )
          .map((item) => toStateCode(item.state))
          .filter((code): code is string => Boolean(code)),
      ),
    ].sort();
    const classifications = items
      .filter((item) => item.category === "business_classification")
      .map((item) => `${item.name} ${item.number}`)
      .join(" | ");
    return { naics, states, classifications };
  }, [items]);

  const [picked, setPicked] = useState<Set<string> | null>(null);
  const [scope, setScope] = useState<"licensed" | "nationwide">("licensed");
  const [months, setMonths] = useState<"12" | "24" | "36">("12");
  const [chosenTab, setTab] = useState<Tab | null>(null);
  const [allCodes, setAllCodes] = useState(false);
  const [fresh, setFresh] = useState(0);

  const codes = (picked ? market.naics.filter((item) => picked.has(item.code)) : market.naics).map(
    (item) => item.code,
  );
  const states = scope === "licensed" ? market.states : [];
  const ready = codes.length > 0;

  const intel = useQuery({
    queryKey: ["admin-contract-intel", codes, states, months, fresh],
    queryFn: () =>
      getContractIntel({
        data: { naics: codes, states, months: Number(months) as 12 | 24 | 36, fresh: fresh > 0 },
      }),
    enabled: ready,
    staleTime: 30 * 60_000,
    retry: 1,
  });
  const opps = useQuery({
    queryKey: ["admin-contract-opps", codes, states, fresh],
    queryFn: () => getOpportunities({ data: { naics: codes, states, days: 60, fresh: fresh > 0 } }),
    enabled: ready,
    staleTime: 30 * 60_000,
    retry: 1,
  });

  if (credentials.isLoading) return <Loading label="Reading your NAICS codes and licenses…" />;

  const toggleCode = (code: string) =>
    setPicked((prev) => {
      const next = new Set(prev ?? market.naics.map((item) => item.code));
      if (next.has(code)) {
        if (next.size > 1) next.delete(code);
      } else next.add(code);
      return next;
    });

  const data = intel.data;
  // Until SAM.gov is connected, open on the market data that already works.
  const tab: Tab = chosenTab ?? (opps.data && !opps.data.connected ? "market" : "bids");
  const openBids = opps.data?.connected ? opps.data.opportunities : [];
  const recompeteValue = (data?.recompetes ?? []).reduce((sum, award) => sum + award.amount, 0);

  return (
    <Screen className="pb-24 lg:pb-0">
      <PageHeader
        title="Gov contracts"
        description={
          <>
            Live federal contract intelligence for your NAICS codes and licensed states, from{" "}
            <a
              href="https://sam.gov"
              target="_blank"
              rel="noreferrer"
              className="font-medium text-brand hover:underline"
            >
              SAM.gov
            </a>{" "}
            and{" "}
            <a
              href="https://www.usaspending.gov"
              target="_blank"
              rel="noreferrer"
              className="font-medium text-brand hover:underline"
            >
              USAspending.gov
            </a>
            .
          </>
        }
        actions={
          <Button
            variant="secondary"
            onClick={() => setFresh((value) => value + 1)}
            disabled={intel.isFetching || opps.isFetching}
          >
            <RefreshCw
              className={cn("size-4", (intel.isFetching || opps.isFetching) && "animate-spin")}
            />
            {intel.isFetching || opps.isFetching ? "Updating…" : "Refresh"}
          </Button>
        }
      />

      {!ready ? (
        <Empty title="Add your NAICS codes first" icon={<Landmark className="size-5" />}>
          This screen searches federal contracts by the NAICS codes on your Licenses &amp;
          Credentials page. Add at least one six-digit code there and come back.
        </Empty>
      ) : (
        <>
          {/* What the searches cover: from the credentials, adjustable here. */}
          <section
            aria-label="Search scope"
            className="lux-card flex shrink-0 flex-col gap-3 px-4 py-3 lg:flex-row lg:items-center"
          >
            <div className="min-w-0 flex-1">
              <p className="mb-1.5 text-[0.7rem] font-semibold text-slate-500">
                {codes.length === market.naics.length
                  ? `All ${market.naics.length} of your NAICS codes`
                  : `${codes.length} of ${market.naics.length} NAICS codes`}
                <span className="font-normal text-slate-400"> · tap a code to leave it out</span>
              </p>
              <div className="-mx-4 flex gap-1.5 overflow-x-auto px-4 pb-0.5 [scrollbar-width:none] lg:mx-0 lg:flex-wrap lg:px-0">
                {market.naics.map((item, index) => {
                  const on = codes.includes(item.code);
                  return (
                    <button
                      key={item.code}
                      type="button"
                      aria-pressed={on}
                      title={item.name}
                      onClick={() => toggleCode(item.code)}
                      className={cn(
                        "inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full px-3 font-mono text-[0.76rem] font-semibold transition-colors",
                        !allCodes && index >= CHIP_LIMIT && "lg:hidden",
                        on
                          ? "bg-[var(--lux-accent-wash)] text-[var(--lux-accent)] ring-1 ring-inset ring-[var(--lux-accent)]/25"
                          : "bg-white text-slate-400 ring-1 ring-inset ring-slate-200 hover:text-slate-600",
                      )}
                    >
                      {on ? <Check className="size-3" /> : null}
                      {item.code}
                    </button>
                  );
                })}
                {market.naics.length > CHIP_LIMIT ? (
                  <button
                    type="button"
                    onClick={() => setAllCodes((value) => !value)}
                    aria-expanded={allCodes}
                    className="hidden h-8 shrink-0 items-center rounded-full px-3 text-[0.76rem] font-semibold text-[var(--lux-accent)] hover:bg-[var(--lux-accent-wash)] lg:inline-flex"
                  >
                    {allCodes ? "Show fewer" : `+${market.naics.length - CHIP_LIMIT} more`}
                  </button>
                ) : null}
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Segmented
                label="Area"
                value={scope}
                onChange={setScope}
                options={[
                  { value: "licensed", label: `Licensed states (${market.states.length})` },
                  { value: "nationwide", label: "Nationwide" },
                ]}
              />
              <Segmented
                label="Period"
                value={months}
                onChange={setMonths}
                options={[
                  { value: "12", label: "12 mo" },
                  { value: "24", label: "2 yr" },
                  { value: "36", label: "3 yr" },
                ]}
              />
            </div>
          </section>

          <KpiRow>
            <Kpi
              label="Federal spend"
              value={data ? money(data.totals.amount) : intel.isError ? "—" : "…"}
              hint={`${months === "12" ? "12 months" : `${Number(months) / 12} years`} · ${
                scope === "licensed" ? `${market.states.length} licensed states` : "nationwide"
              }`}
              icon={<TrendingUp className="size-4" />}
              {...(data ? { spark: data.monthly.map((row) => row.amount) } : {})}
            />
            <Kpi
              label="Contract actions"
              value={data ? (data.totals.contracts ?? 0).toLocaleString() : "…"}
              hint={
                data?.agencies[0] ? `Top: ${shortAgency(data.agencies[0].name)}` : "Across agencies"
              }
              icon={<Landmark className="size-4" />}
            />
            <Kpi
              label="Recompetes"
              value={data ? data.recompetes.length : "…"}
              hint={
                data ? `${money(recompeteValue)} ending in 18 months` : "Large contracts ending"
              }
              icon={<Crosshair className="size-4" />}
            />
            <Kpi
              label="Open bids"
              value={opps.data?.connected ? openBids.length : opps.data ? "Connect" : "…"}
              hint={
                opps.data?.connected
                  ? `${openBids.filter((opp) => fitFor(opp, market).score >= 75).length} strong fits · last 60 days`
                  : "SAM.gov solicitations"
              }
              icon={<AlarmClock className="size-4" />}
            />
          </KpiRow>

          <Fill className="flex flex-col">
            <Panel fill flush bodyClassName="flex flex-col lg:overflow-hidden">
              <div className="flex shrink-0 items-center justify-between gap-2 border-b border-[rgb(13_24_48/0.06)] bg-gradient-to-b from-[#fbfcfd] to-white pl-2 pr-3 sm:pl-3">
                <Tabs
                  variant="underline"
                  label="Contract views"
                  value={tab}
                  onChange={setTab}
                  tabs={[
                    {
                      value: "bids",
                      label: "Open bids",
                      icon: <AlarmClock />,
                      ...(opps.data?.connected ? { count: openBids.length } : {}),
                    },
                    { value: "market", label: "Market", icon: <TrendingUp /> },
                    {
                      value: "recompetes",
                      label: (
                        <>
                          <span className="sm:hidden">Recompetes</span>
                          <span className="hidden sm:inline">Recompete radar</span>
                        </>
                      ),
                      icon: <Crosshair />,
                      ...(data ? { count: data.recompetes.length } : {}),
                    },
                    { value: "competitors", label: "Competitors", icon: <Trophy /> },
                  ]}
                />
                <PanelExpandButton />
              </div>
              <div className="lg:min-h-0 lg:flex-1 lg:overflow-y-auto">
                {tab === "bids" ? (
                  <BidsTab
                    report={opps.data}
                    loading={opps.isLoading}
                    error={opps.isError}
                    market={market}
                  />
                ) : !data ? (
                  intel.isError ? (
                    <div className="p-4">
                      <Empty
                        title="USAspending.gov didn't answer"
                        icon={<Landmark className="size-5" />}
                      >
                        The federal data service may be busy. Press Refresh in a minute.
                      </Empty>
                    </div>
                  ) : (
                    <Loading label="Pulling live federal contract data…" />
                  )
                ) : tab === "market" ? (
                  <MarketTab data={data} />
                ) : tab === "recompetes" ? (
                  <RecompetesTab awards={data.recompetes} />
                ) : (
                  <CompetitorsTab data={data} />
                )}
              </div>
            </Panel>
          </Fill>
          {data ? (
            <p className="shrink-0 text-[0.7rem] text-slate-400">
              Federal data updated {new Date(data.fetchedAt).toLocaleString()}
              {data.errors.length ? ` · Some sections didn't load: ${data.errors.join(", ")}` : ""}
            </p>
          ) : null}
        </>
      )}
    </Screen>
  );
}

/** Federal records shout in capitals; read them in title case (codes like 21R/03L stay). */
const SMALL = new Set([
  "a",
  "an",
  "and",
  "at",
  "by",
  "for",
  "in",
  "of",
  "on",
  "or",
  "the",
  "to",
  "with",
]);
const calm = (text: string) =>
  /[a-z]/.test(text)
    ? text
    : text
        .split(/(\s+)/)
        .map((word, index) => {
          if (/\d/.test(word) || /^\s+$/.test(word)) return word;
          const lower = word.toLowerCase();
          if (index > 0 && SMALL.has(lower)) return lower;
          return lower.replace(/[a-z]/, (char) => char.toUpperCase());
        })
        .join("");

const shortAgency = (name: string) =>
  name
    .replace(/^Department of (the )?/, "")
    .replace(/^Department of /, "")
    .trim();

/* ----------------------------------------------------------- Open bids -- */

function BidsTab({
  report,
  loading,
  error,
  market,
}: {
  report: Awaited<ReturnType<typeof getOpportunities>> | undefined;
  loading: boolean;
  error: boolean;
  market: Market;
}) {
  const { saved, toggle } = useSaved();
  const [order, setOrder] = useState<"fit" | "due" | "new">("fit");
  const [only, setOnly] = useState<"all" | "saved">("all");
  const [query, setQuery] = useState("");

  const ranked = useMemo(() => {
    if (!report?.connected) return [];
    const words = query.toLowerCase().split(/\s+/).filter(Boolean);
    return report.opportunities
      .map((opp) => ({ opp, fit: fitFor(opp, market) }))
      .filter(({ opp }) => only === "all" || saved.has(opp.id))
      .filter(({ opp }) =>
        words.every((word) =>
          `${opp.title} ${opp.agency} ${opp.office} ${opp.solicitation ?? ""} ${opp.city ?? ""} ${opp.state ?? ""}`
            .toLowerCase()
            .includes(word),
        ),
      )
      .sort((a, b) =>
        order === "fit"
          ? b.fit.score - a.fit.score
          : order === "due"
            ? (a.opp.due ?? "9999").localeCompare(b.opp.due ?? "9999")
            : (b.opp.posted ?? "").localeCompare(a.opp.posted ?? ""),
      );
  }, [report, market, order, only, saved, query]);

  if (loading) return <Loading label="Searching SAM.gov…" />;
  if (error)
    return (
      <div className="p-4">
        <Empty title="SAM.gov didn't answer" icon={<AlarmClock className="size-5" />}>
          Press Refresh in a minute.
        </Empty>
      </div>
    );
  if (!report || !report.connected) return <ConnectSam rejected={report?.reason === "rejected"} />;

  return (
    <div>
      <div className="sticky top-0 z-[2] flex flex-wrap items-center gap-2 border-b border-slate-100 bg-white/95 px-4 py-2.5 backdrop-blur">
        <label className="relative min-w-0 flex-1 basis-48">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search title, agency, solicitation # or place"
            aria-label="Search open bids"
            className="h-9 w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3 text-[16px] outline-none focus:border-[var(--lux-accent-bright)] focus:ring-4 focus:ring-[rgb(63_92_158/0.12)] sm:text-[0.85rem]"
          />
        </label>
        <Segmented
          label="Order"
          value={order}
          onChange={setOrder}
          options={[
            { value: "fit", label: "Best fit" },
            { value: "due", label: "Due soonest" },
            { value: "new", label: "Newest" },
          ]}
        />
        <Segmented
          label="Show"
          value={only}
          onChange={setOnly}
          options={[
            { value: "all", label: "All" },
            { value: "saved", label: `Saved (${saved.size})` },
          ]}
        />
      </div>
      {ranked.length ? (
        <ul className="divide-y divide-slate-100">
          {ranked.map(({ opp, fit }) => (
            <BidRow
              key={opp.id}
              opp={opp}
              fit={fit}
              saved={saved.has(opp.id)}
              onSave={() => toggle(opp.id)}
            />
          ))}
        </ul>
      ) : (
        <div className="p-4">
          <Empty title={only === "saved" ? "No saved bids yet" : "No open notices match"}>
            {only === "saved"
              ? "Tap the star on any notice to keep it here."
              : "Try Nationwide, include more NAICS codes, or clear the search."}
          </Empty>
        </div>
      )}
    </div>
  );
}

function BidRow({
  opp,
  fit,
  saved,
  onSave,
}: {
  opp: Opportunity;
  fit: Fit;
  saved: boolean;
  onSave: () => void;
}) {
  const [copied, setCopied] = useState(false);
  const days = daysUntil(opp.due);
  const color = fit.blocked ? VIZ.slate : fitTone(fit.score);
  const brief = [
    opp.title,
    opp.solicitation ? `Solicitation: ${opp.solicitation}` : "",
    `Agency: ${opp.agency}${opp.office ? ` — ${opp.office}` : ""}`,
    `Type: ${opp.type}${opp.setAside ? ` · ${opp.setAside}` : ""}`,
    opp.due ? `Response due: ${shortDate(opp.due)}` : "",
    opp.city || opp.state ? `Place: ${[opp.city, opp.state].filter(Boolean).join(", ")}` : "",
    opp.naics ? `NAICS: ${opp.naics}` : "",
    opp.contact?.name
      ? `Contact: ${opp.contact.name}${opp.contact.email ? ` <${opp.contact.email}>` : ""}`
      : "",
    opp.url,
  ]
    .filter(Boolean)
    .join("\n");
  return (
    <li className="group flex gap-3 px-4 py-3.5 transition-colors hover:bg-slate-50/60 sm:gap-4">
      <FitDial score={fit.score} color={color} />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-1.5">
          <Pill tone={/sources sought|presol|special/i.test(opp.type) ? "blue" : "brand"}>
            {opp.type}
          </Pill>
          {opp.setAside ? <Pill tone={fit.blocked ? "slate" : "green"}>{opp.setAside}</Pill> : null}
          <span className="text-[0.72rem] font-medium" style={{ color }}>
            {fit.blocked ? "Not eligible" : fitLabel(fit.score)}
          </span>
        </div>
        <a
          href={opp.url}
          target="_blank"
          rel="noreferrer"
          className="mt-1 block text-[0.95rem] font-semibold leading-snug text-[var(--lux-ink)] hover:text-brand"
        >
          {opp.title}
        </a>
        <p className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[0.76rem] text-slate-500">
          <span className="inline-flex items-center gap-1">
            <Building2 className="size-3.5" />
            {opp.agency}
            {opp.office ? (
              <span className="hidden text-slate-400 sm:inline"> · {opp.office}</span>
            ) : null}
          </span>
          {opp.city || opp.state ? (
            <span className="inline-flex items-center gap-1">
              <MapPin className="size-3.5" />
              {[opp.city, opp.state].filter(Boolean).join(", ")}
            </span>
          ) : null}
          {opp.naics ? <span className="font-mono">NAICS {opp.naics}</span> : null}
          {opp.solicitation ? <span className="font-mono">{opp.solicitation}</span> : null}
        </p>
        {fit.blocked || fit.reasons.length ? (
          <p className="mt-1.5 text-[0.76rem] leading-snug text-slate-600">
            {fit.blocked ? <span className="text-rose-700">{fit.blocked}. </span> : null}
            {fit.reasons.slice(0, 3).join(" · ")}
          </p>
        ) : null}
        <div className="mt-2 flex flex-wrap items-center gap-1.5 sm:hidden">
          <DueBadge days={days} due={opp.due} />
        </div>
      </div>
      <div className="flex shrink-0 flex-col items-end gap-2">
        <span className="hidden sm:block">
          <DueBadge days={days} due={opp.due} />
        </span>
        <div className="flex items-center gap-1">
          <IconButton label={saved ? "Remove from saved" : "Save"} onClick={onSave} active={saved}>
            <Star className="size-4" fill={saved ? "currentColor" : "none"} />
          </IconButton>
          <IconButton
            label={copied ? "Copied" : "Copy a summary"}
            onClick={() => {
              void navigator.clipboard?.writeText(brief).then(() => {
                setCopied(true);
                window.setTimeout(() => setCopied(false), 1600);
              });
            }}
          >
            {copied ? <Check className="size-4 text-emerald-600" /> : <Copy className="size-4" />}
          </IconButton>
          <a
            href={opp.url}
            target="_blank"
            rel="noreferrer"
            aria-label="Open on SAM.gov"
            title="Open on SAM.gov"
            className="grid size-9 place-items-center rounded-lg text-slate-400 transition-colors hover:bg-[var(--lux-accent-wash)] hover:text-[var(--lux-accent)]"
          >
            <ArrowUpRight className="size-4" />
          </a>
        </div>
      </div>
    </li>
  );
}

function IconButton({
  label,
  onClick,
  active = false,
  children,
}: {
  label: string;
  onClick: () => void;
  active?: boolean;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      aria-pressed={active}
      className={cn(
        "grid size-9 place-items-center rounded-lg transition-colors hover:bg-[var(--lux-accent-wash)]",
        active ? "text-amber-500" : "text-slate-400 hover:text-[var(--lux-accent)]",
      )}
    >
      {children}
    </button>
  );
}

function DueBadge({ days, due }: { days: number | null; due: string | null }) {
  if (days === null) return <span className="text-[0.74rem] text-slate-400">No response date</span>;
  const tone =
    days <= 3
      ? "bg-rose-50 text-rose-700 ring-rose-200"
      : days <= 10
        ? "bg-amber-50 text-amber-800 ring-amber-200"
        : "bg-slate-50 text-slate-600 ring-slate-200";
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-[0.74rem] font-semibold ring-1 ring-inset",
        tone,
      )}
      title={`Response due ${shortDate(due)}`}
    >
      <CalendarClock className="size-3.5" />
      {days <= 0 ? "Due today" : `Due in ${days} day${days === 1 ? "" : "s"}`}
    </span>
  );
}

/** A small ring with the fit score. */
function FitDial({ score, color }: { score: number; color: string }) {
  const r = 17;
  const c = 2 * Math.PI * r;
  return (
    <span
      className="relative grid size-11 shrink-0 place-items-center"
      title={`Fit score ${score} of 100`}
    >
      <svg viewBox="0 0 44 44" className="absolute inset-0 -rotate-90" aria-hidden="true">
        <circle cx="22" cy="22" r={r} fill="none" stroke={VIZ.track} strokeWidth="4" />
        <circle
          cx="22"
          cy="22"
          r={r}
          fill="none"
          stroke={color}
          strokeWidth="4"
          strokeLinecap="round"
          strokeDasharray={`${Math.round((score / 100) * c * 100) / 100} ${Math.round(c * 100) / 100}`}
        />
      </svg>
      <span className="text-[0.8rem] font-semibold tabular-nums text-[var(--lux-ink)]">
        {score}
      </span>
    </span>
  );
}

function ConnectSam({ rejected }: { rejected: boolean }) {
  return (
    <div className="grid gap-5 p-5 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:p-6">
      <div>
        <span className="grid size-11 place-items-center rounded-xl bg-[var(--lux-accent-wash)] text-[var(--lux-accent)] ring-1 ring-inset ring-[var(--lux-accent)]/15">
          <KeyRound className="size-5" />
        </span>
        <h3 className="mt-3 text-[1.05rem] font-semibold text-[var(--lux-ink)]">
          {rejected ? "SAM.gov didn't accept the key" : "Connect SAM.gov to see open bids"}
        </h3>
        <p className="mt-1.5 max-w-prose text-[0.86rem] leading-relaxed text-slate-600">
          {rejected
            ? "The SAM_GOV_API_KEY secret is set, but SAM.gov rejected it. Keys expire every 90 days: create a new one and replace the secret."
            : "Open solicitations come from SAM.gov, which needs a free API key from the company's SAM.gov account. Once it's added, every notice for your NAICS codes shows here, ranked by how well it fits."}
        </p>
        <p className="mt-3 text-[0.8rem] text-slate-500">
          Market, Recompete radar and Competitors already work: they use USAspending.gov, which
          needs no key.
        </p>
      </div>
      <ol className="lux-inset space-y-3 rounded-xl p-4 text-[0.84rem] text-slate-700">
        {[
          <>
            Sign in at{" "}
            <a
              href="https://sam.gov/profile/details"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-0.5 font-semibold text-brand hover:underline"
            >
              SAM.gov → Profile <ExternalLink className="size-3" />
            </a>{" "}
            with the company's account.
          </>,
          <>
            Under <b>Public API Key</b>, choose <b>Request API Key</b> and copy it.
          </>,
          <>
            In Netlify, open <b>Site configuration → Environment variables</b> and add{" "}
            <code className="rounded bg-white px-1 font-mono text-[0.8rem]">SAM_GOV_API_KEY</code>{" "}
            with the key.
          </>,
          <>Redeploy the site, then press Refresh here. The key renews every 90 days.</>,
        ].map((step, index) => (
          <li key={index} className="flex gap-3">
            <span className="grid size-6 shrink-0 place-items-center rounded-full bg-white text-[0.72rem] font-semibold text-[var(--lux-accent)] shadow-[var(--lux-shadow-raised)]">
              {index + 1}
            </span>
            <span className="pt-0.5">{step}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}

/* -------------------------------------------------------------- Market -- */

function MarketTab({ data }: { data: ContractIntel }) {
  const totalAgencies = data.agencies.reduce((sum, row) => sum + row.amount, 0);
  const topAgencies = data.agencies.slice(0, 4);
  const others = Math.max(0, totalAgencies - topAgencies.reduce((sum, row) => sum + row.amount, 0));
  return (
    <div className="grid gap-x-6 gap-y-7 p-4 sm:p-5 xl:grid-cols-12">
      <section aria-label="Federal spend per month" className="xl:col-span-8">
        <SectionTitle
          title="Federal spend per month"
          detail={`${money(data.totals.amount)} total · obligations on new and existing contracts`}
        />
        <Columns
          label="Federal contract spend per month"
          height={190}
          data={data.monthly.map((row) => ({
            label: monthLabel(row.month),
            title: new Date(`${row.month}-15T12:00:00`).toLocaleDateString(undefined, {
              month: "long",
              year: "numeric",
            }),
            values: [row.amount],
          }))}
          series={[{ name: "Obligated", color: VIZ.brand }]}
          format={moneyFull}
          axisFormat={money}
        />
      </section>

      <section aria-label="Who's buying" className="xl:col-span-4">
        <SectionTitle title="Who's buying" detail="Share of spend by agency" />
        <SegmentBar
          label="Spend by agency"
          format={money}
          parts={[
            ...topAgencies.map((row, index) => ({
              label: shortAgency(row.name),
              value: Math.round(row.amount),
              color: SERIES[index] ?? VIZ.slate,
            })),
            ...(others ? [{ label: "Other", value: Math.round(others), color: VIZ.slate }] : []),
          ]}
        />
        <BarList
          className="mt-4"
          rows={data.agencies.slice(0, 6).map((row) => ({
            key: row.name,
            label: shortAgency(row.name),
            value: row.amount,
            display: money(row.amount),
          }))}
        />
      </section>

      <section aria-label="Spend by NAICS code" className="xl:col-span-6">
        <SectionTitle title="By NAICS code" detail="Where the money goes in your codes" />
        <BarList
          color={VIZ.teal}
          rows={data.naics.map((row) => ({
            key: row.code,
            label: (
              <>
                <span className="font-mono text-slate-500">{row.code}</span> {row.name}
              </>
            ),
            value: row.amount,
            display: money(row.amount),
          }))}
        />
      </section>

      <section aria-label="Spend by state" className="xl:col-span-6">
        <SectionTitle title="By state" detail="Place of performance" />
        <BarList
          color={VIZ.violet}
          rows={data.states.slice(0, 8).map((row) => ({
            key: row.code,
            label: STATE_NAME.get(row.code) ?? row.code,
            value: row.amount,
            display: money(row.amount),
          }))}
        />
      </section>

      <section aria-label="Largest recent awards" className="xl:col-span-12">
        <SectionTitle title="Largest awards" detail="Biggest contracts in this period" />
        <AwardList awards={data.largest} mode="largest" />
      </section>
    </div>
  );
}

function SectionTitle({ title, detail }: { title: string; detail?: string }) {
  return (
    <div className="mb-2.5">
      <h3 className="text-[0.86rem] font-semibold text-[var(--lux-ink)]">{title}</h3>
      {detail ? <p className="text-[0.74rem] text-slate-500">{detail}</p> : null}
    </div>
  );
}

function AwardList({ awards, mode }: { awards: Award[]; mode: "largest" | "ending" }) {
  if (!awards.length)
    return (
      <Empty title={mode === "ending" ? "Nothing ends in the next 18 months" : "No awards found"}>
        Try Nationwide or a longer period.
      </Empty>
    );
  return (
    <ul className="divide-y divide-slate-100 overflow-hidden rounded-xl ring-1 ring-slate-200/80">
      {awards.map((award) => {
        const days = daysUntil(award.end);
        const monthsLeft = days === null ? null : Math.max(0, days / 30.4);
        return (
          <li
            key={award.id}
            className="grid gap-x-4 gap-y-1.5 bg-white px-4 py-3 sm:grid-cols-[minmax(0,1fr)_8.5rem] lg:grid-cols-[minmax(0,1fr)_14rem_8.5rem]"
          >
            <div className="min-w-0">
              <a
                href={award.url}
                target="_blank"
                rel="noreferrer"
                className="block truncate text-[0.88rem] font-semibold text-[var(--lux-ink)] hover:text-brand"
                title={award.description}
              >
                {calm(award.description) || "Contract award"}
              </a>
              <p className="mt-0.5 flex flex-wrap gap-x-3 text-[0.74rem] text-slate-500">
                <span className="inline-flex items-center gap-1">
                  <Trophy className="size-3.5 text-slate-400" />
                  {award.recipientUrl ? (
                    <a
                      href={award.recipientUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="hover:text-brand hover:underline"
                    >
                      {award.recipient}
                    </a>
                  ) : (
                    award.recipient
                  )}
                </span>
                <span>{shortAgency(award.agency)}</span>
                {award.state ? <span>{STATE_NAME.get(award.state) ?? award.state}</span> : null}
                {award.naics ? <span className="font-mono">{award.naics}</span> : null}
              </p>
            </div>
            <div className="hidden lg:block">
              {mode === "ending" && monthsLeft !== null ? (
                <div title={`Ends ${shortDate(award.end)}`}>
                  <div className="flex justify-between text-[0.7rem] text-slate-500">
                    <span>Ends {shortDate(award.end)}</span>
                    <span className="font-semibold text-slate-700">
                      {monthsLeft < 1 ? `${days} days` : `${Math.round(monthsLeft)} mo`}
                    </span>
                  </div>
                  <div className="mt-1 h-1.5 rounded-full bg-[#edf0f5]">
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${Math.max(4, 100 - (monthsLeft / 18) * 100)}%`,
                        background:
                          monthsLeft <= 6 ? VIZ.coral : monthsLeft <= 12 ? VIZ.brass : VIZ.brand,
                      }}
                    />
                  </div>
                </div>
              ) : (
                <p className="text-[0.74rem] text-slate-500">
                  {shortDate(award.start)} – {shortDate(award.end)}
                </p>
              )}
            </div>
            <div className="flex items-center justify-between gap-2 sm:flex-col sm:items-end sm:justify-center">
              <span
                className="text-[0.95rem] font-semibold tabular-nums text-[var(--lux-ink)]"
                title={moneyFull(award.amount)}
              >
                {money(award.amount)}
              </span>
              {mode === "ending" ? (
                <span className="text-[0.72rem] text-slate-500 lg:hidden">
                  Ends {shortDate(award.end)}
                </span>
              ) : null}
            </div>
          </li>
        );
      })}
    </ul>
  );
}

/* ----------------------------------------------------- Recompete radar -- */

function RecompetesTab({ awards }: { awards: Award[] }) {
  // Six quarters ahead, value ending in each.
  const quarters = Array.from({ length: 6 }, (_, index) => {
    const start = new Date();
    start.setDate(1);
    start.setMonth(start.getMonth() + index * 3);
    const end = new Date(start);
    end.setMonth(end.getMonth() + 3);
    const inside = awards.filter((award) => {
      const at = award.end ? new Date(`${award.end}T12:00:00`).getTime() : 0;
      return at >= start.getTime() && at < end.getTime();
    });
    return {
      label: `${start.toLocaleDateString(undefined, { month: "short" })} ’${String(start.getFullYear()).slice(2)}`,
      title: `${start.toLocaleDateString(undefined, { month: "short", year: "numeric" })} – ${new Date(end.getTime() - DAY).toLocaleDateString(undefined, { month: "short", year: "numeric" })} · ${inside.length} contract${inside.length === 1 ? "" : "s"}`,
      values: [inside.reduce((sum, award) => sum + award.amount, 0)],
    };
  });
  return (
    <div className="grid gap-6 p-4 sm:p-5 xl:grid-cols-12">
      <section aria-label="Value ending by quarter" className="xl:col-span-4">
        <SectionTitle
          title="Value ending by quarter"
          detail="Contracts that end are usually re-bid. Get in front of the agency 6–12 months before."
        />
        <Columns
          label="Contract value ending per quarter"
          height={200}
          data={quarters}
          series={[{ name: "Ending", color: VIZ.coral }]}
          format={moneyFull}
          axisFormat={money}
        />
        <ul className="mt-4 space-y-2 text-[0.78rem] text-slate-600">
          {[
            "Contact the contracting office and ask about the follow-on.",
            "Watch SAM.gov for the sources-sought notice: answer it.",
            "Study the incumbent's award on USAspending: scope, price, end date.",
          ].map((tip) => (
            <li key={tip} className="flex gap-2">
              <Check className="mt-0.5 size-3.5 shrink-0 text-emerald-600" />
              {tip}
            </li>
          ))}
        </ul>
      </section>
      <section aria-label="Contracts ending soon" className="xl:col-span-8">
        <SectionTitle
          title="Ending soonest"
          detail="Largest contracts in your market, ending within 18 months"
        />
        <AwardList awards={awards} mode="ending" />
      </section>
    </div>
  );
}

/* ---------------------------------------------------------- Competitors -- */

function CompetitorsTab({ data }: { data: ContractIntel }) {
  const total = data.totals.amount || data.competitors.reduce((sum, row) => sum + row.amount, 0);
  const incumbents = new Map<string, number>();
  for (const award of data.recompetes)
    incumbents.set(award.recipient, (incumbents.get(award.recipient) ?? 0) + 1);
  return (
    <div className="grid gap-6 p-4 sm:p-5 xl:grid-cols-12">
      <section aria-label="Top recipients" className="xl:col-span-7">
        <SectionTitle
          title="Who wins this work"
          detail="Top companies by federal dollars in your market"
        />
        <BarList
          color={VIZ.brand}
          rows={data.competitors.map((row) => ({
            key: row.name,
            label: row.name,
            value: row.amount,
            display: money(row.amount),
            hint: total ? `${Math.round((row.amount / total) * 100)}%` : "",
            ...(row.url ? { onClick: () => window.open(row.url!, "_blank", "noopener") } : {}),
          }))}
        />
        <p className="mt-3 text-[0.72rem] text-slate-400">
          Select a company to open its USAspending.gov profile.
        </p>
      </section>
      <section aria-label="Market concentration" className="xl:col-span-5">
        <SectionTitle
          title="How concentrated the market is"
          detail="Top five companies vs. everyone else"
        />
        <SegmentBar
          label="Market share"
          format={money}
          parts={[
            ...data.competitors.slice(0, 5).map((row, index) => ({
              label: row.name,
              value: Math.round(row.amount),
              color: SERIES[index] ?? VIZ.slate,
            })),
            {
              label: "Everyone else",
              value: Math.max(
                0,
                Math.round(
                  total - data.competitors.slice(0, 5).reduce((sum, row) => sum + row.amount, 0),
                ),
              ),
              color: VIZ.slate,
            },
          ]}
        />
        {incumbents.size ? (
          <div className="mt-6">
            <SectionTitle
              title="Incumbents with contracts ending"
              detail="Their work is up for re-bid soon"
            />
            <ul className="space-y-1.5">
              {[...incumbents.entries()]
                .sort((a, b) => b[1] - a[1])
                .slice(0, 6)
                .map(([name, count]) => (
                  <li key={name} className="flex items-center justify-between gap-3 text-[0.8rem]">
                    <span className="truncate text-slate-700">{name}</span>
                    <span className="shrink-0 font-semibold tabular-nums text-[var(--lux-ink)]">
                      {count} ending
                    </span>
                  </li>
                ))}
            </ul>
          </div>
        ) : null}
      </section>
    </div>
  );
}
