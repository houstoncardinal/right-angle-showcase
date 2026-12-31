/**
 * Launch readiness › Image swaps: every photo the client swapped in review
 * mode on the live site ("Swap images"), shown before → after, with who did
 * it and when. Each swap is already live; keep it, restore the original, or
 * open it in /admin › Images to pick something else.
 */
import { ArrowRight, ExternalLink, ImagePlus, RotateCcw } from "lucide-react";
import { toast } from "sonner";

import { srcSetFor } from "@/data/image-catalog";
import { EMPTY_SET, imageName, kindOf, resolveImage, type ImageSet } from "@/lib/images/model";
import { cn } from "@/lib/utils";
import { useEditorName } from "./credentials-data";
import { useAdminImages, useImageActions } from "./images-data";
import { Button, Empty, Panel, timeAgo } from "./kit";

/** Client swaps still in effect, newest first. */
export function activeReviewSwaps(set: ImageSet) {
  return Object.values(set.overrides)
    .filter((override) => override.via === "review")
    .sort((a, b) => b.at.localeCompare(a.at));
}

export function useReviewSwapCount() {
  const { data } = useAdminImages();
  return activeReviewSwaps(data?.set ?? EMPTY_SET).length;
}

function Thumb({ src, muted = false }: { src: string | null; muted?: boolean }) {
  if (!src)
    return (
      <span className="grid aspect-[4/3] w-full place-items-center rounded-lg bg-slate-100 text-[0.72rem] text-slate-500">
        Hidden
      </span>
    );
  const srcSet = srcSetFor(src);
  return (
    <span className="relative block aspect-[4/3] w-full overflow-hidden rounded-lg bg-slate-100 ring-1 ring-slate-200">
      <img
        src={src}
        {...(srcSet ? { srcSet, sizes: "200px" } : {})}
        alt=""
        loading="lazy"
        className={cn(
          "absolute inset-0 size-full",
          kindOf(src) === "logo" ? "object-contain p-3" : "object-cover",
          muted && "opacity-60 grayscale",
        )}
      />
    </span>
  );
}

export function ReviewImageSwaps() {
  const { data } = useAdminImages();
  const [actor] = useEditorName();
  const actions = useImageActions(actor);
  const set = data?.set ?? EMPTY_SET;
  const usage = data?.usage;
  const active = activeReviewSwaps(set);
  const past = set.history.filter(
    (change) => change.via === "review" && !active.some((swap) => swap.at === change.at),
  );

  const restore = (src: string) =>
    actions.restore.mutate(src, {
      onSuccess: () =>
        toast.success("Original restored", { description: "Live on the website now." }),
      onError: (error) => toast.error(error.message),
    });

  return (
    <Panel
      fill
      title="Image swaps"
      subtitle="Photos your client swapped with “Swap images” in review mode. Each one is already live on the website."
      action={
        <a
          href="/?review&swap"
          target="_blank"
          rel="noreferrer"
          className="inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-[0.8rem] font-medium text-brand hover:bg-brand/5"
        >
          <ExternalLink className="size-3.5" /> Try it on the site
        </a>
      }
    >
      {active.length === 0 && past.length === 0 ? (
        <Empty title="No photos swapped yet" icon={<ImagePlus className="size-5" />}>
          In review mode, your client can click any photo on the live site and pick a better one.
          Each swap shows here.
        </Empty>
      ) : (
        <div className="space-y-6">
          {active.length ? (
            <ul className="grid gap-3 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
              {active.map((swap) => {
                const shown = resolveImage(set.overrides, swap.src).src;
                const pages = new Set((usage?.uses[swap.src] ?? []).map((use) => use.page));
                return (
                  <li
                    key={swap.src}
                    className="rounded-2xl bg-white p-3 shadow-[0_1px_2px_rgb(13_24_48/0.05)] ring-1 ring-slate-200/80"
                  >
                    <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2">
                      <Thumb src={swap.src} muted />
                      <ArrowRight className="size-4 text-brand" aria-hidden="true" />
                      <Thumb src={shown} />
                    </div>
                    <p className="mt-2.5 truncate text-[0.84rem] font-medium text-slate-800">
                      {shown
                        ? `${imageName(swap.src)} → ${imageName(shown)}`
                        : `Hid ${imageName(swap.src)}`}
                    </p>
                    <p className="text-[0.74rem] text-slate-500">
                      {swap.by} · {timeAgo(swap.at)}
                      {pages.size
                        ? ` · ${pages.has("*") ? "every page" : `${pages.size} ${pages.size === 1 ? "page" : "pages"}`}`
                        : ""}
                    </p>
                    <div className="mt-2.5 flex gap-2">
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => restore(swap.src)}
                        disabled={actions.restore.isPending}
                      >
                        <RotateCcw className="size-3.5" /> Restore original
                      </Button>
                      <a
                        href="/admin/images"
                        className="inline-flex items-center rounded-xl px-3 py-1.5 text-[0.8rem] font-medium text-brand hover:bg-brand/5"
                      >
                        Open in Images
                      </a>
                    </div>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="rounded-xl bg-slate-50 px-4 py-3 text-[0.84rem] text-slate-600">
              No client swaps are live right now. Every photo they changed has been put back or
              replaced since.
            </p>
          )}
          {past.length ? (
            <section>
              <h3 className="mb-2 text-[0.8rem] font-semibold text-slate-700">Earlier changes</h3>
              <ol className="space-y-1.5">
                {past.slice(0, 40).map((change) => (
                  <li key={change.at} className="flex gap-3 text-[0.8rem] text-slate-600">
                    <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-slate-300" />
                    <span className="min-w-0">
                      {change.summary}
                      <span className="text-slate-400">
                        {" "}
                        · {change.by} · {timeAgo(change.at)}
                      </span>
                    </span>
                  </li>
                ))}
              </ol>
            </section>
          ) : null}
        </div>
      )}
    </Panel>
  );
}
