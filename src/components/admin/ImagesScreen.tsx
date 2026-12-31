/**
 * /admin › Images: every image on the website, where each one appears, and
 * a way to take one off the site.
 *
 * Removing a photo swaps in a replacement everywhere it appears: the best
 * match (same subject, same shape, not already on those pages) with one
 * click, or one you choose or upload. Partner and community logos can be
 * hidden. Every change is live on the website within seconds and can be
 * undone or restored at any time.
 */
import {
  ArrowRight,
  Check,
  ExternalLink,
  Eye,
  EyeOff,
  History,
  ImageOff,
  Images,
  Layers,
  ImagePlus,
  Loader2,
  Lock,
  MapPin,
  Pencil,
  Trash2,
  UserRound,
  RefreshCw,
  RotateCcw,
  Search,
  Sparkles,
  Upload,
  X,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { toast } from "sonner";

import { communityPartners, supplierPartners } from "@/data/content";
import { IMAGE_ALT, srcSetFor } from "@/data/image-catalog";
import { photoPool, suggestReplacements, type Suggestion } from "@/lib/images/match";
import {
  EMPTY_SET,
  EMPTY_USAGE,
  IMAGE_LIBRARY,
  KIND_LABEL,
  LOCKED_REASON,
  actionFor,
  describe,
  imageName,
  kindOf,
  libraryImage,
  resolveImage,
  shapeOf,
  type ImageKind,
  type ImageOverride,
  type ImageSet,
  type ImageUse,
  type UsageReport,
} from "@/lib/images/model";
import { cn } from "@/lib/utils";
import { prepareImage, useUploadImage } from "./blog-data";
import { useEditorName } from "./credentials-data";
import {
  useAdminImages,
  useImageActions,
  useImageScan,
  useUploadPhotos,
  type ReplaceInput,
} from "./images-data";
import {
  Button,
  Drawer,
  DrawerFooter,
  Empty,
  PageHeader,
  Panel,
  Screen,
  Segmented,
  inputClass,
  timeAgo,
} from "./kit";

/* ------------------------------------------------------------------ Data -- */

type Upload = {
  id: string;
  uploadedAt: string;
  src: string;
  alt: string;
  width: number;
  height: number;
  bytes: number;
  name: string;
};

type Item = {
  src: string;
  kind: ImageKind;
  name: string;
  alt: string;
  width: number;
  height: number;
  bytes: number;
  uses: ImageUse[];
  /** Pages it appears on ("*" = every page). */
  pages: Set<string>;
  override: ImageOverride | undefined;
  /** What visitors see in its place (null: hidden). */
  shown: string | null;
  /** Images it is standing in for. */
  standsIn: string[];
  /** An uploaded photo still waiting for its description. */
  needsAlt: boolean;
  uploadedAt?: string | undefined;
};

type Status = "all" | "live" | "changed" | "unused";
type KindFilter = "all" | "photo" | "logo" | "icon" | "badge";

/** Partner and community logos go by the organisation's name. */
const LOGO_NAMES = new Map<string, string>(
  [...communityPartners, ...supplierPartners].map((logo) => [logo.image, logo.name]),
);

const KIND_SINGULAR: Record<ImageKind, string> = {
  photo: "Photo",
  logo: "Logo",
  icon: "Icon",
  badge: "Credential badge",
  brand: "RAS brand",
  upload: "Uploaded image",
  other: "Image",
};

const KIND_ORDER: ImageKind[] = ["upload", "photo", "logo", "icon", "badge", "brand", "other"];
const SCAN_EVERY_MS = 24 * 60 * 60 * 1000;

function buildItems(set: ImageSet, usage: UsageReport, uploads: Upload[]): Item[] {
  const sources = new Set<string>(IMAGE_LIBRARY.map((image) => image.src));
  for (const src of Object.keys(usage.uses)) sources.add(src);
  for (const upload of uploads) sources.add(upload.src);
  const standsIn = new Map<string, string[]>();
  for (const src of Object.keys(set.overrides)) {
    const shown = resolveImage(set.overrides, src).src;
    if (shown) standsIn.set(shown, [...(standsIn.get(shown) ?? []), src]);
  }
  return [...sources].map((src) => {
    const file = libraryImage(src);
    const upload = uploads.find((item) => item.src === src);
    const uses = usage.uses[src] ?? [];
    return {
      src,
      kind: kindOf(src),
      name: LOGO_NAMES.get(src) ?? (upload?.name ? imageName(upload.name) : imageName(src)),
      alt:
        actionFor(kindOf(src)) === "replace"
          ? describe(set, src, upload?.alt)
          : (IMAGE_ALT[src] ?? ""),
      width: file?.width ?? upload?.width ?? 0,
      height: file?.height ?? upload?.height ?? 0,
      bytes: file?.bytes ?? upload?.bytes ?? 0,
      uses,
      pages: new Set(uses.map((use) => use.page)),
      override: set.overrides[src],
      shown: resolveImage(set.overrides, src).src,
      standsIn: standsIn.get(src) ?? [],
      needsAlt: Boolean(upload) && !upload?.alt && !set.alts?.[src],
      uploadedAt: upload?.uploadedAt,
    };
  });
}

const onSite = (item: Item) => item.pages.size > 0 || item.standsIn.length > 0;

const kindGroup = (kind: ImageKind): KindFilter =>
  kind === "upload"
    ? "photo"
    : kind === "photo" || kind === "logo" || kind === "badge"
      ? kind
      : "icon";

const pagesText = (item: Item) => {
  if (item.pages.has("*")) return "Every page";
  const count = item.pages.size;
  return count ? `${count} ${count === 1 ? "page" : "pages"}` : "";
};

const bytesText = (bytes: number) =>
  bytes >= 1_000_000
    ? `${(bytes / 1_000_000).toFixed(1)} MB`
    : bytes
      ? `${Math.max(1, Math.round(bytes / 1000))} KB`
      : "";

/** Light marks (white logos and icons) need a dark stage to be seen. */
const isLightMark = (src: string) => /(-light|white)\.(svg|png)$/i.test(src);

/* ---------------------------------------------------------------- Screen -- */

export function ImagesScreen() {
  const { data, isLoading } = useAdminImages();
  const [actor] = useEditorName();
  const scan = useImageScan(actor);
  const set = data?.set ?? EMPTY_SET;
  const usage = data?.usage ?? EMPTY_USAGE;
  const uploads = useMemo(() => data?.uploads ?? [], [data?.uploads]);

  const items = useMemo(() => buildItems(set, usage, uploads), [set, usage, uploads]);
  const bySrc = useMemo(() => new Map(items.map((item) => [item.src, item])), [items]);

  const [status, setStatus] = useState<Status>("all");
  const [kind, setKind] = useState<KindFilter>("all");
  const [page, setPage] = useState("");
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const upload = useUploadPhotos();

  /** Adds photos to the library; a single photo opens so it can be described and placed. */
  const addPhotos = (list: FileList | File[] | null) => {
    const files = [...(list ?? [])].filter(
      (file) => file.type.startsWith("image/") || /\.(heic|heif)$/i.test(file.name),
    );
    if (!files.length) return;
    const id = toast.loading(
      files.length === 1 ? "Adding the photo…" : `Adding ${files.length} photos…`,
    );
    upload.mutate(
      { files },
      {
        onSuccess: ({ saved, failed }) => {
          if (saved.length)
            toast.success(saved.length === 1 ? "Photo added" : `${saved.length} photos added`, {
              id,
              description: failed.length
                ? `${failed.length} couldn’t be added (use JPG, PNG, WebP or iPhone photos under 8 MB).`
                : "Describe it, then put it on any page.",
              action: { label: "Open", onClick: () => setSelected(saved[0]!.src) },
            });
          else
            toast.error("Those files couldn’t be added", {
              id,
              description: "Use JPG, PNG, WebP or iPhone photos under 8 MB.",
            });
          if (saved.length === 1) setSelected(saved[0]!.src);
          setKind("all");
          setStatus("all");
          setPage("");
        },
        onError: () => toast.error("Couldn’t upload. Check the connection and try again.", { id }),
      },
    );
    if (fileRef.current) fileRef.current.value = "";
  };

  // Scan the pages the first time, and again once a day, in the background.
  const autoScanned = useRef(false);
  useEffect(() => {
    if (!data || autoScanned.current) return;
    const age = Date.now() - (Date.parse(data.usage.scannedAt) || 0);
    if (age > SCAN_EVERY_MS) {
      autoScanned.current = true;
      void scan.run();
    }
  }, [data, scan]);

  const counts = useMemo(
    () => ({
      all: items.length,
      live: items.filter((item) => onSite(item) && !item.override).length,
      changed: items.filter((item) => item.override).length,
      unused: items.filter((item) => !onSite(item) && !item.override).length,
    }),
    [items],
  );

  const pageOptions = useMemo(() => {
    const titles = new Map<string, string>();
    for (const uses of Object.values(usage.uses))
      for (const use of uses) if (use.page !== "*") titles.set(use.page, use.title);
    return [...titles]
      .map(([path, title]) => ({ path, title }))
      .sort((a, b) => (a.path === "/" ? -1 : b.path === "/" ? 1 : a.path.localeCompare(b.path)));
  }, [usage]);

  const visible = useMemo(() => {
    const terms = query.toLowerCase().split(/\s+/).filter(Boolean);
    const list = items.filter((item) => {
      if (status === "live" && !(onSite(item) && !item.override)) return false;
      if (status === "changed" && !item.override) return false;
      if (status === "unused" && (onSite(item) || item.override)) return false;
      if (kind !== "all" && kindGroup(item.kind) !== kind) return false;
      if (page && !item.pages.has(page)) return false;
      if (terms.length) {
        const text =
          `${item.name} ${item.src} ${item.alt} ${item.uses.map((use) => `${use.title} ${use.section}`).join(" ")}`.toLowerCase();
        if (!terms.every((term) => text.includes(term))) return false;
      }
      return true;
    });
    const firstOn = (item: Item) =>
      Math.min(...item.uses.filter((use) => use.page === page).map((use) => use.position || 999));
    return list.sort((a, b) =>
      page
        ? firstOn(a) - firstOn(b)
        : KIND_ORDER.indexOf(a.kind) - KIND_ORDER.indexOf(b.kind) ||
          Number(Boolean(b.override)) - Number(Boolean(a.override)) ||
          Number(b.pages.has("*")) - Number(a.pages.has("*")) ||
          b.pages.size - a.pages.size ||
          a.name.localeCompare(b.name),
    );
  }, [items, status, kind, page, query]);

  // "Your photos" (uploads) always leads the gallery, with a tile to add more.
  const showAdd = !page && !query && status === "all" && (kind === "all" || kind === "photo");
  const groups = useMemo(() => {
    if (page) return [{ kind: null, items: visible }];
    return KIND_ORDER.map((group) => ({
      kind: group,
      items: visible.filter((item) => item.kind === group),
    })).filter((group) => group.items.length || (group.kind === "upload" && showAdd));
  }, [visible, page, showAdd]);

  const selectedItem = selected ? bySrc.get(selected) : undefined;
  const scanning = scan.progress;

  return (
    <Screen>
      <PageHeader
        title="Images"
        description="Every image on the website and where it appears. Remove one and the best match takes its place on every page, within seconds."
        actions={
          <>
            <ScanButton
              report={usage}
              progress={scanning}
              onScan={() => void scan.run()}
              onStop={scan.stop}
            />
            <input
              ref={fileRef}
              type="file"
              accept="image/*,.heic,.heif"
              multiple
              className="sr-only"
              tabIndex={-1}
              aria-hidden="true"
              onChange={(event) => addPhotos(event.target.files)}
            />
            <Button onClick={() => fileRef.current?.click()} disabled={upload.isPending}>
              {upload.isPending ? (
                <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              ) : (
                <ImagePlus className="size-4" aria-hidden="true" />
              )}
              Add photos
            </Button>
          </>
        }
      />

      {scan.error ? (
        <p role="alert" className="-mt-2 text-[0.82rem] text-rose-700">
          The page scan didn’t finish ({scan.error}). Try again in a moment.
        </p>
      ) : null}

      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        <StatTile
          label="All images"
          value={counts.all}
          hint={`${IMAGE_LIBRARY.length} files in the library`}
          active={status === "all"}
          onClick={() => setStatus("all")}
          icon={<Images />}
        />
        <StatTile
          label="On the website"
          value={counts.live}
          hint={usage.pages ? `Across ${usage.pages} pages` : "Scanning pages…"}
          active={status === "live"}
          onClick={() => setStatus("live")}
          icon={<Layers />}
        />
        <StatTile
          label="Removed"
          value={counts.changed}
          hint={counts.changed ? "Replaced or hidden on the site" : "Nothing removed"}
          active={status === "changed"}
          onClick={() => setStatus("changed")}
          icon={<ImageOff />}
          tone={counts.changed ? "amber" : "default"}
        />
        <StatTile
          label="Not in use"
          value={counts.unused}
          hint="Ready to use as replacements"
          active={status === "unused"}
          onClick={() => setStatus("unused")}
          icon={<Sparkles />}
        />
      </div>

      <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center">
        <label className="relative block lg:w-72">
          <span className="sr-only">Search images</span>
          <Search
            className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search: crane, rescue, About page…"
            className={cn(inputClass, "pl-9")}
          />
        </label>
        <div className="min-w-0 max-w-full">
          <Segmented<KindFilter>
            label="Kind of image"
            value={kind}
            onChange={setKind}
            options={[
              { value: "all", label: "All" },
              { value: "photo", label: "Photos" },
              { value: "logo", label: "Logos" },
              { value: "badge", label: "Badges" },
              { value: "icon", label: "Icons" },
            ]}
          />
        </div>
        <label className="block lg:ml-auto lg:w-64">
          <span className="sr-only">Show the images on one page</span>
          <select
            value={page}
            onChange={(event) => setPage(event.target.value)}
            className={inputClass}
          >
            <option value="">On any page</option>
            {pageOptions.map((option) => (
              <option key={option.path} value={option.path}>
                {option.title} ({option.path})
              </option>
            ))}
          </select>
        </label>
      </div>

      <div
        className="relative min-w-0 lg:min-h-0 lg:flex-1"
        onDragOver={(event) => {
          if (!event.dataTransfer.types.includes("Files")) return;
          event.preventDefault();
          setDragging(true);
        }}
        onDragLeave={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setDragging(false);
        }}
        onDrop={(event) => {
          event.preventDefault();
          setDragging(false);
          addPhotos(event.dataTransfer.files);
        }}
      >
        {dragging ? (
          <div className="pointer-events-none absolute inset-0 z-20 grid place-items-center rounded-2xl border-2 border-dashed border-[var(--lux-accent-bright)] bg-[var(--lux-accent-wash)]/90 backdrop-blur-sm">
            <div className="text-center">
              <ImagePlus className="mx-auto size-8 text-[var(--lux-accent)]" aria-hidden="true" />
              <p className="mt-2 text-[0.95rem] font-semibold text-[var(--lux-ink)]">
                Drop photos to add them
              </p>
              <p className="text-[0.8rem] text-slate-500">
                Resized for the web and checked for safety
              </p>
            </div>
          </div>
        ) : null}
        <Panel fill expandable={false} bodyClassName="p-3 sm:p-4">
          {isLoading && !data ? (
            <GallerySkeleton />
          ) : visible.length === 0 ? (
            <Empty title="No images match" icon={<Search className="size-5" />}>
              Clear the search or pick a different filter.
            </Empty>
          ) : (
            <div className="space-y-7">
              {groups.map((group) => (
                <section
                  key={group.kind ?? "page"}
                  aria-label={group.kind ? KIND_LABEL[group.kind] : "Images on this page"}
                >
                  <GroupHeading
                    kind={group.kind}
                    count={group.items.length}
                    page={page}
                    pages={pageOptions}
                  />
                  <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6">
                    {group.kind === "upload" && showAdd ? (
                      <li>
                        <AddTile busy={upload.isPending} onClick={() => fileRef.current?.click()} />
                      </li>
                    ) : null}
                    {group.items.map((item) => (
                      <li key={item.src}>
                        <Tile item={item} page={page} onOpen={() => setSelected(item.src)} />
                      </li>
                    ))}
                  </ul>
                </section>
              ))}
            </div>
          )}
        </Panel>
      </div>

      {selectedItem ? (
        <ImageDrawer
          key={selectedItem.src}
          item={selectedItem}
          set={set}
          usage={usage}
          uploads={uploads}
          actor={actor}
          bySrc={bySrc}
          onOpen={setSelected}
          onClose={() => setSelected(null)}
        />
      ) : null}
    </Screen>
  );
}

/* ------------------------------------------------------------ Top strip -- */

function ScanButton({
  report,
  progress,
  onScan,
  onStop,
}: {
  report: UsageReport;
  progress: { done: number; total: number } | null;
  onScan: () => void;
  onStop: () => void;
}) {
  if (progress) {
    const percent = progress.total ? Math.round((progress.done / progress.total) * 100) : 0;
    return (
      <div className="flex items-center gap-3 rounded-xl bg-white/80 px-3 py-2 ring-1 ring-[rgb(13_24_48/0.08)]">
        <Loader2 className="size-4 animate-spin text-[var(--lux-accent)]" aria-hidden="true" />
        <div className="w-40">
          <p className="text-[0.78rem] font-medium text-[var(--lux-ink)]" role="status">
            Reading pages {progress.done} of {progress.total || "…"}
          </p>
          <div className="mt-1 h-1 overflow-hidden rounded-full bg-slate-200">
            <div
              className="h-full rounded-full bg-[var(--lux-accent-bright)] transition-[width] duration-300"
              style={{ width: `${percent}%` }}
            />
          </div>
        </div>
        <button
          type="button"
          onClick={onStop}
          className="grid size-8 place-items-center rounded-lg text-slate-500 hover:bg-slate-100"
          aria-label="Stop the scan"
        >
          <X className="size-4" />
        </button>
      </div>
    );
  }
  return (
    <div className="flex items-center gap-3">
      {report.scannedAt ? (
        <span className="hidden text-[0.78rem] text-slate-500 sm:inline">
          Pages read {timeAgo(report.scannedAt)}
        </span>
      ) : null}
      <Button variant="secondary" onClick={onScan}>
        <RefreshCw className="size-4" aria-hidden="true" />
        Rescan pages
      </Button>
    </div>
  );
}

function StatTile({
  label,
  value,
  hint,
  active,
  onClick,
  icon,
  tone = "default",
}: {
  label: string;
  value: number;
  hint: string;
  active: boolean;
  onClick: () => void;
  icon: ReactNode;
  tone?: "default" | "amber";
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "lux-card group relative flex min-w-0 items-start gap-3 overflow-hidden p-3 text-left transition-[box-shadow,transform] duration-200 hover:-translate-y-px sm:p-4",
        active && "ring-2 ring-[var(--lux-accent-bright)]",
      )}
    >
      <span
        className={cn(
          "grid size-9 shrink-0 place-items-center rounded-xl ring-1 ring-inset [&_svg]:size-[1.1rem]",
          tone === "amber"
            ? "bg-amber-50 text-amber-700 ring-amber-200"
            : "bg-[var(--lux-accent-wash)] text-[var(--lux-accent)] ring-[var(--lux-accent)]/10",
        )}
        aria-hidden="true"
      >
        {icon}
      </span>
      <span className="min-w-0">
        <span className="block font-display text-[1.6rem] font-semibold leading-none tabular-nums text-[var(--lux-ink)]">
          {value}
        </span>
        <span className="mt-1 block truncate text-[0.8rem] font-medium text-slate-700">
          {label}
        </span>
        <span className="mt-0.5 hidden truncate text-[0.72rem] text-slate-500 sm:block">
          {hint}
        </span>
      </span>
    </button>
  );
}

function GroupHeading({
  kind,
  count,
  page,
  pages,
}: {
  kind: ImageKind | null;
  count: number;
  page: string;
  pages: { path: string; title: string }[];
}) {
  const title =
    kind === "upload"
      ? "Your photos"
      : kind
        ? KIND_LABEL[kind]
        : (pages.find((option) => option.path === page)?.title ?? page);
  const note: Partial<Record<ImageKind, string>> = {
    upload: "Photos you added. Describe one, then put it on any page",
    photo: "Remove one and the best match takes its place",
    logo: "Hide a logo to take it off the logo rows",
    badge: "Managed in Licenses & Credentials",
    icon: "Part of the site’s design",
    brand: "Part of the brand",
  };
  return (
    <div className="mb-3 flex flex-wrap items-baseline gap-x-3 gap-y-0.5 px-0.5">
      <h2 className="text-[0.92rem] font-semibold text-[var(--lux-ink)]">
        {title} <span className="font-normal tabular-nums text-slate-400">{count}</span>
      </h2>
      <p className="text-[0.76rem] text-slate-500">
        {kind ? note[kind] : `In the order they appear on ${page}`}
      </p>
    </div>
  );
}

/* --------------------------------------------------------------- Gallery -- */

function Thumb({
  src,
  className,
  sizes = "(min-width: 1536px) 15vw, (min-width: 1280px) 18vw, (min-width: 640px) 30vw, 46vw",
  fit,
  muted = false,
}: {
  src: string;
  className?: string;
  sizes?: string;
  fit?: "cover" | "contain";
  muted?: boolean;
}) {
  const kind = kindOf(src);
  const contain = fit ? fit === "contain" : kind !== "photo" && kind !== "upload";
  const srcSet = srcSetFor(src);
  return (
    <span
      className={cn(
        "relative block overflow-hidden",
        contain &&
          (isLightMark(src)
            ? "bg-[#1b2540]"
            : "bg-[conic-gradient(#f3f5f9_25%,#fff_0_50%,#f3f5f9_0_75%,#fff_0)] bg-[length:14px_14px]"),
        className,
      )}
    >
      <img
        src={src}
        {...(srcSet ? { srcSet, sizes } : {})}
        alt=""
        loading="lazy"
        decoding="async"
        className={cn(
          "absolute inset-0 size-full transition-[transform,filter,opacity] duration-500",
          contain ? "object-contain p-[14%]" : "object-cover",
          muted && "opacity-55 grayscale",
        )}
      />
    </span>
  );
}

function Tile({ item, page, onOpen }: { item: Item; page: string; onOpen: () => void }) {
  const action = actionFor(item.kind);
  const where = page
    ? item.uses.find((use) => use.page === page)?.section
    : item.pages.has("*")
      ? `Every page · ${item.uses.find((use) => use.page === "*")?.section ?? ""}`
      : [...new Set(item.uses.map((use) => use.title))].slice(0, 2).join(", ") +
        (item.pages.size > 2 ? ` +${item.pages.size - 2}` : "");
  const hidden = item.override && item.shown === null;
  const replaced = item.override && item.shown;
  return (
    <button
      type="button"
      onClick={onOpen}
      className="group block w-full rounded-2xl text-left outline-none focus-visible:ring-2 focus-visible:ring-[var(--lux-accent-bright)] focus-visible:ring-offset-2"
      aria-label={`${item.name}${item.override ? (hidden ? ", hidden" : ", replaced") : ""}${pagesText(item) ? `, on ${pagesText(item)}` : ", not in use"}`}
    >
      <span className="relative block overflow-hidden rounded-2xl bg-slate-100 shadow-[0_1px_2px_rgb(13_24_48/0.06),0_8px_20px_-14px_rgb(13_24_48/0.35)] ring-1 ring-[rgb(13_24_48/0.07)] transition-[box-shadow,transform] duration-300 group-hover:-translate-y-0.5 group-hover:shadow-[0_2px_4px_rgb(13_24_48/0.06),0_18px_34px_-16px_rgb(13_24_48/0.45)]">
        <Thumb
          src={item.src}
          className="aspect-[4/3] [&>img]:group-hover:scale-[1.04]"
          muted={Boolean(item.override)}
        />
        {/* Status, top left. */}
        <span className="absolute left-2 top-2 flex flex-wrap gap-1">
          {hidden ? (
            <Chip tone="rose" icon={<EyeOff />}>
              Hidden
            </Chip>
          ) : replaced ? (
            <Chip tone="amber" icon={<ImageOff />}>
              Removed
            </Chip>
          ) : item.standsIn.length ? (
            <Chip tone="brand" icon={<Sparkles />}>
              Stand-in
            </Chip>
          ) : null}
          {item.override?.via === "review" ? (
            <Chip tone="brand" icon={<UserRound />}>
              Client pick
            </Chip>
          ) : null}
          {item.needsAlt ? (
            <Chip tone="amber" icon={<Pencil />}>
              Add description
            </Chip>
          ) : null}
        </span>
        {action === "locked" ? (
          <span
            className="absolute right-2 top-2 grid size-6 place-items-center rounded-full bg-white/85 text-slate-500 shadow-sm backdrop-blur"
            title="Can’t be changed here"
          >
            <Lock className="size-3" aria-hidden="true" />
          </span>
        ) : null}
        {/* The replacement visitors see, bottom right. */}
        {replaced && item.shown ? (
          <span className="absolute bottom-2 right-2 flex items-center gap-1">
            <ArrowRight className="size-3.5 text-white drop-shadow" aria-hidden="true" />
            <Thumb
              src={item.shown}
              sizes="96px"
              className="aspect-[4/3] w-[38%] min-w-14 rounded-lg ring-2 ring-white shadow-lg"
            />
          </span>
        ) : null}
        {pagesText(item) && !replaced ? (
          <span className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/55 to-transparent px-2.5 pb-2 pt-6 text-[0.72rem] font-medium text-white">
            {pagesText(item)}
          </span>
        ) : null}
      </span>
      <span className="mt-2 block truncate px-0.5 text-[0.82rem] font-medium text-[var(--lux-ink)]">
        {item.name}
      </span>
      <span className="block truncate px-0.5 text-[0.74rem] text-slate-500">
        {replaced
          ? `Showing ${imageName(item.shown!)}`
          : hidden
            ? "Hidden from the website"
            : item.standsIn.length && !where
              ? `In place of ${imageName(item.standsIn[0]!)}`
              : where || "Not on any page"}
      </span>
    </button>
  );
}

function Chip({
  tone,
  icon,
  children,
}: {
  tone: "amber" | "rose" | "brand";
  icon: ReactNode;
  children: ReactNode;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[0.68rem] font-semibold shadow-sm backdrop-blur [&_svg]:size-3",
        tone === "amber" && "bg-amber-50/95 text-amber-800",
        tone === "rose" && "bg-rose-50/95 text-rose-700",
        tone === "brand" && "bg-white/90 text-[var(--lux-accent)]",
      )}
    >
      {icon}
      {children}
    </span>
  );
}

/** The first tile of "Your photos": adds photos (or drop them anywhere on the gallery). */
function AddTile({ busy, onClick }: { busy: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={busy}
      className="group block w-full rounded-2xl text-left outline-none focus-visible:ring-2 focus-visible:ring-[var(--lux-accent-bright)] focus-visible:ring-offset-2"
    >
      <span className="grid aspect-[4/3] place-items-center rounded-2xl border-2 border-dashed border-[var(--lux-accent-mist)] bg-[var(--lux-accent-wash)]/60 transition-colors group-hover:border-[var(--lux-accent-bright)] group-hover:bg-[var(--lux-accent-wash)]">
        <span className="flex flex-col items-center gap-1.5 text-center">
          <span className="grid size-10 place-items-center rounded-full bg-white text-[var(--lux-accent)] shadow-sm ring-1 ring-[var(--lux-accent)]/10">
            {busy ? (
              <Loader2 className="size-5 animate-spin" aria-hidden="true" />
            ) : (
              <ImagePlus className="size-5" aria-hidden="true" />
            )}
          </span>
          <span className="text-[0.8rem] font-semibold text-[var(--lux-ink)]">Add photos</span>
          <span className="px-3 text-[0.7rem] text-slate-500">or drop them here</span>
        </span>
      </span>
      <span className="mt-2 block truncate px-0.5 text-[0.82rem] font-medium text-[var(--lux-ink)]">
        New photo
      </span>
      <span className="block truncate px-0.5 text-[0.74rem] text-slate-500">
        JPG, PNG, WebP or iPhone
      </span>
    </button>
  );
}

function GallerySkeleton() {
  return (
    <ul
      className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6"
      aria-hidden="true"
    >
      {Array.from({ length: 12 }, (_, index) => (
        <li key={index}>
          <span className="admin-skeleton block aspect-[4/3] rounded-2xl" />
          <span className="admin-skeleton mt-2 block h-3 w-2/3 rounded" />
        </li>
      ))}
    </ul>
  );
}

/* ---------------------------------------------------------------- Drawer -- */

type Pick = { src: string; mode: ReplaceInput["mode"]; alt?: string };

function ImageDrawer({
  item,
  set,
  usage,
  uploads,
  actor,
  bySrc,
  onOpen,
  onClose,
}: {
  item: Item;
  set: ImageSet;
  usage: UsageReport;
  uploads: Upload[];
  actor: string;
  bySrc: Map<string, Item>;
  onOpen: (src: string) => void;
  onClose: () => void;
}) {
  const actions = useImageActions(actor);
  const action = actionFor(item.kind);
  const [choosing, setChoosing] = useState(false);
  const [error, setError] = useState("");
  const busy =
    actions.replace.isPending ||
    actions.restore.isPending ||
    actions.describe.isPending ||
    actions.remove.isPending;
  const pool = useMemo(() => photoPool(set, uploads), [set, uploads]);
  const live = onSite(item);

  // Suggestions ignore this image's own swap, so its current stand-in is judged fairly.
  const suggestions = useMemo(() => {
    if (action !== "replace") return [];
    const { [item.src]: _own, ...others } = set.overrides;
    return suggestReplacements(item.src, {
      alt: pool.alt,
      library: pool.library,
      usage: usage.uses,
      overrides: others,
      limit: 200,
    });
  }, [action, item.src, set.overrides, usage.uses, pool]);
  const best = suggestions[0];

  // A spare photo: the photos on the site it would suit best, most similar first.
  const spots = useMemo(() => {
    if (action !== "replace" || live || item.override) return [];
    const targets = new Set(
      [...bySrc.values()]
        .filter(
          (other) =>
            other.src !== item.src &&
            other.kind !== "upload" &&
            actionFor(other.kind) === "replace" &&
            other.pages.size > 0 &&
            !other.override,
        )
        .map((other) => other.src),
    );
    return suggestReplacements(item.src, {
      alt: pool.alt,
      library: pool.library.filter((image) => targets.has(image.src)),
      usage: {},
      overrides: set.overrides,
      limit: 60,
    });
  }, [action, live, item.override, item.src, bySrc, pool, set.overrides]);

  const pageCount = item.pages.has("*") ? usage.pages : item.pages.size;
  const pagesPhrase = item.pages.has("*")
    ? "every page"
    : `${pageCount} ${pageCount === 1 ? "page" : "pages"}`;

  const undoTo = (previous: ImageOverride | undefined) => () => {
    const done = () => toast.success("Undone", { description: "The website is back as it was." });
    if (previous)
      actions.replace.mutate(
        {
          src: previous.src,
          replacement: previous.replacement,
          mode: previous.mode,
          alt: previous.alt,
          reason: previous.reason,
        },
        { onSuccess: done },
      );
    else actions.restore.mutate(item.src, { onSuccess: done });
  };

  const save = (input: ReplaceInput, message: string) => {
    setError("");
    const previous = item.override;
    actions.replace.mutate(input, {
      onSuccess: () => {
        setChoosing(false);
        toast.success(message, {
          description: pageCount
            ? `Live on ${pagesPhrase} of the website now.`
            : "Saved. It will show wherever this image is used.",
          action: { label: "Undo", onClick: undoTo(previous) },
        });
      },
      onError: (caught) => setError(caught.message),
    });
  };

  const restore = () => {
    setError("");
    const previous = item.override;
    actions.restore.mutate(item.src, {
      onSuccess: () =>
        toast.success(item.shown === null ? "Showing again" : "Original restored", {
          description: pageCount ? `Back on ${pagesPhrase} of the website.` : undefined,
          action: { label: "Undo", onClick: undoTo(previous) },
        }),
      onError: (caught) => setError(caught.message),
    });
  };

  /** Shows this photo wherever `target` appears. */
  const place = (target: string) => {
    setError("");
    const other = bySrc.get(target);
    const count = other?.pages.size ?? 0;
    actions.replace.mutate(
      { src: target, replacement: item.src, mode: "manual" },
      {
        onSuccess: () =>
          toast.success(`Now showing in place of “${other?.name ?? imageName(target)}”`, {
            description: count
              ? `Live on ${count} ${count === 1 ? "page" : "pages"} of the website.`
              : undefined,
            action: {
              label: "Undo",
              onClick: () =>
                actions.restore.mutate(target, {
                  onSuccess: () => toast.success("Undone"),
                }),
            },
          }),
        onError: (caught) => setError(caught.message),
      },
    );
  };

  const deleteUpload = () => {
    if (!window.confirm(`Delete “${item.name}”? This can’t be undone.`)) return;
    setError("");
    actions.remove.mutate(item.src, {
      onSuccess: () => {
        toast.success("Photo deleted");
        onClose();
      },
      onError: (caught) => setError(caught.message),
    });
  };

  const history = set.history.filter((change) => change.src === item.src).slice(0, 8);
  const shape = shapeOf(item.width, item.height);
  const locked = LOCKED_REASON[item.kind];

  let footer: ReactNode = null;
  if (action === "replace" && !live && !item.override) {
    footer =
      item.kind === "upload" || error ? (
        <DrawerFooter message={error || undefined} error={Boolean(error)}>
          {item.kind === "upload" ? (
            <Button variant="danger" onClick={deleteUpload} disabled={busy}>
              <Trash2 className="size-4" aria-hidden="true" />
              Delete photo
            </Button>
          ) : null}
        </DrawerFooter>
      ) : null;
  } else if (action === "replace" && !choosing) {
    footer = item.override ? (
      <DrawerFooter message={error || undefined} error={Boolean(error)}>
        <Button variant="secondary" onClick={restore} disabled={busy}>
          <RotateCcw className="size-4" aria-hidden="true" />
          Restore original
        </Button>
        <Button onClick={() => setChoosing(true)} disabled={busy}>
          Choose a different photo
        </Button>
      </DrawerFooter>
    ) : (
      <DrawerFooter message={error || undefined} error={Boolean(error)}>
        <Button variant="secondary" onClick={() => setChoosing(true)} disabled={busy}>
          Choose replacement
        </Button>
        <Button
          variant="danger"
          disabled={busy || !best}
          onClick={() =>
            best &&
            save(
              { src: item.src, replacement: best.src, mode: "auto" },
              `Removed. Showing “${imageName(best.src)}” instead`,
            )
          }
        >
          {busy ? (
            <Loader2 className="size-4 animate-spin" aria-hidden="true" />
          ) : (
            <Sparkles className="size-4" aria-hidden="true" />
          )}
          Remove &amp; use best match
        </Button>
      </DrawerFooter>
    );
  } else if (action === "hide") {
    footer = (
      <DrawerFooter message={error || undefined} error={Boolean(error)}>
        {item.override ? (
          <Button onClick={restore} disabled={busy}>
            <Eye className="size-4" aria-hidden="true" />
            Show on the website again
          </Button>
        ) : (
          <Button
            variant="danger"
            disabled={busy}
            onClick={() =>
              save({ src: item.src, replacement: null, mode: "manual" }, `${item.name} hidden`)
            }
          >
            <EyeOff className="size-4" aria-hidden="true" />
            Hide from the website
          </Button>
        )}
      </DrawerFooter>
    );
  }

  return (
    <Drawer
      label={`Image: ${item.name}`}
      title={item.name}
      subtitle={
        <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span>{KIND_SINGULAR[item.kind]}</span>
          <span aria-hidden="true">·</span>
          <span>
            {item.override
              ? item.shown === null
                ? "Hidden from the website"
                : `${item.override.via === "review" ? "Swapped in the client review" : "Removed"} ${timeAgo(item.override.at)} by ${item.override.by}`
              : onSite(item)
                ? `On ${pagesText(item) || "the website"}`
                : "Not on any page"}
          </span>
        </span>
      }
      icon={<Images />}
      width="sm:max-w-3xl"
      onClose={onClose}
      footer={footer}
    >
      <div className="space-y-5">
        <Stage item={item} onOpen={onOpen} />

        {choosing && best ? (
          <Chooser
            item={item}
            suggestions={suggestions}
            uploads={uploads}
            current={item.override?.replacement ?? null}
            busy={busy}
            error={error}
            onCancel={() => setChoosing(false)}
            onSave={(pick, reason) =>
              save(
                {
                  src: item.src,
                  replacement: pick.src,
                  mode: pick.mode,
                  ...(pick.alt ? { alt: pick.alt } : {}),
                  reason,
                },
                `Removed. Showing “${imageName(pick.src)}” instead`,
              )
            }
          />
        ) : null}

        {!choosing && action === "replace" && live && !item.override && best ? (
          <Card title="Best match to take its place" icon={<Sparkles />}>
            <SuggestionRow suggestion={best} />
            <p className="mt-3 text-[0.78rem] text-slate-500">
              Picked from {suggestions.length} photos by subject, shape, size and what’s already on
              the same pages. Prefer another? Choose replacement.
            </p>
          </Card>
        ) : null}

        {!choosing && item.override?.replacement ? (
          <Card title="Showing in its place" icon={<Check />}>
            <button
              type="button"
              onClick={() => onOpen(item.override!.replacement!)}
              className="flex w-full items-center gap-3 rounded-xl text-left hover:bg-slate-50"
            >
              <Thumb
                src={item.override.replacement}
                sizes="160px"
                className="aspect-[4/3] w-28 shrink-0 rounded-lg"
              />
              <span className="min-w-0">
                <span className="block truncate text-[0.88rem] font-medium text-[var(--lux-ink)]">
                  {imageName(item.override.replacement)}
                </span>
                <span className="mt-0.5 block text-[0.78rem] text-slate-500">
                  {item.override.mode === "auto"
                    ? "Best match, picked automatically"
                    : item.override.mode === "upload"
                      ? "Uploaded photo"
                      : "Chosen by hand"}
                  {item.override.reason ? ` · “${item.override.reason}”` : ""}
                </span>
              </span>
            </button>
          </Card>
        ) : null}

        {action === "locked" && locked ? (
          <div className="flex items-start gap-3 rounded-xl bg-white p-4 ring-1 ring-slate-200">
            <Lock className="mt-0.5 size-4 shrink-0 text-slate-400" aria-hidden="true" />
            <p className="text-[0.84rem] text-slate-600">
              {locked.text}{" "}
              {locked.to ? (
                <a
                  href={locked.to}
                  className="font-medium text-[var(--lux-accent)] underline-offset-2 hover:underline"
                >
                  Open {locked.to === "/admin/credentials" ? "Licenses & Credentials" : "Blog"}
                </a>
              ) : null}
            </p>
          </div>
        ) : null}

        {action === "replace" ? (
          <DescriptionCard
            key={item.alt}
            item={item}
            edited={Boolean(set.alts?.[item.src])}
            busy={busy}
            onSave={(alt) =>
              actions.describe.mutate(
                { src: item.src, alt },
                {
                  onSuccess: () =>
                    toast.success(alt ? "Description saved" : "Description reset", {
                      description: live ? "Live on the website now." : undefined,
                    }),
                  onError: (caught) => setError(caught.message),
                },
              )
            }
          />
        ) : null}

        {spots.length ? (
          <PlaceCard item={item} spots={spots} bySrc={bySrc} busy={busy} onPlace={place} />
        ) : null}

        <Card title="Where it appears" icon={<Layers />}>
          <WhereList item={item} usage={usage} bySrc={bySrc} onOpen={onOpen} />
        </Card>

        <Card title="Details" icon={<Images />}>
          <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-[0.82rem] sm:grid-cols-4">
            <Fact label="Size">{item.width ? `${item.width} × ${item.height}` : "—"}</Fact>
            <Fact label="Shape">{shape ? shape[0]!.toUpperCase() + shape.slice(1) : "—"}</Fact>
            <Fact label="File">{bytesText(item.bytes) || "—"}</Fact>
            <Fact label="Folder">{item.src.split("/").slice(1, -1).join("/") || "—"}</Fact>
          </dl>
          {item.alt && action !== "replace" ? (
            <p className="mt-3 rounded-lg bg-slate-50 px-3 py-2 text-[0.8rem] leading-snug text-slate-600">
              <span className="font-medium text-slate-700">Description: </span>
              {item.alt}
            </p>
          ) : null}
          <p className="mt-2 break-all font-mono text-[0.72rem] text-slate-400">{item.src}</p>
        </Card>

        {history.length ? (
          <Card title="History" icon={<History />}>
            <ol className="space-y-2">
              {history.map((change) => (
                <li key={change.at} className="flex gap-3 text-[0.8rem]">
                  <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-[var(--lux-accent-mist)]" />
                  <span className="min-w-0 text-slate-600">
                    {change.summary}
                    <span className="block text-[0.72rem] text-slate-400">
                      {change.by}
                      {change.via === "review" ? " (client review)" : ""} · {timeAgo(change.at)}
                    </span>
                  </span>
                </li>
              ))}
            </ol>
          </Card>
        ) : null}
      </div>
    </Drawer>
  );
}

function Card({ title, icon, children }: { title: string; icon: ReactNode; children: ReactNode }) {
  return (
    <section className="rounded-2xl bg-white p-4 shadow-[0_1px_2px_rgb(13_24_48/0.05)] ring-1 ring-slate-200/80 sm:p-5">
      <h3 className="mb-3 flex items-center gap-2 text-[0.86rem] font-semibold text-[var(--lux-ink)] [&_svg]:size-4 [&_svg]:text-[var(--lux-accent)]">
        <span aria-hidden="true">{icon}</span>
        {title}
      </h3>
      {children}
    </section>
  );
}

function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-[0.72rem] text-slate-500">{label}</dt>
      <dd className="truncate font-medium text-slate-800">{children}</dd>
    </div>
  );
}

/** A spare photo: pick a photo on the site and show this one there instead. */
function PlaceCard({
  item,
  spots,
  bySrc,
  busy,
  onPlace,
}: {
  item: Item;
  spots: Suggestion[];
  bySrc: Map<string, Item>;
  busy: boolean;
  onPlace: (target: string) => void;
}) {
  const [all, setAll] = useState(false);
  const [target, setTarget] = useState<string | null>(null);
  const list = all ? spots : spots.slice(0, 6);
  const chosen = target ? bySrc.get(target) : undefined;
  return (
    <Card title="Put it on the website" icon={<MapPin />}>
      <p className="-mt-1 mb-3 text-[0.8rem] text-slate-500">
        {item.needsAlt
          ? "Pick the photo it should replace. Add a description below first for better suggestions."
          : "Pick the photo it should replace. The closest subjects are first."}
      </p>
      <ul className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
        {list.map((spot) => {
          const other = bySrc.get(spot.src);
          return (
            <li key={spot.src}>
              <PickTile
                src={spot.src}
                label={other?.name ?? imageName(spot.src)}
                match={spot.match}
                badge={other ? pagesText(other) : undefined}
                selected={target === spot.src}
                onClick={() => setTarget(spot.src)}
              />
            </li>
          );
        })}
      </ul>
      {spots.length > 6 ? (
        <button
          type="button"
          onClick={() => setAll((value) => !value)}
          className="mt-3 text-[0.8rem] font-medium text-[var(--lux-accent)] hover:underline"
        >
          {all ? "Show fewer" : `Show all ${spots.length} photos on the site`}
        </button>
      ) : null}
      {chosen ? (
        <div className="mt-4 flex flex-col gap-3 rounded-xl bg-[var(--lux-accent-wash)] p-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-[0.82rem] text-[var(--lux-ink)]">
            Show <span className="font-semibold">{item.name}</span> instead of{" "}
            <span className="font-semibold">{chosen.name}</span> on {pagesText(chosen)}.
          </p>
          <Button onClick={() => onPlace(chosen.src)} disabled={busy} className="shrink-0">
            {busy ? (
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
            ) : (
              <Check className="size-4" aria-hidden="true" />
            )}
            Show it there
          </Button>
        </div>
      ) : null}
    </Card>
  );
}

/** The photo's description: read to screen-reader users and used by search engines. */
function DescriptionCard({
  item,
  edited,
  busy,
  onSave,
}: {
  item: Item;
  edited: boolean;
  busy: boolean;
  onSave: (alt: string) => void;
}) {
  const initial = item.needsAlt ? "" : item.alt;
  const [text, setText] = useState(initial);
  const changed = text.trim() !== initial.trim();
  return (
    <Card title="Description" icon={<Pencil />}>
      <label className="block">
        <span className="sr-only">Description of this photo</span>
        <textarea
          value={text}
          onChange={(event) => setText(event.target.value)}
          rows={2}
          maxLength={240}
          placeholder="What the photo shows, e.g. RAS crew rigging a pump skid for a crane lift"
          className={cn(inputClass, "resize-y leading-snug")}
        />
      </label>
      <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
        <p className="text-[0.74rem] text-slate-500">
          Read aloud to visitors using screen readers, and used by search engines and the best-match
          suggestions.
        </p>
        <div className="flex gap-2">
          {edited ? (
            <Button variant="ghost" size="sm" onClick={() => onSave("")} disabled={busy}>
              Use the original
            </Button>
          ) : null}
          <Button
            size="sm"
            onClick={() => onSave(text.trim())}
            disabled={busy || !changed || !text.trim()}
          >
            Save description
          </Button>
        </div>
      </div>
    </Card>
  );
}

/** The image large, or "was → now" when it has been replaced. */
function Stage({ item, onOpen }: { item: Item; onOpen: (src: string) => void }) {
  const replacement = item.override?.replacement;
  const photo = item.kind === "photo" || item.kind === "upload";
  if (replacement) {
    return (
      <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 sm:gap-4">
        <figure className="min-w-0">
          <Thumb
            src={item.src}
            sizes="(min-width: 640px) 340px, 45vw"
            className="aspect-[4/3] rounded-xl ring-1 ring-slate-200"
            muted
          />
          <figcaption className="mt-1.5 text-center text-[0.74rem] font-medium text-slate-500">
            Removed
          </figcaption>
        </figure>
        <ArrowRight className="size-5 text-[var(--lux-accent)]" aria-hidden="true" />
        <figure className="min-w-0">
          <button
            type="button"
            onClick={() => onOpen(replacement)}
            className="block w-full"
            aria-label={`Open ${imageName(replacement)}`}
          >
            <Thumb
              src={replacement}
              sizes="(min-width: 640px) 340px, 45vw"
              className="aspect-[4/3] rounded-xl shadow-lg ring-2 ring-[var(--lux-accent-bright)]"
            />
          </button>
          <figcaption className="mt-1.5 text-center text-[0.74rem] font-medium text-[var(--lux-accent)]">
            Visitors see this
          </figcaption>
        </figure>
      </div>
    );
  }
  return (
    <Thumb
      src={item.src}
      sizes="(min-width: 768px) 720px, 100vw"
      className={cn(
        "rounded-2xl shadow-[0_18px_40px_-24px_rgb(13_24_48/0.5)] ring-1 ring-slate-200",
        photo ? "aspect-[16/10]" : "aspect-[16/7]",
      )}
      muted={item.shown === null}
    />
  );
}

function WhereList({
  item,
  usage,
  bySrc,
  onOpen,
}: {
  item: Item;
  usage: UsageReport;
  bySrc: Map<string, Item>;
  onOpen: (src: string) => void;
}) {
  const byPage = new Map<string, { title: string; uses: ImageUse[] }>();
  for (const use of item.uses) {
    const entry = byPage.get(use.page) ?? { title: use.title, uses: [] };
    entry.uses.push(use);
    byPage.set(use.page, entry);
  }
  const pages = [...byPage].sort(([a], [b]) =>
    a === "*" ? -1 : b === "*" ? 1 : a.localeCompare(b),
  );

  return (
    <div className="space-y-3">
      {item.standsIn.length ? (
        <p className="rounded-lg bg-[var(--lux-accent-wash)] px-3 py-2 text-[0.8rem] text-[var(--lux-ink)]">
          Also shows in place of{" "}
          {item.standsIn.map((src, index) => (
            <span key={src}>
              {index ? ", " : ""}
              <button
                type="button"
                onClick={() => onOpen(src)}
                className="font-medium text-[var(--lux-accent)] underline-offset-2 hover:underline"
              >
                {bySrc.get(src)?.name ?? imageName(src)}
              </button>
            </span>
          ))}
          , on {item.standsIn.reduce((sum, src) => sum + (bySrc.get(src)?.pages.size ?? 0), 0)} more
          pages.
        </p>
      ) : null}
      {pages.length === 0 ? (
        <p className="text-[0.82rem] text-slate-500">
          {usage.scannedAt
            ? "Not on any page right now. It can be picked as a replacement."
            : "Reading the website’s pages…"}
        </p>
      ) : (
        <ul className="divide-y divide-slate-100">
          {pages.map(([page, entry]) => (
            <li
              key={page}
              className="flex items-start justify-between gap-3 py-2.5 first:pt-0 last:pb-0"
            >
              <div className="min-w-0">
                <p className="truncate text-[0.84rem] font-medium text-slate-800">
                  {page === "*" ? "Every page" : entry.title}
                </p>
                {page !== "*" ? (
                  <p className="truncate text-[0.72rem] text-slate-400">{page}</p>
                ) : null}
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {entry.uses.map((use, index) => (
                    <span
                      key={`${use.section}-${index}`}
                      className="inline-flex max-w-full items-center gap-1 truncate rounded-md bg-slate-100 px-2 py-0.5 text-[0.72rem] text-slate-600"
                    >
                      <span className="truncate">{use.section}</span>
                      {use.top ? (
                        <span className="shrink-0 font-medium text-[var(--lux-accent)]">
                          · first screen
                        </span>
                      ) : use.position ? (
                        <span className="shrink-0 text-slate-400">· image {use.position}</span>
                      ) : null}
                    </span>
                  ))}
                </div>
              </div>
              {page !== "*" ? (
                <a
                  href={page}
                  target="_blank"
                  rel="noreferrer"
                  className="grid size-9 shrink-0 place-items-center rounded-lg text-slate-400 transition-colors hover:bg-[var(--lux-accent-wash)] hover:text-[var(--lux-accent)]"
                  aria-label={`Open ${entry.title} in a new tab`}
                >
                  <ExternalLink className="size-4" />
                </a>
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/* --------------------------------------------------------------- Chooser -- */

function MatchRing({ value, size = 44 }: { value: number; size?: number }) {
  const radius = size / 2 - 3;
  const circumference = 2 * Math.PI * radius;
  return (
    <span
      className="relative grid shrink-0 place-items-center"
      style={{ width: size, height: size }}
      aria-label={`${value}% match`}
    >
      <svg width={size} height={size} className="-rotate-90" aria-hidden="true">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="#e2e8f0"
          strokeWidth="3"
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="var(--lux-accent-bright)"
          strokeWidth="3"
          strokeLinecap="round"
          strokeDasharray={`${(value / 100) * circumference} ${circumference}`}
        />
      </svg>
      <span
        className="absolute text-[0.72rem] font-semibold tabular-nums text-[var(--lux-ink)]"
        aria-hidden="true"
      >
        {value}
      </span>
    </span>
  );
}

function SuggestionRow({ suggestion }: { suggestion: Suggestion }) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
      <Thumb
        src={suggestion.src}
        sizes="(min-width: 640px) 220px, 90vw"
        className="aspect-[4/3] w-full shrink-0 rounded-xl ring-1 ring-slate-200 sm:w-48"
      />
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-3">
          <MatchRing value={suggestion.match} />
          <p className="min-w-0 truncate text-[0.92rem] font-semibold text-[var(--lux-ink)]">
            {imageName(suggestion.src)}
          </p>
        </div>
        <ul className="mt-2 space-y-1">
          {suggestion.reasons.map((reason) => (
            <li key={reason} className="flex items-start gap-2 text-[0.8rem] text-slate-600">
              <Check className="mt-0.5 size-3.5 shrink-0 text-emerald-600" aria-hidden="true" />
              {reason}
            </li>
          ))}
          {suggestion.caution ? (
            <li className="flex items-start gap-2 text-[0.8rem] text-amber-800">
              <span
                className="mt-[0.4rem] size-1.5 shrink-0 rounded-full bg-amber-500"
                aria-hidden="true"
              />
              {suggestion.caution}
            </li>
          ) : null}
        </ul>
      </div>
    </div>
  );
}

type Tab = "suggested" | "all" | "uploads";

function Chooser({
  item,
  suggestions,
  uploads,
  current,
  busy,
  error,
  onCancel,
  onSave,
}: {
  item: Item;
  suggestions: Suggestion[];
  uploads: Upload[];
  current: string | null;
  busy: boolean;
  error: string;
  onCancel: () => void;
  onSave: (pick: Pick, reason: string) => void;
}) {
  const first = suggestions.find((suggestion) => suggestion.src !== current) ?? suggestions[0]!;
  const [tab, setTab] = useState<Tab>("suggested");
  const [pick, setPick] = useState<Pick>({ src: first.src, mode: "auto" });
  const [query, setQuery] = useState("");
  const [reason, setReason] = useState("");
  const [uploadError, setUploadError] = useState("");
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const upload = useUploadImage();
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    root.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, []);

  const bySrc = new Map(suggestions.map((suggestion) => [suggestion.src, suggestion]));
  const picked = bySrc.get(pick.src);
  const list =
    tab === "suggested"
      ? suggestions.slice(0, 9)
      : suggestions.filter((suggestion) => {
          const terms = query.toLowerCase().split(/\s+/).filter(Boolean);
          const text =
            `${imageName(suggestion.src)} ${IMAGE_ALT[suggestion.src] ?? ""}`.toLowerCase();
          return terms.every((term) => text.includes(term));
        });

  const choose = (src: string, index: number) =>
    setPick({ src, mode: index === 0 && tab === "suggested" ? "auto" : "manual" });

  const onFile = async (files: FileList | null) => {
    const chosen = files?.[0];
    if (!chosen) return;
    setUploadError("");
    setUploading(true);
    try {
      if (!chosen.type.startsWith("image/") && !/\.(heic|heif)$/i.test(chosen.name))
        throw new Error("Please choose a photo (JPG, PNG, WebP or iPhone HEIC).");
      const ready = await prepareImage(chosen);
      if (ready.file.size > 8 * 1024 * 1024)
        throw new Error("That photo is larger than 8 MB even after resizing.");
      const form = new FormData();
      form.set("file", ready.file);
      form.set("width", String(ready.width));
      form.set("height", String(ready.height));
      const saved = await upload.mutateAsync(form);
      setPick({ src: saved.src, mode: "upload", alt: "" });
    } catch (caught) {
      setUploadError(caught instanceof Error ? caught.message : "That photo couldn’t be uploaded.");
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  const needsAlt = pick.mode === "upload" && !(pick.alt ?? "").trim();
  const uploadsList = uploads.filter((upload) => !upload.src.endsWith(".svg"));

  return (
    <div
      ref={root}
      className="scroll-mt-4 rounded-2xl bg-white p-4 ring-2 ring-[var(--lux-accent-bright)]/40 sm:p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="text-[0.95rem] font-semibold text-[var(--lux-ink)]">
          What should show instead of “{item.name}”?
        </h3>
        <Segmented<Tab>
          label="Replacement source"
          value={tab}
          onChange={setTab}
          options={[
            { value: "suggested", label: "Best matches" },
            { value: "all", label: `All photos` },
            { value: "uploads", label: "Upload" },
          ]}
        />
      </div>

      {tab === "all" ? (
        <label className="relative mt-3 block">
          <span className="sr-only">Search photos</span>
          <Search
            className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search photos: pump, crane, rescue…"
            className={cn(inputClass, "pl-9")}
          />
        </label>
      ) : null}

      {tab === "uploads" ? (
        <div className="mt-4 space-y-4">
          <input
            ref={fileRef}
            type="file"
            accept="image/*,.heic,.heif"
            className="sr-only"
            onChange={(event) => void onFile(event.target.files)}
            aria-label="Upload a photo"
          />
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            disabled={uploading}
            className="flex w-full flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 px-4 py-8 text-center transition-colors hover:border-[var(--lux-accent-bright)] hover:bg-[var(--lux-accent-wash)]"
          >
            {uploading ? (
              <Loader2
                className="size-6 animate-spin text-[var(--lux-accent)]"
                aria-hidden="true"
              />
            ) : (
              <Upload className="size-6 text-[var(--lux-accent)]" aria-hidden="true" />
            )}
            <span className="text-[0.86rem] font-medium text-[var(--lux-ink)]">
              {uploading ? "Uploading…" : "Upload a new photo"}
            </span>
            <span className="text-[0.75rem] text-slate-500">
              JPG, PNG, WebP or iPhone photo. Scanned and resized for the web.
            </span>
          </button>
          {uploadError ? (
            <p role="alert" className="text-[0.8rem] text-rose-700">
              {uploadError}
            </p>
          ) : null}
          {uploadsList.length ? (
            <ul className="grid grid-cols-3 gap-2.5 sm:grid-cols-4">
              {uploadsList.map((upload) => (
                <li key={upload.src}>
                  <PickTile
                    src={upload.src}
                    label={imageName(upload.name)}
                    selected={pick.src === upload.src}
                    onClick={() => setPick({ src: upload.src, mode: "upload", alt: upload.alt })}
                  />
                </li>
              ))}
            </ul>
          ) : null}
          {pick.mode === "upload" ? (
            <label className="block">
              <span className="mb-1.5 block text-[0.82rem] font-medium text-slate-700">
                Describe the photo <span className="text-rose-600">*</span>
              </span>
              <input
                value={pick.alt ?? ""}
                onChange={(event) => setPick({ ...pick, alt: event.target.value })}
                maxLength={240}
                placeholder="e.g. RAS crew rigging a pump skid for a crane lift"
                className={inputClass}
              />
              <span className="mt-1 block text-xs text-slate-500">
                Read aloud to visitors who use screen readers, and used by search engines.
              </span>
            </label>
          ) : null}
        </div>
      ) : (
        <ul className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
          {list.map((suggestion, index) => (
            <li key={suggestion.src}>
              <PickTile
                src={suggestion.src}
                label={imageName(suggestion.src)}
                match={suggestion.match}
                badge={
                  index === 0 && tab === "suggested"
                    ? "Best match"
                    : suggestion.src === current
                      ? "Showing now"
                      : undefined
                }
                selected={pick.src === suggestion.src}
                onClick={() => choose(suggestion.src, index)}
              />
            </li>
          ))}
          {list.length === 0 ? (
            <li className="col-span-full py-6 text-center text-[0.82rem] text-slate-500">
              No photos match that search.
            </li>
          ) : null}
        </ul>
      )}

      {picked && pick.mode !== "upload" ? (
        <div className="mt-4 rounded-xl bg-slate-50 p-3 ring-1 ring-slate-200/70 sm:p-4">
          <SuggestionRow suggestion={picked} />
        </div>
      ) : null}

      <label className="mt-4 block">
        <span className="mb-1.5 block text-[0.82rem] font-medium text-slate-700">
          Why is it coming off the site?{" "}
          <span className="font-normal text-slate-400">(optional)</span>
        </span>
        <input
          value={reason}
          onChange={(event) => setReason(event.target.value)}
          maxLength={500}
          placeholder="e.g. Shows a client’s logo, outdated equipment"
          className={inputClass}
        />
      </label>

      {error ? (
        <p role="alert" className="mt-3 text-[0.82rem] text-rose-700">
          {error}
        </p>
      ) : null}

      <div className="mt-4 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Button variant="ghost" onClick={onCancel} disabled={busy}>
          Cancel
        </Button>
        <Button
          onClick={() => onSave({ ...pick, ...(pick.alt ? { alt: pick.alt.trim() } : {}) }, reason)}
          disabled={busy || needsAlt || uploading || pick.src === current}
        >
          {busy ? (
            <Loader2 className="size-4 animate-spin" aria-hidden="true" />
          ) : (
            <Check className="size-4" aria-hidden="true" />
          )}
          {item.override ? "Show this photo instead" : "Remove & show this photo"}
        </Button>
      </div>
    </div>
  );
}

function PickTile({
  src,
  label,
  match,
  badge,
  selected,
  onClick,
}: {
  src: string;
  label: string;
  match?: number;
  badge?: string | undefined;
  selected: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      className={cn(
        "group relative block w-full overflow-hidden rounded-xl text-left ring-1 transition-[box-shadow] duration-200",
        selected
          ? "ring-[3px] ring-[var(--lux-accent-bright)] shadow-[0_12px_28px_-14px_rgb(63_92_158/0.7)]"
          : "ring-slate-200 hover:ring-slate-300",
      )}
    >
      <Thumb
        src={src}
        sizes="(min-width: 640px) 220px, 45vw"
        className="aspect-[4/3]"
        fit="cover"
      />
      {badge ? (
        <span className="absolute left-1.5 top-1.5 rounded-full bg-white/95 px-2 py-0.5 text-[0.66rem] font-semibold text-[var(--lux-accent)] shadow-sm">
          {badge}
        </span>
      ) : null}
      {selected ? (
        <span className="absolute right-1.5 top-1.5 grid size-6 place-items-center rounded-full bg-[var(--lux-accent-bright)] text-white shadow">
          <Check className="size-3.5" strokeWidth={3} aria-hidden="true" />
        </span>
      ) : null}
      <span className="flex items-center justify-between gap-2 bg-white px-2 py-1.5">
        <span className="truncate text-[0.74rem] font-medium text-slate-700">{label}</span>
        {match !== undefined ? (
          <span className="shrink-0 text-[0.7rem] font-semibold tabular-nums text-[var(--lux-accent)]">
            {match}%
          </span>
        ) : null}
      </span>
    </button>
  );
}
