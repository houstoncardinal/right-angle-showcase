import { ChessKnight, Hammer, HardHat, Leaf, Plus, Shield, UsersRound, Wrench } from "lucide-react";
import type { ReactNode } from "react";

import { divisions, type DivisionPath } from "@/data/site";
import { cn } from "@/lib/utils";

/**
 * The six RAS divisions as landing-page pillars: title, two-line tagline and
 * the landing-page icon. Copy comes from the division data.
 */
export type Pillar = {
  title: string;
  lines: [string, string];
  overview: string;
  path: DivisionPath;
  icon: (props: { className?: string }) => ReactNode;
};
const two = {
  strokeWidth: 1.6,
  fill: "var(--mist-soft)",
  "aria-hidden": true,
} as const;

function SafetyIcon({ className }: { className?: string }) {
  return (
    <span className={cn("relative inline-grid place-items-center", className)}>
      <Shield className="size-full text-brand" {...two} />
      <Plus className="absolute size-[46%] text-safety-red" strokeWidth={3.2} aria-hidden />
    </span>
  );
}

function ToolsIcon({ className }: { className?: string }) {
  return (
    <span className={cn("relative inline-block", className)}>
      <Hammer className="absolute inset-0 size-full -scale-x-100 text-brand" {...two} />
      <Wrench className="absolute inset-0 size-full text-brand" strokeWidth={1.6} aria-hidden />
    </span>
  );
}

export const pillarIcons: Record<string, Pillar["icon"]> = {
  safety: SafetyIcon,
  services: ToolsIcon,
  specialty: ({ className }) => <HardHat className={cn("text-brand", className)} {...two} />,
  strategic: ({ className }) => <ChessKnight className={cn("text-brand", className)} {...two} />,
  support: ({ className }) => <UsersRound className={cn("text-brand", className)} {...two} />,
  sustainables: ({ className }) => <Leaf className={cn("text-brand", className)} {...two} />,
};

export const pillars: Pillar[] = divisions.map((division) => ({
  title: division.title,
  lines: division.lines,
  overview: division.overview,
  path: division.path,
  icon: pillarIcons[division.slug] ?? SafetyIcon,
}));
