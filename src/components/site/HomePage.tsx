import { Link } from "@tanstack/react-router";
import { ArrowRight } from "@/components/site/icons";
import { useEffect, useRef, useState, type RefObject } from "react";

import { capabilities } from "@/data/capabilities";
import { altFor, srcSetFor } from "@/data/image-catalog";
import { markets } from "@/data/markets";
import { marketDetails, waterDetails } from "@/data/panels";
import { cn } from "@/lib/utils";
import { FederalCredentials } from "./FederalCredentials";
import { PanelStrip, PartnerBand, PillarBand, type Panel } from "./Landing";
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
          image: market.card.image.src,
          imageAlt: market.card.image.alt,
          to: market.path,
          tag: "Market",
          details: marketDetails(market),
        }))}
        action={{ label: "View all markets", to: "/markets" }}
      />
      <WaterBand />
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

/* ---------------------------------------------------------- Water band -- */

const field = (name: string) => `/images/field/${name}.jpg`;

/** Capability highlight: water, wastewater and water reuse — one of the eight core capabilities, featured on the homepage. */
const waterPanels: Panel[] = [
  {
    key: "water-systems",
    title: "Water Systems",
    tagline: "Pumps, pump stations and pipelines—installed, maintained and kept running.",
    image: field("pump-install-crew"),
    imageAlt: "RAS crews rigging and installing a process pump at a treatment facility",
    to: "/capabilities/stormwater-water-systems",
    tag: "Water",
    details: waterDetails("systems"),
  },
  {
    key: "wastewater",
    title: "Wastewater Management",
    tagline: "Treatment plants, lift stations and discharge compliance—kept running.",
    image: field("wastewater-plant-crane"),
    imageAlt: "RAS crews and a crane at a wastewater treatment plant",
    to: "/divisions/sustainables",
    hash: "water-wastewater-reuse",
    tag: "Wastewater",
    details: waterDetails("wastewater"),
  },
  {
    key: "water-reuse",
    title: "Water Reuse",
    tagline: "Membrane filtration and reuse systems that turn wastewater into a resource.",
    image: field("membrane-cassette"),
    imageAlt: "A technician beside a membrane filtration cassette at a treatment tank",
    to: "/markets/sustainability",
    tag: "Reuse",
    details: waterDetails("reuse"),
  },
  {
    key: "stormwater",
    title: "Stormwater",
    tagline: "Drainage, NPDES compliance and storm systems that perform when it rains.",
    image: field("storm-drain-inlet"),
    imageAlt: "A new storm drain inlet set in rock landscaping",
    to: "/divisions/sustainables",
    hash: "stormwater-water",
    tag: "Stormwater",
    details: waterDetails("stormwater"),
  },
];

function WaterBand() {
  return (
    <PanelStrip
      id="water"
      tone="light"
      eyebrow="Capability highlight · Water & wastewater"
      title="Critical water infrastructure, managed end to end."
      lead="One of our eight core capabilities: RAS builds, maintains and restores the water systems, wastewater treatment and water reuse infrastructure that facilities and communities depend on—and keeps it compliant."
      label="Water and wastewater services"
      panels={waterPanels}
      action={{
        label: "Explore water & wastewater",
        to: "/capabilities/stormwater-water-systems",
      }}
      accent
    />
  );
}

/**
 * Every core capability, one tap away — the one highlighted above first.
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

/** Scroll-to-footage rates (seconds per pixel): never slower or faster than this. */
const RATE_MIN = 1 / 150;
const RATE_MAX = 1 / 40;
/** How quickly the playhead catches up with the scroll (per frame, 0–1). */
const EASE = 0.14;
/** Stay this far inside either end of the clip. */
const EDGE = 0.08;
/** Footage speed while the visitor scrolls down (×). */
const FAST = 3;
/** Fastest catch-up when a quick scroll needs the footage to keep pace (×). */
const FAST_MAX = 16;

/** The video's opening frame, shown until the footage plays. */
const POSTER = "/images/hero-video-poster.jpg";

/**
 * The hero's background video, treated as a scroll-linked animation. The
 * whole clip plays, from its first frame.
 *
 * - Left alone it plays forward, then glides back through the footage
 *   (a "boomerang"), so it never cuts from the last frame to the first.
 * - Scrolling down fast-forwards it at 3×, timed so the final frame (where
 *   it turns around) lands just as the bottom of the hero leaves the screen:
 *   the speed eases up or down around 3× to keep pace with the scroll. If it
 *   is already on its way back, scrolling down speeds the rewind to 3×.
 * - Scrolling up rewinds it with the scroll, toward the opening frames.
 * - When scrolling stops, it carries on at normal speed in the direction it
 *   was moving.
 *
 * The files carry a keyframe every third of a second, so seeking (and the
 * reverse half of the boomerang) stays smooth. The video pauses off-screen
 * and stays on its poster frame for reduced motion, "Stop animations" and
 * data saver.
 *
 * The poster paints first and the footage is attached only once the page has
 * finished loading, so the video never competes with the text, styles and
 * hero image for bandwidth (it is skipped entirely for reduced motion and
 * data saver). This keeps the mobile Largest Contentful Paint fast.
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
    const saveData = Boolean(
      (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData,
    );
    const isStill = () => media.matches || root.hasAttribute("data-a11y-still") || saveData;

    let visible = true;
    let mode: "forward" | "reverse" | "scrub" | "fast" = "forward";
    let lastY = window.scrollY;
    /** Speed of the rewind half of the boomerang (×): 3 while scrolling down. */
    let reverseSpeed = 1;
    let settling = false;
    let frame = 0;
    let last = 0;
    let idle: number | undefined;
    // Scroll anchoring: footage time `anchorT` at scroll position `anchorY`,
    // with separate rates below and above the anchor.
    let anchorY = 0;
    let anchorT = 0;
    let rateDown = RATE_MAX;
    let rateUp = RATE_MAX;
    // Unwrapped (virtual) times; shown through `reflect` so the ends bounce.
    let target = 0;
    let head = 0;
    let reverseT = 0;

    const duration = () => (Number.isFinite(video.duration) ? video.duration : 0);
    /** First frame in play. */
    const lo = () => EDGE;
    const clampRate = (value: number) => Math.min(RATE_MAX, Math.max(RATE_MIN, value));
    const reflect = (time: number) => {
      const span = duration() - EDGE - lo();
      if (span <= 0) return time;
      const period = span * 2;
      const m = (((time - lo()) % period) + period) % period;
      return lo() + (m <= span ? m : period - m);
    };
    const seek = (time: number) => {
      if (!video.seeking && Math.abs(video.currentTime - time) > 0.012) video.currentTime = time;
    };
    const headerHeight = () =>
      parseFloat(getComputedStyle(root).getPropertyValue("--header-h")) || 0;
    /** The scroll position at which the hero has fully left the screen. */
    const exitY = () => {
      const el = section.current;
      if (!el) return window.innerHeight;
      return el.getBoundingClientRect().bottom + window.scrollY - headerHeight();
    };

    /** The turnaround lands this far (px) before the hero's bottom edge leaves. */
    const turnMargin = () =>
      Math.min(170, (section.current?.getBoundingClientRect().height ?? 0) * 0.24);

    const loop = () => {
      if (!frame) frame = requestAnimationFrame(tick);
    };
    const setRate = (rate: number) => {
      if (Math.abs(video.playbackRate - rate) > 0.05) video.playbackRate = rate;
    };
    const playForward = () => {
      // play() on a finished clip restarts it from 0: turn around instead.
      if (video.ended) return playReverse();
      mode = "forward";
      setRate(1);
      if (video.preload !== "auto") video.preload = "auto";
      if (duration() && video.currentTime < lo() - 0.05) video.currentTime = lo();
      void video.play().catch(() => undefined);
      loop();
    };
    const playReverse = () => {
      mode = "reverse";
      video.pause();
      setRate(1);
      reverseT = video.currentTime;
      loop();
    };
    const sync = () => {
      if (isStill() || !visible) {
        video.pause();
        cancelAnimationFrame(frame);
        frame = 0;
        last = 0;
      } else if (mode === "forward") playForward();
      else loop();
    };

    const tick = (now: number) => {
      frame = 0;
      const dt = last ? Math.min(0.1, (now - last) / 1000) : 0;
      last = now;
      if (isStill() || !visible) {
        last = 0;
        return;
      }
      const length = duration();
      if (!length) return loop();

      if (mode === "fast") {
        // Fast-forward: 3× by default, nudged so the footage reaches its
        // last frame as the hero's bottom edge leaves the screen.
        if (settling) {
          settling = false;
          playForward();
          return;
        }
        const end = length - EDGE;
        if (video.ended || video.currentTime >= end - 0.06) {
          // The turnaround: glide back, at 3× while the scroll continues.
          playReverse();
          reverseSpeed = FAST;
          return;
        }
        const desired = Math.min(end, anchorT + (window.scrollY - anchorY) * rateDown);
        const behind = desired - video.currentTime;
        // A quick flick outruns any playback speed: jump to keep pace.
        if (behind > 1.2) video.currentTime = Math.min(desired - 0.4, end - 0.05);
        setRate(Math.min(FAST_MAX, Math.max(1, FAST + behind * 2)));
        if (video.paused && !video.ended) void video.play().catch(() => undefined);
      } else if (mode === "scrub") {
        head += (target - head) * EASE;
        const settled = Math.abs(target - head) < 0.025;
        if (settled) head = target;
        seek(reflect(head));
        if (settled && settling) {
          settling = false;
          // Carry on in the direction the footage was last moving.
          const span = length - EDGE - lo();
          const m = (((head - lo()) % (span * 2)) + span * 2) % (span * 2);
          const movingBack = m > span;
          if (movingBack || video.currentTime > length - EDGE - 0.3) playReverse();
          else playForward();
          return;
        }
      } else if (mode === "reverse") {
        if (settling) {
          settling = false;
          reverseSpeed = 1;
        }
        reverseT -= dt * reverseSpeed;
        if (reverseT <= lo()) {
          seek(lo());
          playForward();
          return;
        }
        seek(reverseT);
      } else if (!video.paused && video.currentTime >= length - EDGE - 0.04) {
        // End of the clip: glide back instead of cutting to the start.
        playReverse();
        return;
      }
      loop();
    };

    const onScroll = () => {
      const y = window.scrollY;
      const dy = y - lastY;
      lastY = y;
      if (isStill() || !visible || !duration() || !dy) return;
      const length = duration();
      if (dy > 0) {
        if (mode === "reverse") {
          // Already rewinding (just turned around): rewind at 3× instead.
          reverseSpeed = FAST;
        } else if (mode !== "fast") {
          mode = "fast";
          anchorY = y;
          anchorT = video.currentTime;
          // Land the turnaround while a sliver of the hero is still on screen.
          const room = exitY() - turnMargin() - y;
          rateDown = room > 40 ? Math.max(0, (length - EDGE - anchorT) / room) : 0;
          if (!video.ended) void video.play().catch(() => undefined);
        }
      } else {
        if (mode !== "scrub") {
          mode = "scrub";
          video.pause();
          setRate(1);
          anchorY = y;
          anchorT = video.currentTime;
          head = target = anchorT;
          rateUp = anchorY > 40 ? clampRate((anchorT - lo()) / anchorY) : RATE_MAX;
        }
        target = anchorT - (anchorY - y) * rateUp;
      }
      settling = false;
      loop();
      window.clearTimeout(idle);
      idle = window.setTimeout(() => {
        settling = true;
        loop();
      }, 160);
    };

    const onEnded = () => {
      if (mode === "forward") playReverse();
    };
    // Open on the first frame.
    const onMetadata = () => {
      if (video.currentTime < lo() - 0.05) video.currentTime = lo();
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
    video.addEventListener("loadedmetadata", onMetadata);
    if (video.readyState >= 1) onMetadata();
    sync();

    return () => {
      io.disconnect();
      attributes.disconnect();
      media.removeEventListener("change", sync);
      window.removeEventListener("scroll", onScroll);
      video.removeEventListener("ended", onEnded);
      video.removeEventListener("loadedmetadata", onMetadata);
      window.clearTimeout(idle);
      cancelAnimationFrame(frame);
    };
  }, [section]);

  // Pinned to the top so only the bottom of the clip is trimmed; the right
  // edge is favoured where the frame is cropped sideways, keeping the vest in view.
  // Phones: the clip fills the whole hero, framed on the worker at the right.
  const fit = "absolute inset-0 size-full object-cover object-[93%_50%] md:object-[100%_38%]";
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
            <source src="/hero-720.mp4" type="video/mp4" media="(max-width: 767px)" />
            <source src="/hero.mp4" type="video/mp4" />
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
            {/* What RAS does, read as three clear services (still part of the H1). */}
            <span className="home-hero__services">
              <span>Facility services</span>
              <span className="sr-only">, </span>
              <span>Construction</span>
              <span className="sr-only">, and </span>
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
