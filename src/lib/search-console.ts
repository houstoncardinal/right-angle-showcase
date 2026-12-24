/**
 * Google Search Console, read on the server (never in the browser).
 *
 * Search Console is the only source of what Google itself measured: the
 * searches the site appeared for, how often (impressions), how often people
 * clicked, and the average position. /admin › Website & SEO uses it to show
 * real rankings beside each page's target keywords.
 *
 * Setup (no secret values in the repo):
 *   1. In Google Cloud, create a service account and enable the
 *      "Google Search Console API" for its project; create a JSON key.
 *   2. In Search Console › Settings › Users and permissions, add the service
 *      account's email as a user (Restricted is enough).
 *   3. Store the JSON key as the secret GOOGLE_SEARCH_CONSOLE_CREDENTIALS
 *      (raw JSON or base64). Optionally set GOOGLE_SEARCH_CONSOLE_SITE to the
 *      property, e.g. "sc-domain:rightanglesolutionsinc.com"; without it the
 *      property matching the site's domain is found automatically.
 */
import { SITE_URL } from "@/data/site";

export type SearchTotals = { clicks: number; impressions: number; ctr: number; position: number };
export type SearchRow = SearchTotals & { key: string };
export type QueryPageRow = SearchTotals & { query: string; path: string };

export type SearchConsoleReport =
  | {
      status: "not-configured";
      message: string;
    }
  | {
      status: "error";
      message: string;
      /** The service account to add in Search Console, when known. */
      serviceAccount?: string | undefined;
      site?: string | undefined;
    }
  | {
      status: "ok";
      at: string;
      serviceAccount: string;
      site: string;
      range: { start: string; end: string };
      previousRange: { start: string; end: string };
      totals: SearchTotals;
      previous: SearchTotals;
      byDay: (SearchTotals & { date: string })[];
      queries: SearchRow[];
      /** Keyed by path ("/markets/infrastructure"). */
      pages: SearchRow[];
      queryPages: QueryPageRow[];
      devices: SearchRow[];
    };

type ServiceAccount = { client_email: string; private_key: string };

const SCOPE = "https://www.googleapis.com/auth/webmasters.readonly";
const TOKEN_URL = "https://oauth2.googleapis.com/token";
const API = "https://www.googleapis.com/webmasters/v3";
const CACHE_MS = 15 * 60_000;

/** The service account from GOOGLE_SEARCH_CONSOLE_CREDENTIALS (JSON or base64 JSON). */
export function readServiceAccount(raw: string | undefined): ServiceAccount | null {
  const value = raw?.trim();
  if (!value) return null;
  const parse = (text: string) => {
    try {
      const json = JSON.parse(text) as Partial<ServiceAccount>;
      return json.client_email && json.private_key
        ? { client_email: json.client_email, private_key: json.private_key }
        : null;
    } catch {
      return null;
    }
  };
  return (
    parse(value) ??
    (/^[A-Za-z0-9+/=\s]+$/.test(value) ? parse(atob(value.replace(/\s/g, ""))) : null)
  );
}

const base64url = (bytes: ArrayBuffer | Uint8Array) => {
  const array = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  let binary = "";
  for (const byte of array) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
};
const encodeJson = (value: unknown) => base64url(new TextEncoder().encode(JSON.stringify(value)));

/** PEM (PKCS #8) → DER bytes. Accepts keys whose newlines arrive as literal "\n". */
export function pemToDer(pem: string): Uint8Array<ArrayBuffer> {
  const body = pem
    .replace(/\\n/g, "\n")
    .replace(/-----(BEGIN|END) PRIVATE KEY-----/g, "")
    .replace(/\s+/g, "");
  const binary = atob(body);
  return Uint8Array.from(binary, (char) => char.charCodeAt(0));
}

/** A signed RS256 JWT asking Google for a read-only Search Console token. */
export async function signedAssertion(account: ServiceAccount, now = Date.now()) {
  const iat = Math.floor(now / 1000);
  const unsigned = `${encodeJson({ alg: "RS256", typ: "JWT" })}.${encodeJson({
    iss: account.client_email,
    scope: SCOPE,
    aud: TOKEN_URL,
    iat,
    exp: iat + 3600,
  })}`;
  const key = await crypto.subtle.importKey(
    "pkcs8",
    pemToDer(account.private_key),
    { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const signature = await crypto.subtle.sign(
    "RSASSA-PKCS1-v1_5",
    key,
    new TextEncoder().encode(unsigned),
  );
  return `${unsigned}.${base64url(signature)}`;
}

let token: { value: string; expires: number; email: string } | null = null;

async function accessToken(account: ServiceAccount) {
  if (token && token.email === account.client_email && token.expires > Date.now() + 60_000)
    return token.value;
  const response = await fetch(TOKEN_URL, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion: await signedAssertion(account),
    }),
  });
  const json = (await response.json().catch(() => ({}))) as {
    access_token?: string;
    expires_in?: number;
    error_description?: string;
    error?: string;
  };
  if (!response.ok || !json.access_token)
    throw new Error(
      `Google refused the credentials (${json.error_description ?? json.error ?? response.status}).`,
    );
  token = {
    value: json.access_token,
    expires: Date.now() + (json.expires_in ?? 3600) * 1000,
    email: account.client_email,
  };
  return token.value;
}

class GoogleError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

async function google<T>(bearer: string, path: string, body?: unknown): Promise<T> {
  const response = await fetch(`${API}${path}`, {
    method: body ? "POST" : "GET",
    headers: {
      authorization: `Bearer ${bearer}`,
      ...(body ? { "content-type": "application/json" } : {}),
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  const json = (await response.json().catch(() => ({}))) as T & {
    error?: { message?: string };
  };
  if (!response.ok)
    throw new GoogleError(
      json.error?.message ?? `Search Console returned ${response.status}`,
      response.status,
    );
  return json;
}

const host = () => new URL(SITE_URL).hostname.replace(/^www\./, "");

/** The configured property, or the one in the account that matches the site's domain. */
async function resolveSite(bearer: string): Promise<string> {
  const configured = process.env["GOOGLE_SEARCH_CONSOLE_SITE"]?.trim();
  if (configured) return configured;
  const { siteEntry = [] } = await google<{
    siteEntry?: { siteUrl: string; permissionLevel: string }[];
  }>(bearer, "/sites");
  const usable = siteEntry.filter((entry) => entry.permissionLevel !== "siteUnverifiedUser");
  const match =
    usable.find((entry) => entry.siteUrl === `sc-domain:${host()}`) ??
    usable.find((entry) => {
      try {
        return new URL(entry.siteUrl).hostname.replace(/^www\./, "") === host();
      } catch {
        return false;
      }
    });
  if (!match)
    throw new GoogleError(
      usable.length
        ? `The service account can see ${usable.map((entry) => entry.siteUrl).join(", ")}, but not ${host()}.`
        : `The service account hasn’t been added to the ${host()} property in Search Console yet.`,
      403,
    );
  return match.siteUrl;
}

const iso = (date: Date) => date.toISOString().slice(0, 10);
const daysAgo = (days: number, from = new Date()) =>
  new Date(Date.UTC(from.getUTCFullYear(), from.getUTCMonth(), from.getUTCDate() - days));

/** Search Console data lags about two days; ranges end there. */
export function ranges(days: number, now = new Date()) {
  const end = daysAgo(2, now);
  const start = daysAgo(days - 1, end);
  const previousEnd = daysAgo(1, start);
  const previousStart = daysAgo(days - 1, previousEnd);
  return {
    range: { start: iso(start), end: iso(end) },
    previousRange: { start: iso(previousStart), end: iso(previousEnd) },
  };
}

type ApiRow = {
  keys?: string[];
  clicks: number;
  impressions: number;
  ctr: number;
  position: number;
};

const metrics = (row: ApiRow | undefined): SearchTotals => ({
  clicks: row?.clicks ?? 0,
  impressions: row?.impressions ?? 0,
  ctr: row?.ctr ?? 0,
  position: row?.position ?? 0,
});

/** A Search Console page URL → the site path it belongs to. */
export function pathOf(url: string): string {
  try {
    return new URL(url).pathname.replace(/\/+$/, "") || "/";
  } catch {
    return url;
  }
}

/** Merges rows whose keys collapse to the same value (www / non-www, trailing slash). */
export function mergeRows(rows: { key: string; m: SearchTotals }[]): SearchRow[] {
  const map = new Map<string, { clicks: number; impressions: number; weighted: number }>();
  for (const { key, m } of rows) {
    const entry = map.get(key) ?? { clicks: 0, impressions: 0, weighted: 0 };
    entry.clicks += m.clicks;
    entry.impressions += m.impressions;
    entry.weighted += m.position * m.impressions;
    map.set(key, entry);
  }
  return [...map.entries()]
    .map(([key, entry]) => ({
      key,
      clicks: entry.clicks,
      impressions: entry.impressions,
      ctr: entry.impressions ? entry.clicks / entry.impressions : 0,
      position: entry.impressions ? entry.weighted / entry.impressions : 0,
    }))
    .sort((a, b) => b.clicks - a.clicks || b.impressions - a.impressions);
}

const cache = new Map<number, { at: number; report: SearchConsoleReport }>();

export async function searchConsoleReport(
  days: number,
  fresh = false,
): Promise<SearchConsoleReport> {
  const raw =
    process.env["GOOGLE_SEARCH_CONSOLE_CREDENTIALS"] ?? process.env["GOOGLE_SERVICE_ACCOUNT_JSON"];
  const account = readServiceAccount(raw);
  if (!account)
    return {
      status: "not-configured",
      message: raw?.trim()
        ? "GOOGLE_SEARCH_CONSOLE_CREDENTIALS is set but isn’t a valid service-account JSON key."
        : "Search Console isn’t connected yet.",
    };

  const hit = cache.get(days);
  if (!fresh && hit && Date.now() - hit.at < CACHE_MS) return hit.report;

  let site: string | undefined;
  try {
    const bearer = await accessToken(account);
    site = await resolveSite(bearer);
    const { range, previousRange } = ranges(days);
    const query = (dimensions: string[], window = range, rowLimit = 1000) =>
      google<{ rows?: ApiRow[] }>(
        bearer,
        `/sites/${encodeURIComponent(site!)}/searchAnalytics/query`,
        {
          startDate: window.start,
          endDate: window.end,
          dimensions,
          rowLimit,
        },
      ).then((result) => result.rows ?? []);

    const [total, previousTotal, byDay, queries, pages, queryPages, devices] = await Promise.all([
      query([]),
      query([], previousRange),
      query(["date"]),
      query(["query"], range, 500),
      query(["page"], range, 500),
      query(["query", "page"], range, 2500),
      query(["device"]),
    ]);

    const report: SearchConsoleReport = {
      status: "ok",
      at: new Date().toISOString(),
      serviceAccount: account.client_email,
      site,
      range,
      previousRange,
      totals: metrics(total[0]),
      previous: metrics(previousTotal[0]),
      byDay: byDay
        .map((row) => ({ date: row.keys?.[0] ?? "", ...metrics(row) }))
        .sort((a, b) => a.date.localeCompare(b.date)),
      queries: mergeRows(queries.map((row) => ({ key: row.keys?.[0] ?? "", m: metrics(row) }))),
      pages: mergeRows(pages.map((row) => ({ key: pathOf(row.keys?.[0] ?? ""), m: metrics(row) }))),
      queryPages: queryPages.map((row) => ({
        query: row.keys?.[0] ?? "",
        path: pathOf(row.keys?.[1] ?? ""),
        ...metrics(row),
      })),
      devices: mergeRows(devices.map((row) => ({ key: row.keys?.[0] ?? "", m: metrics(row) }))),
    };
    cache.set(days, { at: Date.now(), report });
    return report;
  } catch (cause) {
    const message = cause instanceof Error ? cause.message : "Search Console couldn’t be reached.";
    return {
      status: "error",
      message:
        cause instanceof GoogleError && cause.status === 403
          ? `${message} Add ${account.client_email} as a user in Search Console › Settings › Users and permissions.`
          : message,
      serviceAccount: account.client_email,
      site,
    };
  }
}
