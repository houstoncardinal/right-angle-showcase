/**
 * Choose an image for an article: RAS project photos, images uploaded
 * through the portal (scanned on upload), or a link to an https image.
 */
import { Check, ImagePlus, Link2, Loader2, Search, Trash2, Upload, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";

import { IMAGE_LIBRARY } from "@/data/blog";
import type { MediaItem } from "@/lib/blog-store";
import { cn } from "@/lib/utils";
import { prepareImage, useDeleteImage, useUploadImage } from "./blog-data";
import { Button, inputClass } from "./kit";

type Tab = "library" | "uploads" | "link";

export function MediaPicker({
  media,
  current,
  onPick,
  onClose,
  title = "Choose an image",
}: {
  media: MediaItem[];
  current?: string | undefined;
  onPick: (image: { src: string; alt: string }) => void;
  onClose: () => void;
  title?: string | undefined;
}) {
  const [tab, setTab] = useState<Tab>("library");
  const [query, setQuery] = useState("");
  const [link, setLink] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const upload = useUploadImage();
  const remove = useDeleteImage();

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  const library = useMemo(() => {
    const terms = query.toLowerCase().split(/\s+/).filter(Boolean);
    return IMAGE_LIBRARY.filter((image) =>
      terms.every((term) => `${image.alt} ${image.src}`.toLowerCase().includes(term)),
    );
  }, [query]);

  const onFiles = async (files: FileList | null) => {
    const file = files?.[0];
    if (!file) return;
    setError("");
    setBusy(true);
    try {
      if (!file.type.startsWith("image/") && !/\.(heic|heif)$/i.test(file.name))
        throw new Error("Please choose a photo (JPG, PNG, WebP or iPhone HEIC).");
      const ready = await prepareImage(file);
      if (ready.file.size > 8 * 1024 * 1024)
        throw new Error("That image is larger than 8 MB even after resizing.");
      const form = new FormData();
      form.set("file", ready.file);
      form.set("width", String(ready.width));
      form.set("height", String(ready.height));
      const item = await upload.mutateAsync(form);
      onPick({ src: item.src, alt: "" });
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : "That image couldn’t be uploaded. Try saving it as a JPG first.",
      );
    } finally {
      setBusy(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  const tile = (image: { src: string; alt: string }, extra?: React.ReactNode) => (
    <div key={image.src} className="group relative">
      <button
        type="button"
        onClick={() => onPick(image)}
        className={cn(
          "relative block w-full overflow-hidden rounded-lg ring-2 ring-offset-2 transition",
          current === image.src ? "ring-brand" : "ring-transparent hover:ring-brand/40",
        )}
        title={image.alt || image.src}
      >
        <img
          src={image.src}
          alt={image.alt}
          loading="lazy"
          className="aspect-[3/2] w-full bg-slate-100 object-cover"
        />
        {current === image.src ? (
          <span className="absolute right-1.5 top-1.5 grid size-6 place-items-center rounded-full bg-brand text-white">
            <Check className="size-3.5" />
          </span>
        ) : null}
      </button>
      <p className="mt-1 line-clamp-1 text-[0.72rem] text-slate-500">
        {image.alt || image.src.split("/").pop()}
      </p>
      {extra}
    </div>
  );

  return (
    <div
      className="fixed inset-0 z-[70] flex items-end justify-center sm:items-center sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <button
        type="button"
        className="absolute inset-0 bg-[rgb(51_74_118/0.18)] backdrop-blur-[2px]"
        onClick={onClose}
        aria-label="Close"
        tabIndex={-1}
      />
      <div className="relative flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-t-2xl bg-white shadow-2xl sm:rounded-2xl">
        <header className="flex items-center justify-between gap-3 border-b border-slate-200 px-5 py-4">
          <div>
            <h2 className="text-lg font-semibold text-brand-ink">{title}</h2>
            <p className="text-xs text-slate-500">
              Use real RAS project photos whenever you can—they build trust.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
            aria-label="Close"
          >
            <X className="size-5" />
          </button>
        </header>

        <div className="flex flex-wrap items-center gap-2 border-b border-slate-100 px-5 py-3">
          {(
            [
              ["library", `Project photos (${IMAGE_LIBRARY.length})`],
              ["uploads", `Uploads (${media.length})`],
              ["link", "Link"],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={cn(
                "rounded-full px-3 py-1.5 text-sm font-medium transition-colors",
                tab === id
                  ? "bg-brand text-white"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200",
              )}
            >
              {label}
            </button>
          ))}
          <div className="ml-auto">
            <input
              ref={fileRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/heic,image/heif,.heic,.heif"
              className="sr-only"
              onChange={(event) => void onFiles(event.target.files)}
            />
            <Button onClick={() => fileRef.current?.click()} disabled={busy} size="sm">
              {busy ? <Loader2 className="size-4 animate-spin" /> : <Upload className="size-4" />}
              {busy ? "Checking & uploading…" : "Upload a photo"}
            </Button>
          </div>
        </div>
        {error ? (
          <p className="border-b border-rose-100 bg-rose-50 px-5 py-2 text-sm text-rose-700">
            {error}
          </p>
        ) : null}

        <div
          className="flex-1 overflow-y-auto px-5 py-4"
          onDragOver={(event) => event.preventDefault()}
          onDrop={(event) => {
            event.preventDefault();
            void onFiles(event.dataTransfer.files);
          }}
        >
          {tab === "library" ? (
            <>
              <label className="relative mb-4 block">
                <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
                <input
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Search photos: crane, pump, night, hazmat, crew…"
                  className={cn(inputClass, "pl-9")}
                />
              </label>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                {library.map((image) => tile(image))}
              </div>
            </>
          ) : tab === "uploads" ? (
            media.length ? (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                {media.map((item) =>
                  tile(
                    { src: item.src, alt: item.alt },
                    <button
                      type="button"
                      onClick={() =>
                        window.confirm(
                          "Delete this image? Articles using it will show an empty frame.",
                        ) && remove.mutate(item.id)
                      }
                      className="absolute right-1.5 top-1.5 hidden rounded-md bg-white/90 p-1.5 text-rose-600 shadow group-hover:block"
                      aria-label="Delete image"
                    >
                      <Trash2 className="size-3.5" />
                    </button>,
                  ),
                )}
              </div>
            ) : (
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="flex w-full flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-200 px-6 py-14 text-center hover:border-brand/40 hover:bg-slate-50"
              >
                <ImagePlus className="size-8 text-slate-400" />
                <span className="mt-3 text-sm font-semibold text-brand-ink">
                  Drop a photo here or click to upload
                </span>
                <span className="mt-1 max-w-sm text-xs text-slate-500">
                  JPG, PNG, WebP or iPhone photos. Large photos are resized automatically, and every
                  upload is security-scanned.
                </span>
              </button>
            )
          ) : (
            <div className="max-w-xl space-y-3">
              <p className="text-sm text-slate-600">
                Paste a link to an image hosted on a secure (https) site you have rights to use.
              </p>
              <div className="flex gap-2">
                <span className="relative flex-1">
                  <Link2 className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
                  <input
                    value={link}
                    onChange={(event) => setLink(event.target.value)}
                    placeholder="https://…"
                    className={cn(inputClass, "pl-9")}
                  />
                </span>
                <Button
                  disabled={!/^https:\/\/\S+$/.test(link.trim())}
                  onClick={() => onPick({ src: link.trim(), alt: "" })}
                >
                  Use image
                </Button>
              </div>
              {/^https:\/\/\S+$/.test(link.trim()) ? (
                <img
                  src={link.trim()}
                  alt=""
                  className="max-h-64 rounded-lg border border-slate-200 object-contain"
                />
              ) : null}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
