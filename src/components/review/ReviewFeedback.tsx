/** Every edit and note from the review, with the RAS team's replies. */
import { MessageSquarePlus } from "lucide-react";
import { useState } from "react";

import { isPending } from "@/data/site-review";
import { cn } from "@/lib/utils";
import { FeedbackCard } from "./ReviewPage";
import { useComposer } from "./ReviewParts";
import { useReview } from "./useReview";

type Filter = "open" | "resolved" | "mine" | "all";

export function ReviewFeedback({
  titleOf,
  onOpenPage,
}: {
  titleOf: (path: string) => string;
  onOpenPage: (path: string) => void;
}) {
  const { feedback, reviewer, withdraw } = useReview();
  const compose = useComposer();
  const [filter, setFilter] = useState<Filter>("open");
  const open = feedback.filter((item) => isPending(item));
  const resolved = feedback.filter((item) => !isPending(item));
  const mine = feedback.filter((item) => item.by === reviewer);
  const shown =
    filter === "open"
      ? open
      : filter === "resolved"
        ? resolved
        : filter === "mine"
          ? mine
          : feedback;

  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_1px_2px_rgb(15_23_42/0.04)] sm:p-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-2xl">
            <h1 className="font-display text-[1.75rem] font-bold uppercase leading-tight text-brand-ink sm:text-[2.1rem]">
              Edits
            </h1>
            <p className="mt-1.5 text-[0.95rem] leading-relaxed text-slate-600">
              Everything you’ve marked or noted. It goes straight to Cardinal Consulting, your web
              developer, and their replies appear here as each edit is made.
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              compose({
                path: "site",
                kind: "change",
                title: "A note about the whole website",
                placeholder: "Anything about the website as a whole…",
              })
            }
            className="inline-flex items-center gap-2 rounded-lg bg-brand px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-ink"
          >
            <MessageSquarePlus className="size-4" /> Note about the whole site
          </button>
        </div>
        <dl className="mt-5 grid grid-cols-3 gap-3 text-center sm:max-w-md">
          {[
            ["Open", open.length],
            ["Resolved", resolved.length],
            ["Total", feedback.length],
          ].map(([label, value]) => (
            <div
              key={label}
              className="rounded-xl border border-slate-200/80 bg-slate-50/60 px-3 py-3"
            >
              <dd
                className={cn(
                  "font-display text-2xl font-bold",
                  label === "Open" && Number(value)
                    ? "text-rose-700"
                    : label === "Resolved"
                      ? "text-emerald-700"
                      : "text-brand-ink",
                )}
              >
                {value}
              </dd>
              <dt className="text-[0.72rem] font-semibold uppercase tracking-[0.12em] text-slate-500">
                {label}
              </dt>
            </div>
          ))}
        </dl>
      </div>

      <div
        className="flex rounded-lg border border-slate-200 bg-white p-0.5 sm:inline-flex"
        role="group"
        aria-label="Show"
      >
        {(
          [
            ["open", `Open (${open.length})`],
            ["resolved", `Resolved (${resolved.length})`],
            ["mine", `Mine (${mine.length})`],
            ["all", "All"],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setFilter(id)}
            aria-pressed={filter === id}
            className={cn(
              "flex-1 rounded-md px-3 py-1.5 text-sm font-semibold sm:flex-none",
              filter === id ? "bg-brand-ink text-white" : "text-slate-600 hover:text-brand-ink",
            )}
          >
            {label}
          </button>
        ))}
      </div>

      {shown.length ? (
        <ul className="divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-200 bg-white">
          {shown.map((item) => (
            <FeedbackCard
              key={item.id}
              item={item}
              showPage={item.path === "site" ? "Whole website" : titleOf(item.path)}
              {...(item.path !== "site" ? { onOpenPage: () => onOpenPage(item.path) } : {})}
              canWithdraw={item.status === "open" && item.by === reviewer}
              onWithdraw={() => window.confirm("Withdraw this edit?") && withdraw(item.id)}
            />
          ))}
        </ul>
      ) : (
        <p className="rounded-2xl border border-slate-200 bg-white p-6 text-center text-sm text-slate-500">
          {filter === "open" ? "No open edits." : "Nothing here yet."}
        </p>
      )}
    </div>
  );
}
