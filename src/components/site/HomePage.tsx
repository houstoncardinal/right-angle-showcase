import { useEffect, useRef, useState, type RefObject } from "react";

import { altFor, srcSetFor } from "@/data/image-catalog";
import { PillarBand } from "./Landing";
import { pillars } from "./pillars";
import { TrustBadges } from "./Shared";
import { SiteImg } from "@/components/site/images/context";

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
    </div>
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
      <SiteImg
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
        </div>
      </div>
    </section>
  );
}
