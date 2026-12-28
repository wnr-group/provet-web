"use client";

import Link from "next/link";
import { ArrowRight, ShieldCheck, Pause, Play } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { AnimatePresence, motion, useScroll, useTransform } from "framer-motion";
import clsx from "clsx";
import Counter from "@/components/motion/Counter";
import { useMotionEnv } from "@/components/motion/MotionProvider";
import SiteImage from "@/components/ui/SiteImage";
import { EASE } from "@/lib/motion";
import { useSiteText } from "@/components/SiteTextProvider";

// Requested at full-bleed width now that the image spans the viewport rather
// than sitting in a ~450px card.
const HERO_FALLBACK =
  "https://images.unsplash.com/photo-1589922583749-6b8473a85048?auto=format&fit=crop&w=1920&h=1080&q=80";

// The banner is admin-uploaded, so it can be any photo - light, busy, or
// low-contrast. These two layers guarantee the white text stays readable over
// whatever is behind it: a vertical wash on narrow screens (where the text
// sits over the middle of the image) and a left-weighted one from `sm` up
// (where the text occupies the left half and the photo should stay visible on
// the right). From `sm` the shade covers only the text column and fades out
// by the middle, so the right half shows the photo at full strength; a soft
// text shadow on the headline and intro carries legibility where it thins.
// Arbitrary values rather than `bg-gradient-to-*` so the direction switch is
// explicit and version-proof.
const OVERLAY_GRADIENT =
  "bg-[linear-gradient(to_bottom,rgba(21,18,48,0.62),rgba(21,18,48,0.45)_50%,rgba(21,18,48,0.72))] " +
  "sm:bg-[linear-gradient(to_right,rgba(21,18,48,0.86),rgba(21,18,48,0.6)_32%,rgba(21,18,48,0.15)_58%,transparent_78%)]";

// The badge and figures come from the "hero-stats" block in Admin > Website
// Content > Homepage (lib/homeContent.js), passed in by the page; these are
// the fallbacks. `badge` null or `stats` empty leaves that part out.
const STATS = [
  { value: "250+", label: "Products" },
  { value: "15+", label: "Years Experience" },
  { value: "1,200+", label: "Clinics Served" },
];

// How long a photo slide holds. A video slide holds until its video ends, but
// no longer than VIDEO_MAX_HOLD, so a long upload can't take the banner over.
const PHOTO_HOLD = 6000;
const VIDEO_MAX_HOLD = 30000;
// The slide (counting from 0, so the 9th) whose video plays once and then
// shows its poster image.
const POSTER_AFTER_PLAY_SLIDE = 8;
// A video that hasn't started (or has stopped moving) for this long - a slow
// connection, a blocked autoplay - gives up and its slide carries on as a
// photo slide on its poster, so the slider never hangs on a black frame.
const VIDEO_START_TIMEOUT = 5000;
// How often a playing video is checked for progress.
const WATCH_EVERY = 500;

// A connection to spare: the data-saver flag (Chrome/Android) or a 2G/3G
// link. Read once; it rarely changes while the page is open.
const subscribeNever = () => () => {};
const readLiteConnection = () => {
  const c = navigator.connection;
  return Boolean(c?.saveData) || /2g|3g/.test(c?.effectiveType || "");
};

// The video waits for the page's own load to finish, so the poster (the
// largest paint) and the rest of the page never queue behind a few MB of it.
const subscribeLoad = (onChange) => {
  window.addEventListener("load", onChange);
  return () => window.removeEventListener("load", onChange);
};
const readLoaded = () => document.readyState === "complete";

const subscribeVisibility = (onChange) => {
  document.addEventListener("visibilitychange", onChange);
  return () => document.removeEventListener("visibilitychange", onChange);
};
const readVisible = () => document.visibilityState === "visible";

// A phone-width screen (below Tailwind's `sm`). The server renders the wide
// layout; a phone switches over once the page hydrates.
const PHONE_QUERY = "(max-width: 639px)";
const subscribePhone = (onChange) => {
  const query = window.matchMedia(PHONE_QUERY);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
};
const readPhone = () => window.matchMedia(PHONE_QUERY).matches;

export default function Hero({ banners = [], badge = "Trusted by veterinarians nationwide", stats = STATS }) {
  const t = useSiteText();
  const phone = useSyncExternalStore(subscribePhone, readPhone, () => false);
  const slides = useMemo(
    () =>
      banners.length
        ? banners.map((b) => (phone && PHONE_VIDEOS[b.video] ? { ...b, video: PHONE_VIDEOS[b.video] } : b))
        : [
            {
              id: "default",
              title: "Quality Veterinary Medicine You Can Trust",
              subtitle:
                "Antibiotics, vaccines, supplements and therapeutic solutions formulated for better animal health outcomes.",
              image: HERO_FALLBACK,
              ctaText: t("hero.defaultButton"),
              ctaLink: "/products",
            },
          ],
    [banners, t, phone]
  );

  const [active, setActive] = useState(0);
  const sectionRef = useRef(null);
  const { isMobile, reduced } = useMotionEnv();

  // Hero identity: the banner drifts and fades against the scroll while the
  // copy stays put, so the section has depth as you leave it. Off on mobile
  // and under reduced motion - it is the only per-frame scroll work on the
  // page, and a phone is where that costs most.
  const { scrollYProgress } = useScroll({ target: sectionRef, offset: ["start start", "end start"] });
  const parallaxY = useTransform(scrollYProgress, [0, 1], ["0%", "18%"]);
  const copyFade = useTransform(scrollYProgress, [0, 0.75], [1, 0]);
  const flat = isMobile || reduced;

  const slide = slides[active];
  const next = slides[(active + 1) % slides.length];

  // Nothing plays or counts down while the hero is scrolled away or the tab
  // is in the background: the visitor comes back to the slide they left.
  const [inView, setInView] = useState(true);
  useEffect(() => {
    const io = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting));
    io.observe(sectionRef.current);
    return () => io.disconnect();
  }, []);
  const pageVisible = useSyncExternalStore(subscribeVisibility, readVisible, () => true);
  const onScreen = inView && pageVisible;
  // The visitor's pause button: holds the slide and its video.
  const [paused, setPaused] = useState(false);

  // A slide is a photo or a video (Admin > Banners). A video slide shows its
  // image (the poster) at once and fades its video in over it once playing -
  // unless the visitor asked for reduced motion or to save data, or the video
  // fails, is blocked or is too slow to start: then the poster stays and the
  // slide behaves exactly like a photo slide.
  const lite = useSyncExternalStore(subscribeNever, readLiteConnection, () => false);
  const loaded = useSyncExternalStore(subscribeLoad, readLoaded, () => false);
  const [failed, setFailed] = useState(() => new Set());
  const fail = useCallback((src) => setFailed((f) => (f.has(src) ? f : new Set(f).add(src))), []);
  const wantsVideo = Boolean(slide.video) && !reduced && !lite && !failed.has(slide.video);
  const mountsVideo = wantsVideo && loaded;
  // The video now showing (it fades in on its first frame).
  const [playingSrc, setPlayingSrc] = useState(null);
  // The 9th slide's video plays once and then gives way to its poster, which
  // holds for the usual photo time before the slider moves on. It plays again
  // each time the slider comes back to it.
  const playsOnce = Boolean(slide.video) && active === POSTER_AFTER_PLAY_SLIDE;
  const [endedSrc, setEndedSrc] = useState(null);
  const ended = playsOnce && endedSrc === slide.video;
  const videoPlaying = mountsVideo && playingSrc === slide.video && !ended;
  // Slides that share one video (every slide set to the same Provet video)
  // play it as one continuous background: it keeps running, looping, while
  // the headline, text and button change over it on the photo timer.
  const continues = wantsVideo && slides.length > 1 && next.video === slide.video;
  // Who moves the slider on: the video's own end, or the photo clock.
  const videoTimed = wantsVideo && !continues && !ended;
  const rotates = slides.length > 1 && !reduced && !paused && onScreen;

  // Every slide change goes through here, so the clock, the progress bar and
  // the video handlers below always agree on which slide is current.
  const activeRef = useRef(0);
  const elapsed = useRef(0);
  const barRef = useRef(null);
  const paintBar = (p) => {
    if (barRef.current) barRef.current.style.transform = `scaleX(${p})`;
  };
  const goTo = useCallback(
    (i) => {
      // Arriving at a different video starts it fresh: the last pass's
      // playing/stalled state doesn't carry over, and a video that gave up
      // last time (a stall, a blocked play, a slow start) gets another try,
      // so every pass of the slider plays it again. Slides sharing one video
      // keep it running, so they skip this.
      if (slides[i].video && slides[i].video !== slides[activeRef.current].video) {
        setPlayingSrc(null);
        setEndedSrc(null);
        setFailed((f) => (f.has(slides[i].video) ? new Set([...f].filter((s) => s !== slides[i].video)) : f));
      }
      activeRef.current = i;
      elapsed.current = 0;
      setActive(i);
    },
    [slides]
  );
  const goNext = useCallback(() => goTo((activeRef.current + 1) % slides.length), [goTo, slides.length]);

  // The photo clock: six seconds of time actually on screen and unpaused (it
  // stops and resumes rather than restarting), drawn into the active dot.
  useEffect(() => {
    if (!rotates || videoTimed) return;
    let frame;
    let last = performance.now();
    const tick = (now) => {
      elapsed.current += now - last;
      last = now;
      const p = Math.min(elapsed.current / PHOTO_HOLD, 1);
      if (barRef.current) barRef.current.style.transform = `scaleX(${p})`;
      if (p >= 1) return goNext();
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [active, rotates, videoTimed, goNext]);

  // The current slide's video element. A callback ref with a cleanup, not a
  // plain ref: a slide fading out still holds its own <video> for a moment,
  // and its unmount mustn't clear the ref the incoming slide just set.
  const videoRef = useRef(null);
  const attachVideo = useCallback((el) => {
    videoRef.current = el;
    return () => {
      if (videoRef.current === el) videoRef.current = null;
    };
  }, []);

  // React sets `muted` as a property, not an attribute, so the <video> isn't
  // muted when the browser decides on autoplay - and browsers only autoplay
  // muted video. Mute it, then play or pause it to match the hero's state. A
  // refused play() (autoplay blocked, low-power mode) falls back to the
  // poster; an AbortError is just a pause() overtaking it. On a slide without
  // a video the ref may still hold the outgoing slide's, fading out - left
  // alone, not restarted from its first frame.
  useEffect(() => {
    const el = videoRef.current;
    if (!el || !mountsVideo || ended) return;
    el.muted = true;
    if (paused || !onScreen) {
      el.pause();
      return;
    }
    const src = slide.video;
    el.play().catch((err) => err?.name !== "AbortError" && fail(src));
  }, [mountsVideo, ended, slide.video, paused, onScreen, fail]);

  // The watchdog. A video can stop without saying so - the browser pauses it
  // to save power, the network or the decoder stalls - and a video slide only
  // moves on when its video ends, so the banner would sit on a frozen frame.
  // While it should be playing, check that its clock is moving: ask a stopped
  // one to play again, and after VIDEO_START_TIMEOUT without progress give way
  // to the poster.
  useEffect(() => {
    if (!wantsVideo || ended || paused || !onScreen) return;
    const src = slide.video;
    let last = null;
    let still = 0;
    const timer = setInterval(() => {
      const el = videoRef.current;
      const time = el?.getAttribute("src") === src ? el.currentTime : null;
      // A finished video is left to its own "ended" handler.
      if (time !== null && (el.ended || (time > 0 && time !== last))) {
        last = time;
        still = 0;
        return;
      }
      still += WATCH_EVERY;
      if (still >= VIDEO_START_TIMEOUT) fail(src);
      else if (time !== null && el.paused) el.play().catch(() => {});
    }, WATCH_EVERY);
    return () => clearInterval(timer);
  }, [wantsVideo, ended, paused, onScreen, slide.video, fail]);

  // Handlers for the current slide's video only: a fading-out slide's video
  // (whose handlers still carry its old index) must not move the slider on.
  const own = active;
  const isCurrent = () => activeRef.current === own;
  const onVideoTime = (e) => {
    if (!isCurrent() || !videoTimed) return;
    const el = e.currentTarget;
    const hold = Math.min(el.duration || Infinity, VIDEO_MAX_HOLD / 1000);
    if (Number.isFinite(hold) && hold > 0) paintBar(Math.min(el.currentTime / hold, 1));
    if (slides.length > 1 && el.currentTime * 1000 >= VIDEO_MAX_HOLD) goNext();
  };

  // The background layer is keyed by the slide - or by the video for a video
  // slide, so slides sharing one keep the same element and it plays on
  // without restarting. A video that fails mid-slide changes the key, and
  // its layer crossfades to the poster-only one.
  const layerKey = wantsVideo ? `video:${slide.video}` : slide.id ?? slide.image;
  // The slide showing when the page first renders. Its photo is the largest
  // paint on the home page, so its entrance (a fade, then the slow push-in) is
  // a CSS animation (.hero-intro in globals.css) that starts with the first
  // frame. A framer entrance is server-rendered at opacity 0 and stays that way
  // until the whole script has hydrated, which held the page's biggest image
  // back by seconds on a phone. Later slides use framer as before.
  const [introKey] = useState(layerKey);
  const isIntro = layerKey === introKey;
  const loopsVideo = !playsOnce && (slides.length <= 1 || continues);
  const showsToggle = !reduced && (slides.length > 1 || mountsVideo);

  return (
    <section
      ref={sectionRef}
      aria-roledescription="carousel"
      aria-label="Highlights"
      className="relative isolate overflow-hidden bg-brand-900"
    >
      {/* Full-bleed banner: the image covers the whole section rather than
          sitting in a card, so it spans the viewport edge to edge. */}
      <motion.div
        className="absolute inset-0 -z-10"
        style={flat ? undefined : { y: parallaxY }}
      >
        <AnimatePresence mode="sync">
          <motion.div
            key={layerKey}
            aria-hidden="true"
            // The photo fades in, then keeps easing back from a slight zoom
            // for the whole time the slide holds (a slow "Ken Burns" push),
            // so the hero is never a still image. A video slide brings its
            // own movement, so it only fades.
            initial={isIntro ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ opacity: { duration: 1.1, ease: EASE } }}
            className={clsx("absolute inset-0", isIntro && (slide.video ? "hero-intro-fade" : "hero-intro"))}
          >
            {/* Site-hosted photos (/content/hero/...) go through Next's image
                optimizer, so each screen gets a WebP at its own width rather
                than the 2400px master; external URLs stay plain images. On a
                video slide this is the poster, under the video. */}
            {/* A video slide may have no poster: the section's own dark
                background shows until the video plays. */}
            {/* On the play-once slide the poster waits for the end of the video
                (or stands in if the video can't play): no poster beforehand. */}
            {(slide.image || !slide.video) &&
              (!playsOnce || ended || !wantsVideo) &&
              (playsOnce && ended && !flat ? (
                // Fades in with the same slow zoom-out as the photo slides.
                <motion.div
                  key="ended-poster"
                  className="absolute inset-0"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ opacity: { duration: 1.1, ease: EASE } }}
                >
                  <HeroPhoto src={slide.image || HERO_FALLBACK} eager />
                </motion.div>
              ) : (
                <HeroPhoto src={slide.image || HERO_FALLBACK} eager />
              ))}
            {mountsVideo && (
              <video
                ref={attachVideo}
                src={slide.video}
                muted
                playsInline
                disablePictureInPicture
                loop={loopsVideo}
                preload="auto"
                tabIndex={-1}
                onLoadStart={() => {
                  if (!isCurrent()) return;
                  setPlayingSrc(null);
                  setEndedSrc(null);
                }}
                onPlaying={(e) => {
                  if (!isCurrent()) return;
                  setPlayingSrc(e.currentTarget.getAttribute("src"));
                }}
                onTimeUpdate={onVideoTime}
                onEnded={(e) => {
                  if (!isCurrent()) return;
                  if (playsOnce) setEndedSrc(e.currentTarget.getAttribute("src"));
                  else if (slides.length > 1) goNext();
                }}
                onError={(e) => fail(e.currentTarget.getAttribute("src"))}
                // Hidden until its first frame plays, so the poster never
                // flashes black while the video buffers.
                className={clsx(
                  "absolute inset-0 h-full w-full object-cover transition-opacity duration-700",
                  PHONE_FOCUS[slide.video],
                  videoPlaying || (playsOnce && !ended) ? "opacity-100" : "opacity-0"
                )}
              />
            )}
          </motion.div>
        </AnimatePresence>
        {/* The next slide's photo (a video slide's poster), loaded ahead out
            of sight - the same size as the visible one, so when it fades in
            it comes from the cache instead of popping in half-way through
            the crossfade. */}
        {slides.length > 1 && (next.image || !next.video) && (
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 opacity-0">
            <HeroPhoto key={next.id ?? next.image} src={next.image || HERO_FALLBACK} />
          </div>
        )}
      </motion.div>
      <div className={clsx("pointer-events-none absolute inset-0 -z-10", OVERLAY_GRADIENT)} />
      <div className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(circle_at_top_left,rgba(229,9,127,0.12),transparent_45%)]" />

      {/* A fixed height, not min-height: the banners have titles of 30-47
          characters, so with min-height the whole hero (and the image with
          it) grew or shrank as the slides rotated. The content is centred
          inside it and each text block below reserves its maximum number of
          lines, so nothing shifts between slides either. */}
      <div className="container-page relative flex h-[600px] max-[389px]:h-[660px] max-[339px]:h-[700px] flex-col justify-center pb-32 sm:h-[620px] sm:pb-36 lg:h-[clamp(600px,70svh,680px)]">
        {/* The copy holds still against the drifting image, then fades as the
            section leaves - the parallax reads as depth rather than the text
            sliding off on its own. */}
        <motion.div className="max-w-2xl" style={flat ? undefined : { opacity: copyFade }}>
          {badge && (
            <motion.span
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, ease: EASE }}
              className="badge bg-white/10 text-accent-200 backdrop-blur-sm"
            >
              <ShieldCheck size={14} /> {badge}
            </motion.span>
          )}

          {/* No height is reserved: the headline, the text and the buttons
              keep the same spacing on every slide, and the block stays
              centred in the hero as the headline's length changes. */}
          <div>
            <AnimatePresence mode="wait">
              <motion.h1
                key={slide.id ?? slide.title}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -16 }}
                transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                // One size for every slide, chosen so the longest headline
                // (about 70 characters) fits three lines, or four on the
                // narrowest phones; clamped so an over-long one can't
                // stretch the hero.
                className="mt-5 line-clamp-4 max-w-2xl font-display text-[1.65rem] sm:line-clamp-3 font-extrabold leading-[1.1] text-white [text-shadow:0_2px_16px_rgba(10,8,30,0.45)] sm:text-4xl"
              >
                <Typewriter text={slide.title} instant={reduced} />
              </motion.h1>
            </AnimatePresence>

            <motion.p
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.1 }}
              className="mt-5 line-clamp-4 sm:line-clamp-3 max-w-2xl leading-relaxed text-white/90 [text-shadow:0_1px_10px_rgba(10,8,30,0.5)]"
            >
              {slide.subtitle}
            </motion.p>
          </div>

          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.18 }}
            className="mt-8 flex flex-wrap gap-3"
          >
            <Link href={slide.ctaLink || "/products"} className="btn-accent">
              {slide.ctaText || t("hero.defaultButton")} <ArrowRight size={16} />
            </Link>
            <Link href="/contact" className="btn bg-white/10 text-white backdrop-blur-sm hover:bg-white/20">
              {t("hero.secondButton")}
            </Link>
          </motion.div>

          {stats.length > 0 && (
            <motion.dl
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.5, delay: 0.28 }}
              // A wrapping row, so two, three or four admin figures all sit
              // evenly rather than into a fixed three-column grid.
              className="mt-7 flex max-w-lg flex-wrap gap-x-6 gap-y-3 sm:gap-x-10 border-t border-white/10 pt-5"
            >
              {stats.map(({ value, label }) => (
                <div key={`${value}-${label}`}>
                  <dt className="font-display text-2xl font-extrabold text-white">
                    {value ? <Counter value={value} /> : null}
                  </dt>
                  <dd className="text-xs text-brand-200">{label}</dd>
                </div>
              ))}
            </motion.dl>
          )}
        </motion.div>

      </div>

      {(showsToggle || slides.length > 1) && (
        // Raised clear of the feature strip, which overlaps the hero's foot.
        // One row of controls for photos and videos alike: a pause button -
        // anything that moves on its own needs a way to stop it (WCAG
        // 2.2.2), and it holds both the rotation and the video - then a dot
        // per slide, the current one filling as its photo time or its video
        // runs.
        <div className="absolute inset-x-0 bottom-16 z-10 sm:bottom-20">
          <div className="container-page flex items-center gap-3">
            {showsToggle && (
              <button
                type="button"
                onClick={() => setPaused((p) => !p)}
                aria-label={
                  slides.length > 1
                    ? paused ? "Play slideshow" : "Pause slideshow"
                    : paused ? "Play background video" : "Pause background video"
                }
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/10 text-white/80 backdrop-blur-sm transition hover:bg-white/20 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-400"
              >
                {paused ? <Play size={14} /> : <Pause size={14} />}
              </button>
            )}
            {slides.length > 1 && (
              <div role="group" aria-label="Choose a slide" className="flex items-center gap-2">
                {slides.map((s, i) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => goTo(i)}
                    aria-label={`Show slide ${i + 1}${s.video ? " (video)" : ""}`}
                    aria-current={i === active ? "true" : undefined}
                    className={clsx(
                      "relative h-2 overflow-hidden rounded-full transition-all",
                      i === active ? "w-8 bg-white/30" : "w-2 bg-white/40 hover:bg-white/60"
                    )}
                  >
                    {i === active && (
                      // Written to directly by the clock and the video, not
                      // through state - a re-render a frame would be waste.
                      <span
                        ref={barRef}
                        className="absolute inset-0 origin-left rounded-full bg-accent-400"
                        style={{ transform: reduced ? "scaleX(1)" : "scaleX(0)" }}
                      />
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}

// Types the headline out one character at a time. The untyped remainder is
// rendered transparent in the same flow, so the lines wrap exactly as the
// finished headline will and nothing jumps while it types. The full text is
// the accessible name, so a screen reader doesn't hear it letter by letter.
const TYPE_DELAY = 38;
const TYPE_START = 250;
function Typewriter({ text = "", instant = false }) {
  const [count, setCount] = useState(0);
  useEffect(() => {
    if (instant) return;
    let i = 0;
    let timer;
    const step = () => {
      i += 1;
      setCount(i);
      if (i < text.length) timer = setTimeout(step, TYPE_DELAY);
    };
    timer = setTimeout(step, TYPE_START);
    return () => clearTimeout(timer);
  }, [text, instant]);

  if (instant) return text;
  return (
    <>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">
        {text.slice(0, count)}
        <span className="opacity-0">{text.slice(count)}</span>
      </span>
    </>
  );
}

// Photos whose subject is off-centre: where a narrow screen crops them, so the
// people stay in view.
const PHONE_FOCUS = {
  "/content/hero/mobile/09-lab-video.mp4": "object-bottom",
  "/content/hero/poster-every-process-video.jpg": "object-[73%_center] sm:object-right",
  "/content/hero/every-process-video-7.mp4": "object-[73%_center] sm:object-right",
};

// Portrait videos played on phones in place of the wide one.
const PHONE_VIDEOS = {
  "/content/hero/lab-video-v3.mp4": "/content/hero/mobile/09-lab-video.mp4",
};

// Portrait pictures shown on phones in place of the wide photo, made with the
// people low in the frame so the headline sits above them.
const PHONE_PHOTOS = {
  "/content/hero/poster-lab-video-v3.jpg": "/content/hero/mobile/09-lab-poster.jpg",
  "/content/hero/09-lab-nutritionist.png?full": "/content/hero/mobile/02-lab-nutritionist.png",
  "/content/hero/08-vet-consult-barn.png": "/content/hero/mobile/03-vet-consult-barn.png",
  "/content/hero/10-lab-test-tubes.png?full": "/content/hero/mobile/05-lab-test-tubes.png",
  "/content/hero/11-lab-research-team.png?full": "/content/hero/mobile/07-lab-research-team.png",
  "https://idunefhzkgfcpwqwefbr.supabase.co/storage/v1/object/public/uploads/1795438786915-e403b8398fbe.png":
    "/content/hero/mobile/08-shrimp-pond.png",
};

// One banner photo, filling the hero. `sizes="100vw"` because it spans the
// viewport; the visible one loads first and at high priority (it is the
// page's largest paint), the one loaded ahead for the next slide at low.
function HeroPhoto({ src, eager = false }) {
  const phone = PHONE_PHOTOS[src];
  const photo = (
    <SiteImage
      src={src}
      alt=""
      sizes="100vw"
      eager
      fetchPriority={eager ? "high" : "low"}
      className={clsx(
        "absolute inset-0 h-full w-full object-cover",
        phone ? "object-bottom sm:object-center" : PHONE_FOCUS[src]
      )}
    />
  );
  if (!phone) return photo;
  // The breakpoint is Tailwind's `sm`.
  return (
    <picture className="absolute inset-0">
      <source media="(max-width: 639px)" srcSet={phone} />
      {photo}
    </picture>
  );
}
