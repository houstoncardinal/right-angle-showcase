/**
 * Data hooks and helpers for /admin › Credentials. Every change returns a
 * "live check": the server reads the record back the way a visitor would, so
 * the screen can say "Live on website" (or offer Retry) honestly.
 */
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useState } from "react";

import { FORMULA } from "@/data/admin";

import {
  checkCredentialsLive,
  deleteCredentialsForever,
  getCredentialsAdmin,
  patchCredentials,
  reorderCredentials,
  restoreCredentialVersion,
  saveCredential,
} from "@/lib/credentials/api";
import {
  CATEGORY_LABELS,
  PLACEMENTS,
  defaultPlacements,
  expiryLevel,
  formatDate,
  daysUntil,
  isExpired,
  isLive,
  todayPacific,
  type AdminCredential,
  type Category,
  type CredentialInput,
} from "@/lib/credentials/model";

export const ADMIN_KEY = ["admin-credentials"] as const;
const PUBLIC_KEY = ["public-credentials"] as const;

export type AdminData = Awaited<ReturnType<typeof getCredentialsAdmin>>;
export type LiveResult = {
  checkedAt: string;
  results: { id: string; ok: boolean; error?: string }[];
};

export function useAdminCredentials() {
  return useQuery({
    queryKey: ADMIN_KEY,
    queryFn: () => getCredentialsAdmin(),
    refetchInterval: 30_000,
  });
}

/* ------------------------------------------------------------ Editor name -- */

const NAME_KEY = "ras-admin-name";

/** Who is making changes (shown in each credential's history). */
export function useEditorName() {
  const [name, setName] = useState("Admin");
  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(NAME_KEY);
      if (saved) setName(saved);
    } catch {
      /* private mode */
    }
  }, []);
  const update = useCallback((value: string) => {
    setName(value);
    try {
      window.localStorage.setItem(NAME_KEY, value);
    } catch {
      /* private mode */
    }
  }, []);
  return [name, update] as const;
}

/* ------------------------------------------------------------ Live status -- */

export type LiveStatus =
  | { state: "checking"; ids: string[] }
  | { state: "ok"; ids: string[]; at: string }
  | { state: "error"; ids: string[]; message: string };

export function summarizeLive(live: LiveResult): LiveStatus {
  const ids = live.results.map((result) => result.id);
  const failed = live.results.filter((result) => !result.ok);
  if (!failed.length) return { state: "ok", ids, at: live.checkedAt };
  return {
    state: "error",
    ids,
    message:
      failed[0]?.error ??
      (failed.length === 1
        ? "The website doesn’t show this change yet."
        : `The website doesn’t show ${failed.length} of these changes yet.`),
  };
}

/* -------------------------------------------------------------- Mutations -- */

function useRefresh() {
  const client = useQueryClient();
  return async (items?: AdminCredential[]) => {
    if (items?.length) {
      client.setQueryData<AdminData>(ADMIN_KEY, (current) =>
        current
          ? {
              ...current,
              items: [
                ...current.items.map((item) => items.find((next) => next.id === item.id) ?? item),
                ...items.filter((next) => !current.items.some((item) => item.id === next.id)),
              ],
            }
          : current,
      );
    }
    await Promise.all([
      client.invalidateQueries({ queryKey: ADMIN_KEY }),
      client.invalidateQueries({ queryKey: PUBLIC_KEY }),
    ]);
  };
}

export function useCredentialActions(actor: string) {
  const refresh = useRefresh();
  const client = useQueryClient();

  const save = useMutation({
    mutationFn: (vars: { id?: string; input: CredentialInput; expectedUpdatedAt?: string }) =>
      saveCredential({
        data: {
          ...(vars.id ? { id: vars.id } : {}),
          ...(vars.expectedUpdatedAt ? { expectedUpdatedAt: vars.expectedUpdatedAt } : {}),
          actor,
          input: vars.input,
        },
      }),
    onSuccess: (result) => refresh([result.item]),
  });

  const patch = useMutation({
    mutationFn: (vars: {
      ids: string[];
      patch: {
        isPublished?: boolean;
        isFeatured?: boolean;
        trashed?: boolean;
        addPlacement?: string;
        removePlacement?: string;
      };
    }) => patchCredentials({ data: { ...vars, actor } }),
    onMutate: async (vars) => {
      await client.cancelQueries({ queryKey: ADMIN_KEY });
      const previous = client.getQueryData<AdminData>(ADMIN_KEY);
      if (previous) {
        const now = new Date().toISOString();
        client.setQueryData<AdminData>(ADMIN_KEY, {
          ...previous,
          items: previous.items.map((item) => {
            if (!vars.ids.includes(item.id)) return item;
            const next = { ...item };
            if (vars.patch.isPublished !== undefined) next.isPublished = vars.patch.isPublished;
            if (vars.patch.isFeatured !== undefined) next.isFeatured = vars.patch.isFeatured;
            if (vars.patch.trashed !== undefined) next.deletedAt = vars.patch.trashed ? now : null;
            return next;
          }),
        });
      }
      return { previous };
    },
    onError: (_error, _vars, context) => {
      if (context?.previous) client.setQueryData(ADMIN_KEY, context.previous);
    },
    onSuccess: (result) => refresh(result.items),
  });

  const reorder = useMutation({
    mutationFn: (vars: { ids: string[]; placement?: string }) =>
      reorderCredentials({
        data: { ids: vars.ids, actor, ...(vars.placement ? { placement: vars.placement } : {}) },
      }),
    onMutate: async (vars) => {
      await client.cancelQueries({ queryKey: ADMIN_KEY });
      const previous = client.getQueryData<AdminData>(ADMIN_KEY);
      if (previous) {
        client.setQueryData<AdminData>(ADMIN_KEY, {
          ...previous,
          items: previous.items.map((item) => {
            const index = vars.ids.indexOf(item.id);
            if (index < 0) return item;
            const sortOrder = (index + 1) * 10;
            return vars.placement
              ? {
                  ...item,
                  placements: item.placements.map((p) =>
                    p.key === vars.placement ? { ...p, sortOrder } : p,
                  ),
                }
              : { ...item, sortOrder };
          }),
        });
      }
      return { previous };
    },
    onError: (_error, _vars, context) => {
      if (context?.previous) client.setQueryData(ADMIN_KEY, context.previous);
    },
    onSettled: () => refresh(),
  });

  const removeForever = useMutation({
    mutationFn: (ids: string[]) => deleteCredentialsForever({ data: { ids, actor } }),
    onSettled: () => refresh(),
  });

  const restoreVersion = useMutation({
    mutationFn: (vars: { entryId: number; side: "before" | "after" }) =>
      restoreCredentialVersion({ data: { ...vars, actor } }),
    onSuccess: (result) => refresh([result.item]),
  });

  const check = useMutation({
    mutationFn: (ids: string[]) => checkCredentialsLive({ data: { ids } }),
  });

  return { save, patch, reorder, removeForever, restoreVersion, check };
}

/* ---------------------------------------------------------------- Helpers -- */

export function blankInput(category: Category = "certification", sortOrder = 0): CredentialInput {
  return {
    slug: "",
    category,
    name: "",
    shortLabel: "",
    issuer: "",
    state: "",
    number: "",
    classifications: [],
    description: "",
    issueDate: null,
    expirationDate: null,
    icon: "",
    logoUrl: "",
    logoAlt: "",
    verifyUrl: "",
    isFeatured: false,
    showNumber: true,
    showExpiration: false,
    hideWhenExpired: true,
    isPublished: true,
    sortOrder,
    placements: defaultPlacements(category),
    private: {
      verificationStatus: "needs_confirmation",
      source: "",
      lastVerifiedAt: null,
      internalNotes: "",
      documentPath: "",
    },
  };
}

export function toInput(item: AdminCredential): CredentialInput {
  const {
    id: _id,
    createdAt: _created,
    updatedAt: _updated,
    deletedAt: _deleted,
    placements,
    ...rest
  } = item;
  return { ...rest, placements: placements.map((p) => p.key) };
}

export type Status = "live" | "unpublished" | "expired-hidden" | "trash";

export function statusOf(item: AdminCredential, today = todayPacific()): Status {
  if (item.deletedAt) return "trash";
  if (!item.isPublished) return "unpublished";
  if (item.hideWhenExpired && isExpired(item, today)) return "expired-hidden";
  return isLive(item, today) ? "live" : "unpublished";
}

export const STATUS_TEXT: Record<Status, string> = {
  live: "Live",
  unpublished: "Hidden (unpublished)",
  "expired-hidden": "Hidden (expired)",
  trash: "In Trash",
};

/** "Expires in 45 days", "Expires today", "Expired Apr 2, 2026" (always text, never color alone). */
export function expiryText(item: { expirationDate: string | null }, today = todayPacific()) {
  if (!item.expirationDate) return "";
  const days = daysUntil(item.expirationDate, today);
  if (days < 0) return `Expired ${formatDate(item.expirationDate, "short")}`;
  if (days === 0) return "Expires today";
  if (days <= 90) return `Expires in ${days} day${days === 1 ? "" : "s"}`;
  return `Expires ${formatDate(item.expirationDate, "short")}`;
}

export const EXPIRY_TONE: Record<ReturnType<typeof expiryLevel>, string> = {
  none: "text-slate-400",
  ok: "text-slate-600",
  d90: "bg-amber-50 text-amber-800 ring-1 ring-inset ring-amber-200",
  d60: "bg-orange-50 text-orange-800 ring-1 ring-inset ring-orange-200",
  d30: "bg-rose-50 text-rose-700 ring-1 ring-inset ring-rose-200",
  expired: "bg-rose-600 text-white",
};

export const placementLabel = (key: string) =>
  PLACEMENTS.find((placement) => placement.key === key)?.label ?? key;

// Text a spreadsheet would run as a formula gets an apostrophe first (see csvEscape).
const csvCell = (value: string) =>
  `"${(FORMULA.test(value) ? `'${value}` : value).replaceAll('"', '""')}"`;

/** A spreadsheet of the given credentials (opens in Excel / Google Sheets). */
export function toCsv(items: AdminCredential[]) {
  const today = todayPacific();
  const header = [
    "Name",
    "Short label",
    "Category",
    "Issuer",
    "State",
    "Number",
    "Classifications",
    "Issue date",
    "Expiration date",
    "Expiration status",
    "Website status",
    "Verification",
    "Featured",
    "Placements",
    "Verify link",
    "Source",
    "Internal notes",
    "Slug",
    "Last updated",
  ];
  const rows = items.map((item) => [
    item.name,
    item.shortLabel,
    CATEGORY_LABELS[item.category].one,
    item.issuer,
    item.state,
    item.number,
    item.classifications.join("; "),
    item.issueDate ?? "",
    item.expirationDate ?? "",
    expiryText(item, today),
    STATUS_TEXT[statusOf(item, today)],
    item.private.verificationStatus === "verified" ? "Verified" : "Needs confirmation",
    item.isFeatured ? "Yes" : "No",
    item.placements.map((p) => placementLabel(p.key)).join("; "),
    item.verifyUrl,
    item.private.source,
    item.private.internalNotes,
    item.slug,
    item.updatedAt,
  ]);
  return [header, ...rows]
    .map((row) => row.map((cell) => csvCell(String(cell ?? ""))).join(","))
    .join("\r\n");
}

export function downloadCsv(items: AdminCredential[], name = "ras-credentials") {
  const blob = new Blob([`\ufeff${toCsv(items)}`], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `${name}-${todayPacific()}.csv`;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Server errors meant for people start with "RAS: "; show those, not stack traces. */
/** Save errors that retrying won't fix; anything else (network or database blips) is retried. */
export function isFinalError(message: string) {
  return /someone else changed|no longer exists|already uses this slug|isn’t configured|too large|not allowed|invalid/i.test(
    message,
  );
}

export function errorText(error: unknown) {
  const message = error instanceof Error ? error.message : String(error ?? "");
  const visible = message.match(/RAS: (.*)$/s)?.[1];
  if (visible) return visible;
  // The browser's own wording when the request never reached the server.
  if (/failed to fetch|networkerror|load failed|network request failed/i.test(message))
    return "Couldn’t reach the server. Check the internet connection.";
  return message ? message.slice(0, 200) : "Something went wrong. Please try again.";
}

/* ------------------------------------------------------- Simple manager -- */

/** Plain-language type names for the people managing credentials. */
export const TYPE_LABELS: Record<Category, string> = {
  contractor_license: "Contractor license",
  government_registration: "Government registration or ID",
  certification: "Certification",
  compliance: "Compliance",
  training: "Safety training",
  membership: "Membership",
  business_classification: "Business type",
  naics: "NAICS code",
  coverage: "Bonding and insurance",
};

/** How the list is grouped, in order. */
export const GROUPS: { title: string; categories: Category[] }[] = [
  { title: "Contractor licenses", categories: ["contractor_license"] },
  { title: "Government registrations and IDs", categories: ["government_registration"] },
  { title: "Certifications and compliance", categories: ["certification", "compliance"] },
  { title: "Safety training", categories: ["training"] },
  { title: "Memberships", categories: ["membership"] },
  { title: "NAICS codes", categories: ["naics"] },
  {
    title: "Business type, bonding and insurance",
    categories: ["business_classification", "coverage"],
  },
];

/** What the number field is called for each type. */
export const NUMBER_LABEL: Record<Category, string> = {
  contractor_license: "License number",
  government_registration: "Number",
  certification: "Certificate number",
  compliance: "Number",
  training: "Number",
  membership: "Member number",
  business_classification: "Number",
  naics: "Code",
  coverage: "Number",
};

export type Alerts = {
  expired: AdminCredential[];
  expiring: AdminCredential[];
  unchecked: AdminCredential[];
};

/** Credentials that need someone's attention (not counting removed ones). */
export function credentialAlerts(items: AdminCredential[], today = todayPacific()): Alerts {
  const active = items.filter((item) => !item.deletedAt);
  const byDate = (a: AdminCredential, b: AdminCredential) =>
    (a.expirationDate ?? "").localeCompare(b.expirationDate ?? "");
  return {
    expired: active.filter((item) => isExpired(item, today)).sort(byDate),
    expiring: active
      .filter((item) => {
        if (!item.expirationDate || isExpired(item, today)) return false;
        return daysUntil(item.expirationDate, today) <= 90;
      })
      .sort(byDate),
    unchecked: active.filter(
      (item) => item.isPublished && item.private.verificationStatus === "needs_confirmation",
    ),
  };
}

/** Is it on the website right now, and if not, why not (in plain words)? */
export function websiteState(item: AdminCredential, today = todayPacific()) {
  if (item.deletedAt) return { showing: false, reason: "Removed" };
  if (!item.isPublished) return { showing: false, reason: "Hidden" };
  if (item.hideWhenExpired && isExpired(item, today))
    return { showing: false, reason: "Hidden automatically: expired" };
  return { showing: true, reason: "Showing on website" };
}
