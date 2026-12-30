/**
 * Credentials: the one shared model for every license, registration,
 * certification, training, membership and NAICS code on the site.
 *
 * Records live in Supabase (docs/supabase/credentials.sql) and are edited in
 * /admin › Credentials. Everything here is pure (no I/O), so the website, the
 * admin screen, structured data (JSON-LD), llms.txt and the tests all read
 * credentials, dates and sentences the same way.
 */

/* ------------------------------------------------------------ Categories -- */

export const CATEGORIES = [
  "contractor_license",
  "government_registration",
  "business_classification",
  "certification",
  "compliance",
  "training",
  "membership",
  "naics",
  "coverage",
] as const;
export type Category = (typeof CATEGORIES)[number];

export const CATEGORY_LABELS: Record<Category, { one: string; many: string }> = {
  contractor_license: { one: "Contractor license", many: "Contractor licenses" },
  government_registration: { one: "Government registration", many: "Government registrations" },
  business_classification: { one: "Business classification", many: "Business classifications" },
  certification: { one: "Certification", many: "Certifications" },
  compliance: { one: "Compliance", many: "Compliance" },
  training: { one: "Safety training", many: "Safety training" },
  membership: { one: "Membership", many: "Memberships" },
  naics: { one: "NAICS code", many: "NAICS codes" },
  coverage: { one: "Coverage", many: "Coverage" },
};

/** Which editor fields make sense for each category (others stay hidden). */
export const CATEGORY_FIELDS: Record<
  Category,
  {
    state?: boolean;
    issuer?: boolean;
    number?: boolean;
    classifications?: boolean;
    dates?: boolean;
    logo?: boolean;
    numberLabel?: string;
  }
> = {
  contractor_license: {
    state: true,
    issuer: true,
    number: true,
    classifications: true,
    dates: true,
    numberLabel: "License / registration number",
  },
  government_registration: {
    state: true,
    issuer: true,
    number: true,
    dates: true,
    numberLabel: "Number or ID",
  },
  business_classification: { issuer: true, number: true, dates: true },
  certification: { state: true, issuer: true, number: true, dates: true, logo: true },
  compliance: { issuer: true, dates: true },
  training: { issuer: true, logo: true, dates: true },
  membership: { issuer: true, number: true, logo: true, dates: true },
  naics: { number: true, numberLabel: "NAICS code" },
  coverage: { issuer: true, dates: true },
};

/* ------------------------------------------------------------ Placements -- */

/**
 * Where a credential can appear. The flagship section on Why Choose Us has
 * one placement per tab, so a credential can sit in more than one tab.
 */
export const PLACEMENTS = [
  {
    key: "wcu_government",
    label: "Why Choose Us › Government Ready",
    page: "/why-choose-us",
    hash: "credentials",
  },
  {
    key: "wcu_licenses",
    label: "Why Choose Us › Licenses & Registrations",
    page: "/why-choose-us",
    hash: "credentials",
  },
  {
    key: "wcu_safety",
    label: "Why Choose Us › Safety & Training",
    page: "/why-choose-us",
    hash: "credentials",
  },
  {
    key: "wcu_naics",
    label: "Why Choose Us › NAICS Codes",
    page: "/why-choose-us",
    hash: "credentials",
  },
  {
    key: "wcu_identifiers",
    label: "Why Choose Us › Certifications & Identifiers",
    page: "/why-choose-us",
    hash: "credentials",
  },
  // Kept as "summary_home" (stored in the database); the home page no longer
  // has a credentials section, so it now drives the blog articles' line.
  { key: "summary_home", label: "Blog articles › Credentials line", page: "/blog" },
  {
    key: "summary_capabilities",
    label: "Capabilities › Credentials summary",
    page: "/capabilities",
    hash: "credentials",
  },
  {
    key: "summary_government",
    label: "Government & Defense › Credentials summary",
    page: "/markets/federal-defense",
    hash: "registrations",
  },
  {
    key: "summary_capability_pages",
    label: "Each capability page › Federal & government band",
    page: "/capabilities/facility-support-services",
    hash: "federal-credentials",
  },
  {
    key: "summary_contact",
    label: "Contact › Government contracting",
    page: "/contact",
    hash: "government",
  },
  { key: "footer", label: "Footer › License & registration numbers (every page)", page: "/" },
  {
    key: "logo_strip",
    label: "Logo strip (Home, About, Contact, markets, Safety)",
    page: "/about-us",
  },
  { key: "menu_badges", label: "Phone menu › Credential logos", page: "/" },
] as const;
export type PlacementKey = (typeof PLACEMENTS)[number]["key"];
export const PLACEMENT_KEYS = PLACEMENTS.map((placement) => placement.key) as PlacementKey[];

/** The Why Choose Us tab a new credential lands in, by category. */
export function defaultPlacements(category: Category): PlacementKey[] {
  switch (category) {
    case "contractor_license":
    case "coverage":
      return ["wcu_licenses"];
    case "government_registration":
    case "compliance":
      return ["wcu_government"];
    case "training":
    case "membership":
      return ["wcu_safety"];
    case "naics":
      return ["wcu_naics"];
    default:
      return ["wcu_identifiers"];
  }
}

/* ----------------------------------------------------------------- Icons -- */

/** Icon keys the editor offers (mapped to drawings in CredentialIcon). */
export const ICONS = [
  "shield-check",
  "badge-check",
  "landmark",
  "building",
  "hard-hat",
  "file-badge",
  "id-card",
  "lock",
  "biohazard",
  "heart-pulse",
  "siren",
  "life-buoy",
  "truck",
  "leaf",
  "hash",
  "users",
  "award",
  "graduation-cap",
  "scroll",
  "map-pin",
] as const;
export type IconKey = (typeof ICONS)[number];

/* ----------------------------------------------------------------- Types -- */

export type Placement = { key: string; sortOrder: number };

/** What the public may see (exactly the columns visitors can read). */
export type PublicCredential = {
  id: string;
  slug: string;
  category: Category;
  name: string;
  shortLabel: string;
  issuer: string;
  state: string;
  number: string;
  classifications: string[];
  description: string;
  issueDate: string | null;
  expirationDate: string | null;
  icon: string;
  logoUrl: string;
  logoAlt: string;
  verifyUrl: string;
  isFeatured: boolean;
  showNumber: boolean;
  showExpiration: boolean;
  hideWhenExpired: boolean;
  sortOrder: number;
  updatedAt: string;
  placements: Placement[];
};

export type VerificationStatus = "verified" | "needs_confirmation";

export type CredentialPrivate = {
  verificationStatus: VerificationStatus;
  source: string;
  lastVerifiedAt: string | null;
  internalNotes: string;
  documentPath: string;
};

/** The full record, for /admin only. */
export type AdminCredential = PublicCredential & {
  isPublished: boolean;
  deletedAt: string | null;
  createdAt: string;
  private: CredentialPrivate;
};

/** Everything editable from /admin (ids and timestamps are the server's). */
export type CredentialInput = Omit<
  AdminCredential,
  "id" | "deletedAt" | "createdAt" | "updatedAt" | "placements"
> & { placements: string[] };

export type CredentialSet = {
  /** ok: fresh from the database · stale: the last good copy (database unreachable) · unavailable: nothing to show. */
  status: "ok" | "stale" | "unavailable";
  items: PublicCredential[];
  loadedAt: string;
};

export const EMPTY_SET: CredentialSet = { status: "unavailable", items: [], loadedAt: "" };

/* ----------------------------------------------------------------- Dates -- */

export const TIME_ZONE = "America/Los_Angeles";

/** Today's date in Pacific time, as YYYY-MM-DD. */
export function todayPacific(now: Date = new Date()) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

const DAY = 86_400_000;
const utc = (date: string) =>
  Date.UTC(+date.slice(0, 4), +date.slice(5, 7) - 1, +date.slice(8, 10));

/** Whole days from today (Pacific) to the date: 0 on the day itself, negative once past. */
export function daysUntil(date: string, today = todayPacific()) {
  return Math.round((utc(date) - utc(today)) / DAY);
}

/** Valid through the end of its expiration date (Pacific time). */
export function isExpired(item: { expirationDate: string | null }, today = todayPacific()) {
  return Boolean(item.expirationDate && item.expirationDate < today);
}

export type ExpiryLevel = "none" | "ok" | "d90" | "d60" | "d30" | "expired";

export function expiryLevel(item: { expirationDate: string | null }, today = todayPacific()) {
  if (!item.expirationDate) return "none" as const;
  const days = daysUntil(item.expirationDate, today);
  if (days < 0) return "expired" as const;
  if (days <= 30) return "d30" as const;
  if (days <= 60) return "d60" as const;
  if (days <= 90) return "d90" as const;
  return "ok" as const;
}

export function formatDate(date: string | null, style: "long" | "short" = "long") {
  if (!date) return "";
  return new Intl.DateTimeFormat("en-US", {
    timeZone: "UTC",
    year: "numeric",
    month: style === "long" ? "long" : "short",
    day: "numeric",
  }).format(new Date(utc(date)));
}

export const isValidDate = (value: string) =>
  /^\d{4}-\d{2}-\d{2}$/.test(value) &&
  !Number.isNaN(utc(value)) &&
  new Date(utc(value)).toISOString().startsWith(value);

/* ------------------------------------------------------------ Visibility -- */

/** Whether a visitor would see this record right now (mirrors the database policy). */
export function isLive(item: AdminCredential, today = todayPacific()) {
  return item.isPublished && !item.deletedAt && !(item.hideWhenExpired && isExpired(item, today));
}

/** Public records, minus anything that expired since they were loaded. */
export function visible(items: PublicCredential[], today = todayPacific()) {
  return items.filter((item) => !(item.hideWhenExpired && isExpired(item, today)));
}

const bySort = (a: PublicCredential, b: PublicCredential) =>
  a.sortOrder - b.sortOrder || a.name.localeCompare(b.name);

/** Records in a placement, in that placement's order (then the global order). */
export function inPlacement(items: PublicCredential[], key: string) {
  return items
    .flatMap((item) => {
      const placement = item.placements.find((p) => p.key === key);
      return placement ? [{ item, order: placement.sortOrder }] : [];
    })
    .sort((a, b) => a.order - b.order || bySort(a.item, b.item))
    .map(({ item }) => item);
}

export const ofCategory = (items: PublicCredential[], ...categories: Category[]) =>
  items.filter((item) => categories.includes(item.category)).sort(bySort);

export const featured = (items: PublicCredential[], limit = 6) =>
  items
    .filter((item) => item.isFeatured)
    .sort(bySort)
    .slice(0, limit);

export const bySlug = (items: PublicCredential[], slug: string) =>
  items.find((item) => item.slug === slug);

/* --------------------------------------------------------------- Display -- */

/** The short name used on chips and cards. */
export const label = (item: PublicCredential) => item.shortLabel.trim() || item.name.trim();

/** The number, only where the record allows it to be shown. */
export const shownNumber = (item: PublicCredential) =>
  item.showNumber && item.number.trim() ? item.number.trim() : "";

/** Contractor "registrations" (Idaho, Nebraska) are not licenses: say so. */
export const isRegistration = (item: PublicCredential) => /registration/i.test(item.name);

/** States with at least one published license or registration. */
export function licensedStates(items: PublicCredential[]) {
  const states: string[] = [];
  for (const item of ofCategory(items, "contractor_license", "government_registration")) {
    const state = item.state.trim();
    if (state && !states.includes(state)) states.push(state);
  }
  return states;
}

/** Records grouped by state (in first-appearance order); no state → "Company-wide". */
export function groupByState(items: PublicCredential[]) {
  const groups = new Map<string, PublicCredential[]>();
  for (const item of items) {
    const key = item.state.trim() || "Company-wide";
    groups.set(key, [...(groups.get(key) ?? []), item]);
  }
  return [...groups.entries()].map(([state, list]) => ({ state, items: list }));
}

/** Live counts for stat tiles. Never invented: each is a count of published records. */
export function credentialStats(items: PublicCredential[]) {
  return {
    states: licensedStates(items).length,
    naics: ofCategory(items, "naics").length,
    training: ofCategory(items, "training").length,
  };
}

/* ------------------------------------------------------------- Sentences -- */

/** "A", "A and B", "A, B and C" — empty parts dropped, no stray commas. */
export function joinList(parts: (string | null | undefined | false)[], conjunction = "and") {
  const clean = parts.map((part) => (part || "").trim()).filter(Boolean);
  if (clean.length <= 1) return clean[0] ?? "";
  return `${clean.slice(0, -1).join(", ")} ${conjunction} ${clean.at(-1)}`;
}

/** "(a, b)" or "" — never empty brackets. */
export const bracket = (parts: (string | null | undefined | false)[]) => {
  const inner = parts
    .map((part) => (part || "").trim())
    .filter(Boolean)
    .join(", ");
  return inner ? `(${inner})` : "";
};

const SLUG = { uei: "uei", cage: "cage-code", sam: "sam-registration" } as const;

/** The live phrases text on the site can use, as {{name}} tokens. */
export function phrases(items: PublicCredential[]): Record<string, string> {
  const live = visible(items);
  const find = (slug: string) => bySlug(live, slug);
  const uei = find(SLUG.uei);
  const cage = find(SLUG.cage);
  const sam = find(SLUG.sam);
  const ueiText = uei && shownNumber(uei) ? `UEI ${shownNumber(uei)}` : "";
  const cageText = cage && shownNumber(cage) ? `CAGE ${shownNumber(cage)}` : "";
  const samIds = sam
    ? `an active SAM.gov registration ${bracket([ueiText, cageText])}`.trim()
    : joinList([ueiText, cageText]);

  const federalOthers = ofCategory(live, "government_registration", "compliance")
    .filter((item) => !item.state.trim())
    .filter((item) => !Object.values(SLUG).includes(item.slug as never))
    .filter((item) => !/usdot|\bmc\b|motor carrier|epa/i.test(`${item.slug} ${item.name}`));
  const federal = joinList([
    samIds,
    ...federalOthers.map((item) => sentenceName(item)),
    ...ofCategory(live, "certification")
      .filter((item) => /cmmc/i.test(item.name))
      .map((item) => sentenceName(item)),
  ]);

  const licenses = ofCategory(live, "contractor_license");
  const licenseStates = licensedStates(licenses);
  const cslb = licenses.find((item) => /cslb/i.test(`${item.issuer} ${item.slug}`));
  const mbe = ofCategory(live, "certification").find((item) => /\bmbe\b/i.test(item.name));
  const cmmc = live.find((item) => /cmmc/i.test(`${item.slug} ${item.name}`));
  const classification = ofCategory(live, "business_classification")[0];
  const epa = live.find((item) => /epa/i.test(item.slug));
  const usdot = live.find((item) => /usdot/i.test(item.slug));
  const mc = live.find((item) => /^mc-|motor-carrier/i.test(item.slug));
  const coverage = ofCategory(live, "coverage").find((item) => !/bonding/i.test(item.slug));
  const bonding = ofCategory(live, "coverage").find((item) => /bonding/i.test(item.slug));
  const bondingAmount = bonding ? shownNumber(bonding) : "";
  // The record's description ("$3,000,000 per contract and … aggregate") when it
  // still matches the number; just the number if someone changed one and not the other.
  const bondingText = bondingAmount
    ? bonding?.description.includes(bondingAmount)
      ? bonding.description.trim().replace(/\.$/, "")
      : bondingAmount
    : "";
  const training = ofCategory(live, "training");
  const memberships = ofCategory(live, "membership");
  const naics = ofCategory(live, "naics");

  return {
    uei: uei ? shownNumber(uei) : "",
    cage: cage ? shownNumber(cage) : "",
    ids: joinList([ueiText, cageText]),
    sam_ids: samIds,
    sam_active: sam ? "SAM active" : "",
    cmmc: cmmc ? label(cmmc) : "",
    federal,
    training: joinList(training.map((item) => label(item))),
    training_count: training.length ? String(training.length) : "",
    memberships: joinList(memberships.map((item) => item.name)),
    license_states: joinList(licenseStates),
    license_state_count: licenseStates.length ? String(licenseStates.length) : "",
    cslb:
      cslb && shownNumber(cslb) ? `California contractor license CSLB #${shownNumber(cslb)}` : "",
    cslb_number: cslb ? shownNumber(cslb) : "",
    cslb_classes: cslb ? joinList(cslb.classifications) : "",
    mbe: mbe ? label(mbe) : "",
    mbe_name: mbe ? "NMSDC-certified Minority Business Enterprise (MBE)" : "",
    classification: classification ? classification.name : "",
    epa: epa && shownNumber(epa) ? `EPA ID ${shownNumber(epa)}` : "",
    epa_number: epa ? shownNumber(epa) : "",
    usdot: usdot && shownNumber(usdot) ? `USDOT ${shownNumber(usdot)}` : "",
    mc: mc && shownNumber(mc) ? `MC ${shownNumber(mc)}` : "",
    coverage: coverage ? coverage.name.toLowerCase() : "",
    /** The same record as written, for the start of a sentence ("Licensed, bonded and insured"). */
    coverage_label: coverage ? coverage.name : "",
    naics_count: naics.length ? String(naics.length) : "",
    naics_primary: (() => {
      const primary = naics.find((item) => /primary/i.test(item.description));
      return primary ? `NAICS ${primary.number} (${primary.name})` : "";
    })(),
    naics_list: joinList(naics.map((item) => `${item.number} (${item.name})`)),
    regulatory_ids: joinList([
      usdot && shownNumber(usdot) ? `USDOT ${shownNumber(usdot)}` : "",
      mc && shownNumber(mc) ? `MC ${shownNumber(mc)}` : "",
      epa && shownNumber(epa) ? `EPA ID ${shownNumber(epa)}` : "",
    ]),
    ...Object.fromEntries(
      naics.map((item) => [`naics:${item.number}`, `NAICS ${item.number} (${item.name})`]),
    ),
    ...Object.fromEntries(naics.map((item) => [`code:${item.number}`, item.number])),
    // The year RAS was first licensed (CSLB issue date), for "since 2010".
    bonding: bondingText,
    bonding_amount: bondingAmount,
    licensed_since: cslb?.issueDate ? cslb.issueDate.slice(0, 4) : "",
    // Any live credential by slug, e.g. {{cred:confined-space}} → "Confined Space".
    ...Object.fromEntries(live.map((item) => [`cred:${item.slug}`, label(item)])),
  };
}

/** A name that reads well mid-sentence ("PIEE Registered" → "PIEE registration"). */
export function sentenceName(item: PublicCredential) {
  return item.name.replace(/^(.+?)\s+Registered$/i, "$1 registration").trim();
}

const TOKEN = /\{\{\s*!?([a-z_]+(?::[0-9a-z_-]+)?)\s*\}\}/gi;
const REQUIRED = /\{\{\s*!([a-z_]+(?::[0-9a-z_-]+)?)\s*\}\}/gi;

/**
 * Fills {{tokens}} in site copy from live records. A sentence whose token has
 * no live value is dropped whole, so copy never shows a gap, a stray comma or
 * empty brackets. A required token ({{!name}}) with no value empties the whole
 * text (e.g. an FAQ answer that only makes sense with that credential).
 * Returns "" when nothing is left.
 */
export function fillText(text: string, values: Record<string, string>) {
  if (!text.includes("{{")) return text;
  for (const match of text.matchAll(REQUIRED))
    if (!values[(match[1] ?? "").toLowerCase()]) return "";
  // Split into sentences at closing punctuation followed by a space.
  const sentences = text.split(/(?<=[.!?])\s+/);
  return sentences
    .map((sentence) => {
      let missing = false;
      const filled = sentence.replace(TOKEN, (_, name: string) => {
        const value = values[name.toLowerCase()] ?? "";
        if (!value) missing = true;
        return value;
      });
      return missing ? "" : filled;
    })
    .filter(Boolean)
    .join(" ")
    .replace(/\s{2,}/g, " ")
    .replace(/\(\s*\)/g, "")
    .replace(/\s+([,.;])/g, "$1")
    .trim();
}

/**
 * fillText for Markdown (blog articles): fills line by line so lists, tables
 * and headings keep their structure. A line whose credential isn't live is
 * removed; `{{!token}}` removes just that line, not the whole article.
 */
export function fillMarkdown(text: string, values: Record<string, string>) {
  if (!text.includes("{{")) return text;
  return text
    .split("\n")
    .flatMap((line) => {
      if (!line.includes("{{")) return [line];
      const prefix = /^(\s*(?:[-*+] \[[ xX]\]|[-*+]|\d+\.|>|#{1,6})\s+)/.exec(line)?.[1] ?? "";
      const filled = fillText(line.slice(prefix.length), values);
      return filled ? [prefix + filled] : [];
    })
    .join("\n");
}

/* ------------------------------------------------------------- Mapping -- */

/** A database row (snake_case) → PublicCredential. */
export function fromRow(row: Record<string, unknown>): PublicCredential {
  const text = (key: string) => (typeof row[key] === "string" ? (row[key] as string) : "");
  const date = (key: string) => (typeof row[key] === "string" ? (row[key] as string) : null);
  const placements = Array.isArray(row["credential_placements"])
    ? (row["credential_placements"] as Record<string, unknown>[]).map((p) => ({
        key: String(p["placement_key"] ?? ""),
        sortOrder: Number(p["sort_order"] ?? 0),
      }))
    : [];
  return {
    id: text("id"),
    slug: text("slug"),
    category: (CATEGORIES as readonly string[]).includes(text("category"))
      ? (text("category") as Category)
      : "certification",
    name: text("name"),
    shortLabel: text("short_label"),
    issuer: text("issuer"),
    state: text("state"),
    number: text("number"),
    classifications: Array.isArray(row["classifications"])
      ? (row["classifications"] as unknown[]).map(String).filter(Boolean)
      : [],
    description: text("description"),
    issueDate: date("issue_date"),
    expirationDate: date("expiration_date"),
    icon: text("icon"),
    logoUrl: text("logo_url"),
    logoAlt: text("logo_alt"),
    verifyUrl: text("verify_url"),
    isFeatured: row["is_featured"] === true,
    showNumber: row["show_number"] !== false,
    showExpiration: row["show_expiration"] === true,
    hideWhenExpired: row["hide_when_expired"] !== false,
    sortOrder: Number(row["sort_order"] ?? 0),
    updatedAt: text("updated_at"),
    placements,
  };
}

/** An admin row (with credential_private embedded) → AdminCredential. */
export function fromAdminRow(row: Record<string, unknown>): AdminCredential {
  const privateRow = (
    Array.isArray(row["credential_private"])
      ? row["credential_private"][0]
      : row["credential_private"]
  ) as Record<string, unknown> | null | undefined;
  return {
    ...fromRow(row),
    isPublished: row["is_published"] !== false,
    deletedAt: typeof row["deleted_at"] === "string" ? row["deleted_at"] : null,
    createdAt: typeof row["created_at"] === "string" ? row["created_at"] : "",
    private: {
      verificationStatus:
        privateRow?.["verification_status"] === "needs_confirmation"
          ? "needs_confirmation"
          : "verified",
      source: String(privateRow?.["source"] ?? ""),
      lastVerifiedAt:
        typeof privateRow?.["last_verified_at"] === "string"
          ? (privateRow["last_verified_at"] as string)
          : null,
      internalNotes: String(privateRow?.["internal_notes"] ?? ""),
      documentPath: String(privateRow?.["document_path"] ?? ""),
    },
  };
}

/** CredentialInput → the credentials table's columns. */
export function toRow(input: CredentialInput) {
  const blank = (value: string) => value.trim();
  return {
    slug: input.slug.trim(),
    category: input.category,
    name: input.name.trim(),
    short_label: blank(input.shortLabel),
    issuer: blank(input.issuer),
    state: blank(input.state),
    number: blank(input.number),
    classifications: input.classifications.map((value) => value.trim()).filter(Boolean),
    description: blank(input.description),
    issue_date: input.issueDate || null,
    expiration_date: input.expirationDate || null,
    icon: blank(input.icon),
    logo_url: blank(input.logoUrl),
    logo_alt: blank(input.logoAlt),
    verify_url: blank(input.verifyUrl),
    is_featured: input.isFeatured,
    show_number: input.showNumber,
    show_expiration: input.showExpiration,
    hide_when_expired: input.hideWhenExpired,
    is_published: input.isPublished,
    sort_order: input.sortOrder,
  };
}

export const slugify = (value: string) =>
  value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);

/** Problems to warn about before saving (empty when the record is fine). */
export function validate(input: CredentialInput, others: AdminCredential[]) {
  const errors: string[] = [];
  const warnings: string[] = [];
  if (!input.name.trim()) errors.push("Add a name.");
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(input.slug))
    errors.push("The slug needs lowercase letters, numbers and dashes.");
  if (others.some((item) => item.slug === input.slug))
    errors.push("Another credential already uses this slug.");
  if (input.issueDate && !isValidDate(input.issueDate))
    errors.push("The issue date isn’t a real date.");
  if (input.expirationDate && !isValidDate(input.expirationDate))
    errors.push("The expiration date isn’t a real date.");
  if (input.issueDate && input.expirationDate && input.expirationDate < input.issueDate)
    errors.push("The expiration date is before the issue date.");
  if (input.verifyUrl && !/^https:\/\/[^\s]+$/i.test(input.verifyUrl.trim()))
    errors.push("The verify link must start with https://.");
  if (input.logoUrl && !/^(https:\/\/|\/)[^\s]*$/i.test(input.logoUrl.trim()))
    errors.push("The logo must be an uploaded image or a site path.");
  if (input.logoUrl && !input.logoAlt.trim()) warnings.push("Add alt text for the logo.");
  const norm = (value: string) => value.toLowerCase().replace(/[^a-z0-9]/g, "");
  const live = others.filter((item) => !item.deletedAt);
  if (input.number.trim()) {
    const twin = live.find(
      (item) => item.category === input.category && norm(item.number) === norm(input.number),
    );
    if (twin) warnings.push(`Possible duplicate: “${twin.name}” has the same number.`);
  }
  const sameName = live.find((item) => norm(item.name) === norm(input.name));
  if (sameName) warnings.push(`Possible duplicate: “${sameName.name}” has the same name.`);
  if (input.expirationDate && isValidDate(input.expirationDate) && isExpired(input))
    warnings.push(
      input.hideWhenExpired
        ? "This has expired, so it’s hidden from the website."
        : "This has expired but will still show on the website.",
    );
  if (input.private.verificationStatus === "needs_confirmation")
    warnings.push("Marked “needs confirmation”: it shows on the website, but confirm it soon.");
  return { errors, warnings };
}

/**
 * The identifiers that lead a summary band (UEI, CAGE, SAM.gov, MBE, CMMC…):
 * anything but licenses, training, NAICS, memberships and coverage, without a
 * state, that has a number to show or is featured. In placement order.
 */
export function leadIdentifiers(items: PublicCredential[], max = 5) {
  return items
    .filter(
      (item) =>
        !["contractor_license", "training", "naics", "membership", "coverage"].includes(
          item.category,
        ),
    )
    .filter((item) => !item.state.trim())
    .filter((item) => shownNumber(item) || item.isFeatured)
    .slice(0, max);
}

/** Label and value for an identifier cell: "CAGE · 6BTA7" or "Certification · NMSDC MBE". */
export function identifierCell(item: PublicCredential) {
  const number = shownNumber(item);
  return number
    ? { label: label(item), value: number, copy: true }
    : { label: CATEGORY_LABELS[item.category].one, value: label(item), copy: false };
}
