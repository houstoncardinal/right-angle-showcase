/**
 * Small helpers shared by the Leads screen, the pipeline board and the
 * Command center (kept out of the component files for fast refresh).
 */
import type { Submission } from "@/data/admin";
import type { LeadStage } from "@/data/leads";
import type { PillTone } from "./kit";

export const stageTone: Record<LeadStage, PillTone> = {
  new: "blue",
  contacted: "amber",
  quoted: "brand",
  won: "green",
  lost: "slate",
};

/** One colour per stage for dots and column marks (text never wears it). */
export const STAGE_COLOR: Record<LeadStage, string> = {
  new: "#3f5c9e",
  contacted: "#14a08f",
  quoted: "#b5822f",
  won: "#0f9f4f",
  lost: "#9aa3bb",
};

export const leadName = (item: Submission) =>
  `${item.fields.firstName} ${item.fields.lastName}`.trim() || item.fields.business || "No name";

/** "$48,250", "48k", "1.2m" → dollars; null when empty; NaN when unreadable. */
export function parseMoney(text: string): number | null {
  const cleaned = text.replace(/[$,\s]/g, "");
  if (!cleaned) return null;
  const match = /^(\d+(?:\.\d+)?)([kKmM]?)$/.exec(cleaned);
  if (!match) return Number.NaN;
  const unit = match[2]?.toLowerCase();
  return Math.round(Number(match[1]) * (unit === "k" ? 1e3 : unit === "m" ? 1e6 : 1));
}
