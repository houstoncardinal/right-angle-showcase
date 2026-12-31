/**
 * Data hooks for /admin › Images. Every save returns the whole updated set,
 * which replaces the admin copy and this tab's website copy, and signals
 * other open tabs of the site (same browser) to refresh now. Every other
 * visitor's page swaps the image within seconds (live updates).
 */
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback, useRef, useState } from "react";

import { IMAGES_CHANNEL, imagesQuery } from "@/components/site/images/context";
import { uploadBlogImage } from "@/lib/blog-api";
import {
  deleteImageUpload,
  getAdminImages,
  replaceSiteImage,
  restoreSiteImage,
  saveImageUsage,
  setImageDescription,
} from "@/lib/images/api";
import {
  toPublic,
  type ChangeSource,
  type ImageSet,
  type SwapMode,
  type UsageReport,
} from "@/lib/images/model";
import { prepareImage } from "./blog-data";
import { scanSite } from "./images-scan";

export const ADMIN_IMAGES_KEY = ["admin-images"] as const;
export type AdminImages = Awaited<ReturnType<typeof getAdminImages>>;

export function useAdminImages() {
  return useQuery({
    queryKey: ADMIN_IMAGES_KEY,
    queryFn: () => getAdminImages(),
    refetchInterval: 30_000,
  });
}

type Result = { ok: true; set: ImageSet } | { ok: false; message: string };

function useAction<A>(send: (input: A) => Promise<Result>) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async (input: A) => {
      const result = await send(input);
      if (!result.ok) throw new Error(result.message);
      return result.set;
    },
    onSuccess: (set) => {
      client.setQueryData<AdminImages>(ADMIN_IMAGES_KEY, (previous) =>
        previous ? { ...previous, set } : previous,
      );
      client.setQueryData(imagesQuery.queryKey, toPublic(set));
      void client.invalidateQueries({ queryKey: ADMIN_IMAGES_KEY });
      if (typeof BroadcastChannel !== "undefined") {
        const channel = new BroadcastChannel(IMAGES_CHANNEL);
        channel.postMessage({ version: set.version });
        channel.close();
      }
    },
  });
}

export type ReplaceInput = {
  src: string;
  replacement: string | null;
  mode: SwapMode;
  alt?: string;
  reason?: string;
  /** Who is making this change, when it isn't the hook's actor (review mode asks first). */
  actor?: string;
};

/** Every change records who made it and where (admin, or the client in review mode). */
export function useImageActions(actor: string, via: ChangeSource = "admin") {
  return {
    replace: useAction(({ actor: by, ...input }: ReplaceInput) =>
      replaceSiteImage({ data: { alt: "", reason: "", ...input, via, actor: by || actor } }),
    ),
    restore: useAction((input: string | { src: string; actor: string }) =>
      restoreSiteImage({
        data:
          typeof input === "string"
            ? { src: input, via, actor }
            : { src: input.src, via, actor: input.actor || actor },
      }),
    ),
    describe: useAction((input: { src: string; alt: string }) =>
      setImageDescription({ data: { ...input, actor } }),
    ),
    remove: useAction((src: string) => deleteImageUpload({ data: { src, actor } })),
  };
}

/**
 * Uploads photos to the media library (resized for the web and scanned on
 * the server). They appear in the gallery at once, ready to place.
 */
export function useUploadPhotos() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async ({ files, alt = "" }: { files: File[]; alt?: string }) => {
      const saved: { src: string; name: string }[] = [];
      const failed: string[] = [];
      for (const file of files) {
        try {
          if (!file.type.startsWith("image/") && !/\.(heic|heif)$/i.test(file.name))
            throw new Error("not a photo");
          const ready = await prepareImage(file);
          if (ready.file.size > 8 * 1024 * 1024) throw new Error("too large");
          const form = new FormData();
          form.set("file", ready.file);
          form.set("width", String(ready.width));
          form.set("height", String(ready.height));
          form.set("alt", alt);
          const item = await uploadBlogImage({ data: form });
          saved.push({ src: item.src, name: item.name });
        } catch {
          failed.push(file.name);
        }
      }
      return { saved, failed };
    },
    onSettled: () => client.invalidateQueries({ queryKey: ADMIN_IMAGES_KEY }),
  });
}

/** Runs the page scan with progress, and saves the result for everyone. */
export function useImageScan(actor: string) {
  const client = useQueryClient();
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const [error, setError] = useState("");
  const running = useRef<AbortController | null>(null);

  const run = useCallback(async () => {
    if (running.current) return;
    const data = client.getQueryData<AdminImages>(ADMIN_IMAGES_KEY);
    const controller = new AbortController();
    running.current = controller;
    setError("");
    try {
      const hidden = Object.values(data?.set.overrides ?? {})
        .filter((override) => override.replacement === null)
        .map((override) => override.src);
      const report = await scanSite({
        by: actor,
        previous: data?.usage ?? ({ uses: {} } as UsageReport),
        keep: hidden,
        onProgress: (done, total) => setProgress({ done, total }),
        signal: controller.signal,
      });
      const saved = await saveImageUsage({ data: report });
      client.setQueryData<AdminImages>(ADMIN_IMAGES_KEY, (previous) =>
        previous ? { ...previous, usage: saved } : previous,
      );
    } catch (caught) {
      if (!(caught instanceof DOMException && caught.name === "AbortError"))
        setError(caught instanceof Error ? caught.message : "The scan didn’t finish.");
    } finally {
      running.current = null;
      setProgress(null);
    }
  }, [actor, client]);

  const stop = useCallback(() => running.current?.abort(), []);
  return { run, stop, progress, error };
}
