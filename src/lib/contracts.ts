/**
 * Federal contract intelligence for /admin › Gov contracts (server only).
 *
 * Two public U.S. government sources:
 * - USAspending.gov (no key): where federal construction money goes — spend
 *   over time, buying agencies, the companies winning, the largest awards and
 *   contracts that end soon (recompete targets).
 * - SAM.gov Opportunities (free API key in the SAM_GOV_API_KEY secret): open
 *   solicitations, pre-solicitations and sources-sought notices.
 *
 * Every search is scoped to the company's own NAICS codes and states, which
 * the browser sends from the credentials record. USAspending results are
 * cached in memory; SAM.gov results are saved in the database (see below), so
 * the public APIs are called a few times a day, not on every visit.
 */

const USASPENDING = "https://api.usaspending.gov/api/v2";
const SAM = "https://api.sam.gov/opportunities/v2/search";
const HEADERS = {
  "Content-Type": "application/json",
  Accept: "application/json",
  "User-Agent": "Mozilla/5.0 (compatible; contracts-dashboard)",
};
/** Contracts only (definitive contracts, purchase orders, delivery orders, BPA calls). */
const CONTRACT_TYPES = ["A", "B", "C", "D"];
const INTEL_TTL = 6 * 60 * 60 * 1000;

export type ContractFilters = {
  naics: string[];
  /** Two-letter state codes; empty means nationwide. */
  states: string[];
  months: number;
};

export type Award = {
  id: string;
  recipient: string;
  recipientUrl: string | null;
  amount: number;
  agency: string;
  office: string;
  description: string;
  start: string | null;
  end: string | null;
  state: string | null;
  naics: string | null;
  naicsName: string | null;
  url: string;
};

export type ContractIntel = {
  filters: ContractFilters;
  fetchedAt: string;
  totals: { amount: number; contracts: number | null };
  monthly: { month: string; amount: number }[];
  agencies: { name: string; amount: number }[];
  competitors: { name: string; amount: number; url: string | null }[];
  naics: { code: string; name: string; amount: number }[];
  states: { code: string; amount: number }[];
  largest: Award[];
  recompetes: Award[];
  /** Sections that failed to load (the rest still show). */
  errors: string[];
};

export type Opportunity = {
  id: string;
  title: string;
  solicitation: string | null;
  agency: string;
  office: string;
  type: string;
  setAside: string | null;
  setAsideCode: string | null;
  posted: string | null;
  /** Response deadline, YYYY-MM-DD. */
  due: string | null;
  /** The full deadline as SAM.gov gives it, with time and offset when known. */
  dueAt: string | null;
  naics: string | null;
  city: string | null;
  state: string | null;
  url: string;
  contact: { name: string | null; email: string | null; phone: string | null } | null;
};

export type OpportunityReport =
  | { connected: false; reason: "missing-key" | "rejected" }
  | {
      connected: true;
      /** When the oldest of the shown results was fetched. */
      fetchedAt: string;
      days: number;
      opportunities: Opportunity[];
      /** NAICS codes whose search failed this time (older results still show). */
      errors: string[];
      /** NAICS codes with no saved results yet. */
      notLoaded: string[];
      /** NAICS codes with saved results (fresh or older). */
      loaded: number;
      /** SAM.gov's daily quota is used up until this time (ISO). */
      throttledUntil: string | null;
      /** SAM.gov refused the key this time; saved results still show. */
      rejected: boolean;
    };

/* -------------------------------------------------------------- Cache -- */

const cache = new Map<string, { at: number; value: unknown }>();

async function cached<T>(key: string, ttl: number, fresh: boolean, load: () => Promise<T>) {
  const hit = cache.get(key);
  if (!fresh && hit && Date.now() - hit.at < ttl) return hit.value as T;
  const value = await load();
  cache.set(key, { at: Date.now(), value });
  if (cache.size > 200) cache.delete(cache.keys().next().value as string);
  return value;
}

/* ------------------------------------------------------- USAspending -- */

const isoDay = (date: Date) => date.toISOString().slice(0, 10);

function monthsAgo(months: number) {
  const date = new Date();
  date.setUTCMonth(date.getUTCMonth() - months);
  return date;
}

async function post<T>(path: string, body: unknown): Promise<T> {
  const response = await fetch(`${USASPENDING}${path}`, {
    method: "POST",
    headers: HEADERS,
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(25_000),
  });
  if (!response.ok) throw new Error(`USAspending ${path} answered ${response.status}`);
  return (await response.json()) as T;
}

function awardFilters(filters: ContractFilters, start: Date, end = new Date()) {
  return {
    award_type_codes: CONTRACT_TYPES,
    naics_codes: { require: filters.naics },
    time_period: [{ start_date: isoDay(start), end_date: isoDay(end) }],
    ...(filters.states.length
      ? {
          place_of_performance_locations: filters.states.map((state) => ({
            country: "USA",
            state,
          })),
        }
      : {}),
  };
}

const AWARD_FIELDS = [
  "Award ID",
  "Recipient Name",
  "recipient_id",
  "Award Amount",
  "Awarding Agency",
  "Awarding Sub Agency",
  "Description",
  "Start Date",
  "End Date",
  "NAICS",
  "Place of Performance State Code",
  "generated_internal_id",
];

type RawAward = {
  "Award ID"?: string;
  "Recipient Name"?: string;
  recipient_id?: string;
  "Award Amount"?: number;
  "Awarding Agency"?: string;
  "Awarding Sub Agency"?: string;
  Description?: string;
  "Start Date"?: string;
  "End Date"?: string;
  NAICS?: { code?: string; description?: string } | null;
  "Place of Performance State Code"?: string;
  generated_internal_id?: string;
};

const titleCase = (text: string) =>
  text
    .toLowerCase()
    .replace(/\b([a-z])/g, (letter) => letter.toUpperCase())
    .replace(/\b(Llc|Inc|Co|Jv|Lp|Llp|Usa|Us)\b/g, (word) => word.toUpperCase());

function toAward(raw: RawAward): Award {
  const id = raw.generated_internal_id ?? raw["Award ID"] ?? "";
  return {
    id,
    recipient: titleCase(raw["Recipient Name"] ?? "Unknown recipient"),
    recipientUrl: raw.recipient_id
      ? `https://www.usaspending.gov/recipient/${encodeURIComponent(raw.recipient_id)}/latest`
      : null,
    amount: raw["Award Amount"] ?? 0,
    agency: raw["Awarding Agency"] ?? "",
    office: raw["Awarding Sub Agency"] ?? "",
    description: (raw.Description ?? "").trim(),
    start: raw["Start Date"] ?? null,
    end: raw["End Date"] ?? null,
    state: raw["Place of Performance State Code"] ?? null,
    naics: raw.NAICS?.code ?? null,
    naicsName: raw.NAICS?.description ? titleCase(raw.NAICS.description) : null,
    url: `https://www.usaspending.gov/award/${encodeURIComponent(id)}`,
  };
}

/** A fiscal-year month (Oct = month 1) as a calendar YYYY-MM. */
function calendarMonth(fiscalYear: string, fiscalMonth: string) {
  const fy = Number(fiscalYear);
  const m = Number(fiscalMonth);
  const month = ((m + 8) % 12) + 1;
  const year = m <= 3 ? fy - 1 : fy;
  return `${year}-${String(month).padStart(2, "0")}`;
}

export async function contractIntel(filters: ContractFilters, fresh = false) {
  const key = `intel:${filters.naics.join(",")}:${filters.states.join(",")}:${filters.months}`;
  return cached<ContractIntel>(key, INTEL_TTL, fresh, async () => {
    const recent = awardFilters(filters, monthsAgo(filters.months));
    // Recompetes: big contracts from the last four years that end in the next 18 months.
    const history = awardFilters(filters, monthsAgo(48));
    const errors: string[] = [];
    const settle = async <T>(label: string, task: Promise<T>, fallback: T) => {
      try {
        return await task;
      } catch (error) {
        console.warn(`[contracts] ${label}`, error);
        errors.push(label);
        return fallback;
      }
    };

    type Category = {
      results?: {
        name?: string;
        code?: string;
        id?: number;
        amount?: number;
        recipient_id?: string | null;
      }[];
    };
    const [overTime, count, agencies, recipients, naics, geography, largest, ending] =
      await Promise.all([
        settle(
          "Spending over time",
          post<{
            results?: {
              aggregated_amount?: number;
              time_period?: { fiscal_year: string; month: string };
            }[];
          }>("/search/spending_over_time/", { group: "month", filters: recent }),
          { results: [] },
        ),
        settle(
          "Contract count",
          post<{ results?: { contracts?: number } }>("/search/spending_by_award_count/", {
            filters: recent,
          }),
          { results: {} },
        ),
        settle(
          "Buying agencies",
          post<Category>("/search/spending_by_category/awarding_agency/", {
            filters: recent,
            limit: 8,
          }),
          { results: [] },
        ),
        settle(
          "Competitors",
          post<Category>("/search/spending_by_category/recipient/", { filters: recent, limit: 10 }),
          { results: [] },
        ),
        settle(
          "Spend by NAICS",
          post<Category>("/search/spending_by_category/naics/", { filters: recent, limit: 10 }),
          { results: [] },
        ),
        settle(
          "Spend by state",
          post<{ results?: { shape_code?: string; aggregated_amount?: number }[] }>(
            "/search/spending_by_geography/",
            { scope: "place_of_performance", geo_layer: "state", filters: recent },
          ),
          { results: [] },
        ),
        settle(
          "Largest awards",
          post<{ results?: RawAward[] }>("/search/spending_by_award/", {
            filters: recent,
            fields: AWARD_FIELDS,
            limit: 12,
            sort: "Award Amount",
            order: "desc",
          }),
          { results: [] },
        ),
        settle(
          "Recompete radar",
          post<{ results?: RawAward[] }>("/search/spending_by_award/", {
            filters: history,
            fields: AWARD_FIELDS,
            limit: 100,
            sort: "Award Amount",
            order: "desc",
          }),
          { results: [] },
        ),
      ]);

    const monthly = (overTime.results ?? [])
      .filter((row) => row.time_period)
      .map((row) => ({
        month: calendarMonth(row.time_period!.fiscal_year, row.time_period!.month),
        amount: Math.max(0, row.aggregated_amount ?? 0),
      }))
      .sort((a, b) => a.month.localeCompare(b.month))
      .slice(-filters.months);

    const today = isoDay(new Date());
    const horizon = isoDay(new Date(Date.now() + 548 * 86_400_000));
    const recompetes = (ending.results ?? [])
      .map(toAward)
      .filter((award) => award.end && award.end >= today && award.end <= horizon)
      .sort((a, b) => (a.end ?? "").localeCompare(b.end ?? ""))
      .slice(0, 40);

    return {
      filters,
      fetchedAt: new Date().toISOString(),
      totals: {
        amount: monthly.reduce((sum, row) => sum + row.amount, 0),
        contracts: count.results?.contracts ?? null,
      },
      monthly,
      agencies: (agencies.results ?? []).map((row) => ({
        name: row.name ?? "Unknown agency",
        amount: row.amount ?? 0,
      })),
      competitors: (recipients.results ?? []).map((row) => ({
        name: titleCase(row.name ?? "Unknown recipient"),
        amount: row.amount ?? 0,
        url: row.recipient_id
          ? `https://www.usaspending.gov/recipient/${encodeURIComponent(row.recipient_id)}/latest`
          : null,
      })),
      naics: (naics.results ?? []).map((row) => ({
        code: row.code ?? "",
        name: titleCase(row.name ?? ""),
        amount: row.amount ?? 0,
      })),
      states: (geography.results ?? [])
        .filter((row) => row.shape_code && (row.aggregated_amount ?? 0) > 0)
        .map((row) => ({ code: row.shape_code!, amount: row.aggregated_amount ?? 0 }))
        .sort((a, b) => b.amount - a.amount),
      largest: (largest.results ?? []).map(toAward),
      recompetes,
      errors,
    } satisfies ContractIntel;
  });
}

/* --------------------------------------------------------- SAM.gov -- */

/** SAM.gov wants MM/dd/yyyy. */
const samDate = (date: Date) =>
  `${String(date.getUTCMonth() + 1).padStart(2, "0")}/${String(date.getUTCDate()).padStart(2, "0")}/${date.getUTCFullYear()}`;

type RawOpportunity = {
  noticeId?: string;
  title?: string;
  solicitationNumber?: string;
  fullParentPathName?: string;
  postedDate?: string;
  type?: string;
  typeOfSetAsideDescription?: string | null;
  typeOfSetAside?: string | null;
  responseDeadLine?: string | null;
  naicsCode?: string | null;
  active?: string;
  uiLink?: string;
  placeOfPerformance?: { city?: { name?: string }; state?: { code?: string } } | null;
  pointOfContact?: { fullName?: string; email?: string; phone?: string }[] | null;
};

/* SAM.gov results are saved per NAICS code in the database, so changing
 * filters, reloading, and every server copy reuse them instead of searching
 * again. That matters: a personal SAM.gov key gets only a few searches a day
 * (a key from an account with a role on the company's SAM.gov entity gets
 * 1,000). Searches stop at the first "quota used up" answer and pause until
 * SAM.gov says they can resume; a failed search is never saved as "no bids". */
const OPP_PREFIX = "contracts/opps/";
const OPP_THROTTLE = "contracts/opps-throttle";
/** How old saved results may be before a normal visit searches again. */
const OPP_MAX_AGE = 12 * 60 * 60 * 1000;
/** Refresh only re-searches codes older than this. */
const OPP_REFRESH_AGE = 30 * 60 * 1000;
/** Stop starting new searches after this long, so the request finishes in time. */
const OPP_TIME_BUDGET = 7000;
const OPP_PARALLEL = 4;

type SavedCode = { at: string; days: number; items: Opportunity[] };
type Searched =
  { ok: true; items: Opportunity[] } | { ok: false; status: number; retryAt?: string };

function toOpportunity(raw: RawOpportunity, today: string): Opportunity | null {
  const id = raw.noticeId ?? "";
  if (!id) return null;
  if (raw.active && raw.active.toLowerCase() !== "yes") return null;
  if (/award/i.test(raw.type ?? "")) return null;
  const due = raw.responseDeadLine ? raw.responseDeadLine.slice(0, 10) : null;
  if (due && due < today) return null;
  const path = (raw.fullParentPathName ?? "").split(".").map((part) => part.trim());
  const contact = raw.pointOfContact?.[0];
  return {
    id,
    title: (raw.title ?? "Untitled notice").trim(),
    solicitation: raw.solicitationNumber ?? null,
    agency: titleCase(path[0] ?? ""),
    office: titleCase(path.slice(1).join(" · ")),
    type: raw.type ?? "Notice",
    setAside: raw.typeOfSetAsideDescription ?? null,
    setAsideCode: raw.typeOfSetAside ?? null,
    posted: raw.postedDate ?? null,
    due,
    dueAt: raw.responseDeadLine ?? null,
    naics: raw.naicsCode ?? null,
    city: raw.placeOfPerformance?.city?.name ?? null,
    state: raw.placeOfPerformance?.state?.code ?? null,
    url: raw.uiLink ?? `https://sam.gov/opp/${encodeURIComponent(id)}/view`,
    contact: contact
      ? {
          name: contact.fullName ?? null,
          email: contact.email ?? null,
          phone: contact.phone ?? null,
        }
      : null,
  };
}

async function searchCode(apiKey: string, code: string, days: number): Promise<Searched> {
  const url = new URL(SAM);
  url.searchParams.set("api_key", apiKey);
  url.searchParams.set("postedFrom", samDate(new Date(Date.now() - days * 86_400_000)));
  url.searchParams.set("postedTo", samDate(new Date()));
  url.searchParams.set("ncode", code);
  url.searchParams.set("limit", "1000");
  try {
    const response = await fetch(url, {
      headers: { Accept: "application/json", "User-Agent": HEADERS["User-Agent"] },
      signal: AbortSignal.timeout(6000),
    });
    if (response.status === 429) {
      const header = Date.parse(response.headers.get("retry-after") ?? "");
      return {
        ok: false,
        status: 429,
        ...(Number.isFinite(header) ? { retryAt: new Date(header).toISOString() } : {}),
      };
    }
    if (!response.ok) return { ok: false, status: response.status };
    const body = (await response.json()) as { opportunitiesData?: RawOpportunity[] };
    const today = isoDay(new Date());
    const items = (body.opportunitiesData ?? [])
      .map((raw) => toOpportunity(raw, today))
      .filter((item): item is Opportunity => item !== null);
    return { ok: true, items };
  } catch (error) {
    console.warn("[contracts] SAM.gov", code, error);
    return { ok: false, status: 0 };
  }
}

export async function opportunities(
  naics: string[],
  states: string[],
  days: number,
  fresh = false,
): Promise<OpportunityReport> {
  const apiKey = process.env["SAM_GOV_API_KEY"]?.trim();
  if (!apiKey) return { connected: false, reason: "missing-key" };
  const { kv } = await import("./store");
  const store = await kv();
  const codes = [...new Set(naics)];
  const saved = new Map<string, SavedCode>();
  await Promise.all(
    codes.map(async (code) => {
      const record = await store.get<SavedCode>(OPP_PREFIX + code);
      if (record?.days === days) saved.set(code, record);
    }),
  );

  const started = Date.now();
  const pause = await store.get<{ until: string }>(OPP_THROTTLE);
  let throttledUntil = pause && Date.parse(pause.until) > started ? pause.until : null;
  let rejected = false;
  const errors: string[] = [];
  const maxAge = fresh ? OPP_REFRESH_AGE : OPP_MAX_AGE;
  // Never-searched codes first, then the oldest results.
  const due = codes
    .filter((code) => {
      const record = saved.get(code);
      return !record || started - Date.parse(record.at) > maxAge;
    })
    .sort((a, b) => (saved.get(a)?.at ?? "").localeCompare(saved.get(b)?.at ?? ""));

  for (let i = 0; i < due.length && !throttledUntil && !rejected; i += OPP_PARALLEL) {
    if (Date.now() - started > OPP_TIME_BUDGET) break;
    const round = due.slice(i, i + OPP_PARALLEL);
    const results = await Promise.all(round.map((code) => searchCode(apiKey, code, days)));
    for (const [index, result] of results.entries()) {
      const code = round[index] as string;
      if (result.ok) {
        const record: SavedCode = { at: new Date().toISOString(), days, items: result.items };
        saved.set(code, record);
        await store.set(OPP_PREFIX + code, record);
      } else if (result.status === 429) {
        // SAM.gov says when the quota resets; otherwise wait an hour.
        const until = result.retryAt ?? new Date(Date.now() + 3_600_000).toISOString();
        if (!throttledUntil || until > throttledUntil) throttledUntil = until;
      } else if (result.status === 401 || result.status === 403) {
        rejected = true;
      } else errors.push(code);
    }
  }
  if (throttledUntil && throttledUntil !== pause?.until)
    await store.set(OPP_THROTTLE, { until: throttledUntil });
  if (rejected && !saved.size) return { connected: false, reason: "rejected" };

  const today = isoDay(new Date());
  const seen = new Set<string>();
  const list: Opportunity[] = [];
  for (const code of codes) {
    for (const item of saved.get(code)?.items ?? []) {
      if (seen.has(item.id)) continue;
      seen.add(item.id);
      if (item.due && item.due < today) continue;
      if (states.length && item.state && !states.includes(item.state)) continue;
      list.push(item);
    }
  }
  const times = [...saved.values()].map((record) => record.at).sort();
  return {
    connected: true,
    fetchedAt: times[0] ?? new Date().toISOString(),
    days,
    opportunities: list,
    errors,
    notLoaded: codes.filter((code) => !saved.has(code)),
    loaded: saved.size,
    throttledUntil,
    rejected,
  };
}
