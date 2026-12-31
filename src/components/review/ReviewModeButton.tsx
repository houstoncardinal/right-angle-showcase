/**
 * Review mode on the public site: a small "Suggest edits" tab on the right
 * edge of the screen. Turning it on loads the edit tools (mark an area, flag or approve
 * the page) over the live site; everything lands in /admin › Launch readiness.
 *
 * The button shows while review mode is switched on in admin (pre-launch), or
 * for anyone who has opened the review link. It never shows inside the
 * /site-review preview frame.
 */
import { useQuery } from "@tanstack/react-query";
import { PenLine, X } from "lucide-react";
import { Suspense, lazy, useEffect, useState, useSyncExternalStore } from "react";

import { getPublicSettings } from "@/lib/admin-api";
import { cn } from "@/lib/utils";

const ACCESS_KEY = "ras-review-access";
const ON_KEY = "ras-edit-mode";

/* -------------------------------------------------------------- State -- */

let on = false;
const listeners = new Set<() => void>();
const editMode = {
  get: () => on,
  set(next: boolean) {
    on = next;
    try {
      if (next) sessionStorage.setItem(ON_KEY, "1");
      else sessionStorage.removeItem(ON_KEY);
    } catch {
      /* storage blocked */
    }
    listeners.forEach((listener) => listener());
  },
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
};

export const useEditMode = () =>
  useSyncExternalStore(editMode.subscribe, editMode.get, () => false);
export const setEditMode = (next: boolean) => editMode.set(next);

/** Remember that this browser has the review link (called by /site-review). */
export function grantReviewAccess() {
  try {
    localStorage.setItem(ACCESS_KEY, "1");
  } catch {
    /* storage blocked */
  }
}

/** Whether to offer review mode in this browser. */
export function useReviewModeAvailable() {
  const { data } = useQuery({
    queryKey: ["public-settings"],
    queryFn: () => getPublicSettings(),
    staleTime: 60_000,
  });
  const [local, setLocal] = useState({ access: false, framed: true });
  useEffect(() => {
    let access = false;
    try {
      if (new URLSearchParams(window.location.search).has("review")) grantReviewAccess();
      access = localStorage.getItem(ACCESS_KEY) === "1";
    } catch {
      /* storage blocked */
    }
    setLocal({ access, framed: window.self !== window.top });
  }, []);
  if (local.framed) return false;
  return Boolean(data?.reviewMode) || local.access;
}

/* ------------------------------------------------------------- Button -- */

/**
 * A small tab tucked against the right edge of the screen, just under the
 * header: deliberately quiet so it doesn't read as part of the site's own
 * navigation. It widens on hover or focus to say what it does.
 */
export function ReviewModeButton({ className }: { className?: string }) {
  const active = useEditMode();
  return (
    <button
      type="button"
      data-review-skip
      onClick={() => setEditMode(!active)}
      aria-pressed={active}
      aria-label={active ? "Leave review mode" : "Suggest edits to this page"}
      title={active ? "Leave review mode" : "Suggest edits"}
      className={cn(
        "group fixed right-0 top-[calc(var(--header-h,7.5rem)+4.5rem)] z-[60] flex h-7 items-center gap-1.5 rounded-l-md pl-2 pr-1.5 text-[0.68rem] font-medium tracking-wide shadow-[0_4px_14px_-6px_rgb(10_24_48/0.55)] ring-1 ring-inset ring-white/10 backdrop-blur transition-[background-color,padding] duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand print:hidden",
        active
          ? "bg-brand text-white"
          : "bg-navy-deep/75 text-white/85 hover:bg-navy-deep hover:text-white",
        className,
      )}
    >
      <PenLine className="size-3.5 shrink-0" strokeWidth={2.2} aria-hidden="true" />
      <span
        className={cn(
          "overflow-hidden whitespace-nowrap transition-[max-width,opacity] duration-200",
          active
            ? "max-w-24 opacity-100"
            : "max-w-0 opacity-0 group-hover:max-w-24 group-hover:opacity-100 group-focus-visible:max-w-24 group-focus-visible:opacity-100",
        )}
      >
        {active ? "Editing" : "Suggest edits"}
      </span>
      {active ? <X className="size-3 shrink-0 opacity-80" aria-hidden="true" /> : null}
    </button>
  );
}

/* --------------------------------------------------------------- Host -- */

const SiteEditMode = lazy(() => import("./SiteEditMode"));

/** Mounted once (by the header): the edit tab, plus the edit tools while review mode is on. */
export function ReviewModeHost() {
  const available = useReviewModeAvailable();
  const active = useEditMode();
  useEffect(() => {
    try {
      // A link to a specific edit (?review&edit=12) or to swapping photos (?review&swap) opens review mode.
      const search = new URLSearchParams(window.location.search);
      const linked = search.has("edit") || search.has("swap");
      if (linked || sessionStorage.getItem(ON_KEY) === "1") editMode.set(true);
    } catch {
      /* storage blocked */
    }
  }, []);
  if (!available) return null;
  return (
    <>
      <ReviewModeButton />
      {active ? (
        <Suspense fallback={null}>
          <SiteEditMode onExit={() => setEditMode(false)} />
        </Suspense>
      ) : null}
    </>
  );
}
