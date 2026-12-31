/**
 * Image swaps from /admin › Images, applied to every page.
 *
 * The root route reads the saved swaps on every server render, so a removed
 * photo is gone from the very next page load, and open pages refresh within
 * seconds (live updates), when the tab regains focus, and every 30 seconds.
 * Render site images with <SiteImg> instead of <img>: it shows the
 * replacement (with its own srcset and alt text) or nothing for a hidden
 * logo, and tags the element with the original path so the admin page scan
 * can tell where each image appears.
 */
import { queryOptions, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  type ImgHTMLAttributes,
  type ReactNode,
} from "react";

import { srcSetFor } from "@/data/image-catalog";
import { getPublicImages } from "@/lib/images/api";
import { EMPTY_PUBLIC, type PublicImages, type Swap } from "@/lib/images/model";

export const imagesQuery = queryOptions({
  queryKey: ["public-images"] as const,
  queryFn: () => getPublicImages(),
  staleTime: 15_000,
  refetchOnWindowFocus: true,
  refetchInterval: 30_000,
  refetchIntervalInBackground: false,
  retry: 1,
});

/** Same-browser signal from /admin › Images after every save. */
export const IMAGES_CHANNEL = "ras-images";

const Context = createContext<PublicImages>(EMPTY_PUBLIC);

export function ImagesProvider({
  initial,
  children,
}: {
  initial: PublicImages | undefined;
  children: ReactNode;
}) {
  const seed = initial ?? EMPTY_PUBLIC;
  const client = useQueryClient();
  const { data } = useQuery({
    ...imagesQuery,
    initialData: seed,
    initialDataUpdatedAt: Date.parse(seed.updatedAt) || 0,
  });

  useEffect(() => {
    if (typeof BroadcastChannel === "undefined") return;
    const channel = new BroadcastChannel(IMAGES_CHANNEL);
    channel.onmessage = () => void client.invalidateQueries({ queryKey: imagesQuery.queryKey });
    return () => channel.close();
  }, [client]);

  // A failed refresh keeps the last swaps on screen.
  const lastGood = useRef<PublicImages>(seed);
  const current = data ?? seed;
  if (current.status === "live") lastGood.current = current;
  return <Context.Provider value={lastGood.current}>{children}</Context.Provider>;
}

/** The swap saved for an image, if any. */
export function useImageSwap(src: string | undefined): Swap | undefined {
  const { swaps } = useContext(Context);
  return src ? swaps[src] : undefined;
}

/** Tells whether an image was hidden in /admin (for lists of logos). */
export function useHiddenImages() {
  const { swaps } = useContext(Context);
  return useCallback((src: string) => swaps[src]?.src === null, [swaps]);
}

/** The path that actually shows for an image (for credits, links, etc.). */
export function useShownImage(src: string): string | null {
  const swap = useImageSwap(src);
  return swap ? swap.src : src;
}

type Props = Omit<ImgHTMLAttributes<HTMLImageElement>, "src"> & { src: string };

/**
 * A site image that follows /admin › Images: replaced photos show their
 * replacement, hidden logos render nothing. Decorative images (alt="")
 * stay decorative.
 */
export function SiteImg({ src, srcSet, alt, ...rest }: Props) {
  const swap = useImageSwap(src);
  if (!swap) return <img {...rest} src={src} srcSet={srcSet} alt={alt} data-img={src} />;
  if (swap.src === null) return null;
  return (
    <img
      {...rest}
      src={swap.src}
      srcSet={srcSet === undefined ? undefined : srcSetFor(swap.src)}
      alt={alt === "" ? "" : swap.alt}
      data-img={src}
      {...(swap.src !== src ? { "data-img-shown": swap.src } : {})}
    />
  );
}
