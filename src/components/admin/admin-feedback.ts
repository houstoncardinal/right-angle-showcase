/** Small behaviours shared by admin dialogs and background saves. */
import { toast } from "sonner";

/**
 * Background saves show the change at once; when one fails the change is
 * undone, so say so instead of letting it vanish without a word.
 */
export function saveFailed(error?: unknown) {
  // Network failures say nothing useful; a server message (e.g. a validation rule) does.
  const message = error instanceof Error ? error.message : "";
  const detail = message && !/fetch|network|load failed/i.test(message) ? ` (${message})` : "";
  toast.error("Couldn’t save that change, so it was undone.", {
    id: "admin-save-failed",
    description: `Check the connection and try again${detail}.`,
  });
}

/** Keeps Tab and Shift+Tab inside a dialog, the way a modal should behave. */
export function trapTab(event: KeyboardEvent, container: HTMLElement | null) {
  if (event.key !== "Tab" || !container) return;
  const focusable = [
    ...container.querySelectorAll<HTMLElement>(
      'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
    ),
  ].filter((element) => element.offsetParent !== null || element === document.activeElement);
  if (!focusable.length) return;
  const first = focusable[0]!;
  const last = focusable[focusable.length - 1]!;
  const active = document.activeElement;
  if (event.shiftKey && (active === first || !container.contains(active))) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && (active === last || !container.contains(active))) {
    event.preventDefault();
    first.focus();
  }
}
