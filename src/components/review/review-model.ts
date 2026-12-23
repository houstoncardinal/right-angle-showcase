/** Progress of the client website review: pages decided, and edits raised and resolved. */
import type { ReviewDecisions, ReviewFeedback } from "@/data/site-review";
import { isPending } from "@/data/site-review";

export type Progress = {
  /** Share of pages approved (0–100). */
  percent: number;
  pages: { total: number; approved: number; changes: number; todo: number };
  edits: { open: number; resolved: number; total: number };
};

export function progressOf(
  pages: string[],
  decisions: ReviewDecisions,
  feedback: ReviewFeedback[],
): Progress {
  const approved = pages.filter((path) => decisions.pages[path]?.status === "approved").length;
  const changes = pages.filter((path) => decisions.pages[path]?.status === "changes").length;
  const open = feedback.filter((item) => isPending(item)).length;
  return {
    percent: pages.length ? Math.round((approved / pages.length) * 100) : 0,
    pages: { total: pages.length, approved, changes, todo: pages.length - approved - changes },
    edits: { open, resolved: feedback.length - open, total: feedback.length },
  };
}
