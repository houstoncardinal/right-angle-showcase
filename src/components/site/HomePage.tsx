import { Link } from "@tanstack/react-router";
import { ArrowRight } from "@/components/site/icons";
import { useEffect, useRef, useState, type RefObject } from "react";

import { capabilities } from "@/data/capabilities";
import { altFor, srcSetFor } from "@/data/image-catalog";
import { markets } from "@/data/markets";
import { marketDetails } from "@/data/panels";
import { cn } from "@/lib/utils";
import { FederalCredentials } from "./FederalCredentials";
import { PanelStrip, PartnerBand, PillarBand } from "./Landing";
import { pillars } from "./pillars";
import { ButtonLink, Reveal, TrustBadges } from "./Shared";

export function HomePage() {
  return (
    // `.golden`: Fibonacci spacing, φ type scale and 1.618:1 splits (styles.css).
    <div className="golden">
      {/* The first screen: hero + credentials bar fill the viewport below the
          header exactly, so the bar's bottom edge meets the bottom of the screen. */}
      <div className="home-fold">
        <Hero />
        <TrustBadges />
      </div>
      <PillarBand
        id="divisions"
        eyebrow="One relationship."
        title="Six divisions. One accountable partner."
        lead="A multidisciplinary platform built to solve complex challenges and deliver lasting value."
        items={pillars.map((pillar) => {
          const Icon = pillar.icon;
          return {
            key: pillar.path,
            title: pillar.title,
            lines: pillar.lines,
            icon: <Icon className="size-14" />,
            to: pillar.path,
            ariaLabel: `${pillar.title}: ${pillar.lines.join(" ")}`,
          };
        })}
      />
      <PanelStrip
        id="markets"
        eyebrow="Our markets"
        title="Solutions for a more resilient tomorrow."
        lead="From mission-critical government and defense facilities to complex commercial and industrial environments, we deliver the people, expertise, and execution to keep our customers moving forward."
        label="Markets we serve"
        panels={markets.map((market) => ({
          key: market.path,
          title: market.title,
          tagline: market.card.summary,
          image: market.card.photos[0].src,
          imageAlt: market.card.photos[0].alt,
          secondImage: market.card.photos[1].src,
          secondImageAlt: market.card.photos[1].alt,
          to: market.path,
          tag: "Market",
          details: marketDetails(market),
        }))}
        action={{ label: "View all markets", to: "/markets" }}
      />
      <CapabilityIndex />
      <FederalCredentials
        placement="summary_home"
        id="credentials"
        className="border-t border-border bg-white"
        eyebrow="Credentials & compliance"
        title="Contract-ready."
        lead="From government and defense installations to industrial sites—trained crews and active federal registrations, ready to engage."
      />
      <PartnerBand />
    </div>
  );
}

/**
 * Every core capability, one tap away — water, the flagship, first.
 * Phones: a 2-column grid of compact tiles. Tablets/laptops: 4 columns of
 * stacked tiles. Wide screens: 4 columns of single-row tiles.
 */
function CapabilityIndex() {
  const ordered = [
    ...capabilities.filter((item) => item.id === "stormwater-water-systems"),
    ...capabilities.filter((item) => item.id !== "stormwater-water-systems"),
  ];
  const viewAll = (
    <Link
      to="/capabilities"
      className="group inline-flex min-h-11 items-center gap-2 font-display text-sm font-semibold uppercase tracking-[0.16em] text-brand underline-offset-4 hover:underline focus-visible:underline"
    >
      View all capabilities
      <ArrowRight
        className="size-4 transition-transform group-hover:translate-x-1 motion-reduce:transition-none"
        aria-hidden="true"
      />
    </Link>
  );
  return (
    <section
      id="all-capabilities"
      aria-labelledby="all-capabilities-title"
      className="scroll-mt-28 border-b border-border bg-tint"
    >
      <Reveal className="site-container py-9 sm:py-10 lg:py-12">
        <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
          <div>
            <p className="eyebrow tracking-[0.24em]">All eight core capabilities</p>
            <h2
              id="all-capabilities-title"
              className="mt-1 font-display text-[1.55rem] font-semibold uppercase leading-tight text-brand-ink sm:text-[1.75rem]"
            >
              Every capability, one accountable partner.
            </h2>
          </div>
          <div className="hidden sm:block">{viewAll}</div>
        </div>

        <ul className="mt-5 grid grid-cols-2 gap-px overflow-hidden rounded-md border border-border bg-border sm:mt-6 md:grid-cols-4">
          {ordered.map((capability, index) => {
            const Icon = capability.icon;
            const featured = index === 0;
            return (
              <li key={capability.id} className="min-w-0">
                <Link
                  to={capability.path}
                  className={cn(
                    "group flex h-full min-h-[6.5rem] flex-col gap-3 p-4 outline-none transition-colors focus-visible:ring-2 focus-visible:ring-inset sm:p-5 xl:min-h-[4.75rem] xl:flex-row xl:items-center xl:gap-4 xl:py-4",
                    featured
                      ? "bg-brand text-white hover:bg-primary-hover focus-visible:ring-white"
                      : "bg-white hover:bg-mist-soft/50 focus-visible:ring-brand",
                  )}
                >
                  <span className="flex items-center justify-between xl:contents">
                    <span
                      className={cn(
                        "grid size-9 shrink-0 place-items-center rounded-full xl:size-10",
                        featured ? "bg-white/15 text-white" : "bg-mist-soft text-brand",
                      )}
                    >
                      <Icon className="size-[1.15rem] xl:size-5" aria-hidden="true" />
                    </span>
                    <ArrowRight
                      className={cn(
                        "size-4 shrink-0 transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none xl:hidden",
                        featured ? "text-white" : "text-brand",
                      )}
                      aria-hidden="true"
                    />
                  </span>
                  <span
                    className={cn(
                      "min-w-0 flex-1 text-balance font-display text-[1.15rem] font-bold uppercase leading-[1.1] tracking-[0.02em] sm:text-[1.25rem]",
                      featured ? "text-white" : "text-brand-ink group-hover:text-brand",
                    )}
                  >
                    {featured ? (
                      <span className="mb-1 hidden text-[0.86rem] tracking-[0.2em] text-mist xl:block">
                        Highlighted above
                      </span>
                    ) : null}
                    {capability.title}
                  </span>
                  <ArrowRight
                    className={cn(
                      "hidden size-4 shrink-0 transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none xl:block",
                      featured ? "text-white" : "text-brand",
                    )}
                    aria-hidden="true"
                  />
                </Link>
              </li>
            );
          })}
        </ul>

        <div className="mt-3 flex justify-center sm:hidden">{viewAll}</div>
      </Reveal>
    </section>
  );
}

/* ---------------------------------------------------------------- Hero -- */

/** Most a scroll down can speed the footage up to (×); normal speed is 1×. */
const MAX_RATE = 2.5;
/** Extra speed for each pixel of recent downward scroll. */
const RATE_PER_PX = 0.012;
/** How fast recent scroll fades (per frame), so the speed eases back to 1×. */
const PUSH_DECAY = 0.95;
/** How quickly the playback speed follows the target (per frame, 0–1). */
const RATE_EASE = 0.08;
/** The last moments of the clip dissolve into its opening frame (seconds). */
const DISSOLVE = 0.9;

/** The video's opening frame, shown until the footage plays and under every loop. */
const POSTER = "/images/hero-sunrise-poster.jpg";

/**
 * The hero's background video. It only ever plays forward:
 *
 * - Left alone it plays at normal speed.
 * - Scrolling down gently fast-forwards it (up to 2.5×); the speed eases back
 *   to normal when scrolling stops. Scrolling up never rewinds it.
 * - At the end it dissolves into its opening frame (the poster image beneath)
 *   and starts again, so the loop never jumps or plays backwards.
 *
 * The poster paints first and the footage is attached only once the page has
 * finished loading, so the video never competes with the text, styles and
 * hero image for bandwidth. It is skipped entirely (the poster stays) for
 * reduced motion, "Stop animations", data saver and slow connections, and it
 * pauses while off-screen. This keeps the mobile Largest Contentful Paint fast.
 */
function HeroVideo({ section }: { section: RefObject<HTMLElement | null> }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [attached, setAttached] = useState(false);

  useEffect(() => {
    const connection = (
      navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }
    ).connection;
    // Data Saver or a slow (2G/3G) link keeps the still frame: the clip is several MB.
    const slow = /(^|-)2g|3g/.test(connection?.effectiveType ?? "");
    if (
      connection?.saveData ||
      slow ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }
    let timer: number | undefined;
    const attach = () => {
      timer = window.setTimeout(() => setAttached(true), 600);
    };
    if (document.readyState === "complete") attach();
    else window.addEventListener("load", attach, { once: true });
    return () => {
      window.removeEventListener("load", attach);
      window.clearTimeout(timer);
    };
  }, []);

  // <source> children added after the first render need an explicit load().
  useEffect(() => {
    if (attached) videoRef.current?.load();
  }, [attached]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    const root = document.documentElement;
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const isStill = () => media.matches || root.hasAttribute("data-a11y-still");

    let visible = true;
    let frame = 0;
    let lastY = window.scrollY;
    /** Recent downward scroll (px), fading each frame. */
    let push = 0;
    let rate = 1;
    let fading = false;

    const setRate = (value: number) => {
      const change = Math.abs(video.playbackRate - value);
      if (change > 0.02 || (value === 1 && change > 0)) video.playbackRate = value;
    };
    const fade = (to: 0 | 1, seconds: number) => {
      video.style.transition = seconds ? `opacity ${seconds}s linear` : "none";
      video.style.opacity = String(to);
    };
    const play = () => void video.play().catch(() => undefined);

    const tick = () => {
      frame = 0;
      if (isStill() || !visible) return;
      push *= PUSH_DECAY;
      if (push < 0.5) push = 0;
      const target = Math.min(MAX_RATE, 1 + push * RATE_PER_PX);
      rate += (target - rate) * RATE_EASE;
      if (Math.abs(rate - target) < 0.01) rate = target;
      setRate(rate);
      const length = Number.isFinite(video.duration) ? video.duration : 0;
      // Start the dissolve so it finishes as the last frame plays.
      if (length && !fading && !video.paused && (length - video.currentTime) / rate <= DISSOLVE) {
        fading = true;
        fade(0, DISSOLVE / Math.max(1, rate));
      }
      frame = requestAnimationFrame(tick);
    };
    const loop = () => {
      if (!frame) frame = requestAnimationFrame(tick);
    };

    const sync = () => {
      if (isStill() || !visible) {
        video.pause();
        cancelAnimationFrame(frame);
        frame = 0;
      } else {
        if (video.paused && !video.ended) play();
        loop();
      }
    };

    // The end: the poster (the opening frame) now shows through, so restart
    // from frame one and bring the footage back without a visible cut.
    const onEnded = () => {
      video.currentTime = 0;
      play();
    };
    const onRestarted = () => {
      if (!fading || video.currentTime > 0.5) return;
      fading = false;
      fade(1, 0);
    };

    const onScroll = () => {
      const y = window.scrollY;
      const dy = y - lastY;
      lastY = y;
      // Only scrolling down speeds the footage up; scrolling up changes nothing.
      if (dy > 0 && visible && !isStill()) {
        push = Math.min(push + dy, (MAX_RATE - 1) / RATE_PER_PX);
        loop();
      }
    };

    const io = new IntersectionObserver(([entry]) => {
      visible = Boolean(entry?.isIntersecting);
      sync();
    });
    if (section.current) io.observe(section.current);
    const attributes = new MutationObserver(sync);
    attributes.observe(root, { attributes: true, attributeFilter: ["data-a11y-still"] });
    media.addEventListener("change", sync);
    window.addEventListener("scroll", onScroll, { passive: true });
    video.addEventListener("ended", onEnded);
    video.addEventListener("seeked", onRestarted);
    video.addEventListener("playing", onRestarted);
    sync();

    return () => {
      io.disconnect();
      attributes.disconnect();
      media.removeEventListener("change", sync);
      window.removeEventListener("scroll", onScroll);
      video.removeEventListener("ended", onEnded);
      video.removeEventListener("seeked", onRestarted);
      video.removeEventListener("playing", onRestarted);
      cancelAnimationFrame(frame);
    };
  }, [section]);

  // Pinned toward the top so mostly the bottom of the clip is trimmed; the
  // right edge is favoured where the frame is cropped sideways, keeping the
  // worker and the RAS vest in view. Phones: framed on the worker at the right.
  const fit = "absolute inset-0 size-full object-cover object-[91%_50%] md:object-[100%_38%]";
  return (
    <div className="absolute inset-0 -z-20 overflow-hidden">
      {/* The opening frame as a responsive image (phones get a small WebP);
          the video has no poster of its own and covers it once it plays. */}
      <img
        src={POSTER}
        srcSet={srcSetFor(POSTER)}
        sizes="100vw"
        alt={altFor(POSTER)}
        fetchPriority="high"
        decoding="async"
        className={fit}
      />
      <video
        ref={videoRef}
        className={fit}
        autoPlay
        muted
        playsInline
        preload="metadata"
        aria-hidden="true"
        tabIndex={-1}
        disablePictureInPicture
      >
        {attached ? (
          <>
            <source src="/hero-sunrise-720.mp4" type="video/mp4" media="(max-width: 767px)" />
            <source src="/hero-sunrise-1080.mp4" type="video/mp4" />
          </>
        ) : null}
      </video>
    </div>
  );
}

/**
 * The homepage hero. On tablets and up the band is sized from the viewport
 * width (33vw, at least 28rem) and the footage is framed 38% down, so a little
 * sky and a little ground are trimmed while the RAS logo on the vest (77–92%
 * across, 55–68% down the frame) stays in view and clear of the copy.
 */
function Hero() {
  const ref = useRef<HTMLElement>(null);
  return (
    <section
      ref={ref}
      aria-label="Right Angle Solutions"
      className="home-hero surface-dark relative isolate flex items-center overflow-hidden bg-navy-deep"
    >
      <HeroVideo section={ref} />
      {/* A light left-to-right gradient behind the copy, as on every other
          hero; the footage on the right (and the vest logo) stays clear.
          Phones run the copy full width, so their gradient reaches further. */}
      <div className="home-hero-shade absolute inset-0 -z-10 md:hidden" aria-hidden="true" />
      <div className="hero-overlay absolute inset-0 -z-10 hidden md:block" aria-hidden="true" />

      <div className="site-container relative">
        <div className="home-hero__copy">
          <p className="home-hero__eyebrow animate-in fade-in slide-in-from-bottom-3 duration-700">
            <span aria-hidden="true" />
            Complex challenges. Real solutions.
          </p>
          <h1 className="home-hero__title display-title animate-in fade-in slide-in-from-bottom-4 delay-150 duration-700 fill-mode-both">
            <span className="block">
              Built for
              <br />
              what’s next.
            </span>
            {/* What RAS does, on one line as wide as the headline (still part of the H1). */}
            <span className="home-hero__services">
              <span>Facility services</span>
              <span className="sr-only">, </span>
              <span className="home-hero__sep" aria-hidden="true" />
              <span>Construction</span>
              <span className="sr-only">, and </span>
              <span className="home-hero__sep" aria-hidden="true" />
              <span>24/7 emergency response</span>
            </span>
          </h1>
          <p className="home-hero__lede animate-in fade-in slide-in-from-bottom-3 delay-300 duration-700 fill-mode-both">
            Right Angle Solutions delivers integrated construction, technical services, and
            workforce solutions to the most demanding commercial, industrial, and government
            organizations.
          </p>
          <div className="hero-cta home-hero__cta animate-in fade-in slide-in-from-bottom-3 delay-500 duration-700 fill-mode-both">
            <ButtonLink to="/capabilities" className="home-hero__button">
              Our capabilities
            </ButtonLink>
            <ButtonLink
              to="/contact"
              hash="partner"
              variant="outline"
              className="home-hero__button backdrop-blur-[2px]"
            >
              Partner with RAS
            </ButtonLink>
          </div>
        </div>
      </div>
    </section>
  );
}
