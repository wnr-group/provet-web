"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

// Scroll effects for page sections (all pages but the product, news and events ones): headings,
// cards and photos animate once they are well inside the screen, so the movement happens
// where the reader is looking.
//
// It uses element.animate(), which leaves classes and styles untouched, so it
// can't clash with React's hydration. `translate`, `scale` and `filter` add to
// (rather than replace) the transforms and fades the entrance animations set.
// Only content still below the fold is held back, a finished animation lets go
// completely (hover movement keeps working), and with no JavaScript or with
// reduced motion everything is simply visible. `rotate`, `translate` and
// `clipPath` may widen a section briefly, so the page clips sideways.
const EASE = "cubic-bezier(0.16, 1, 0.3, 1)";
const STAGGER_MS = 160;
// What counts as a section: those marked .scroll-scene, and the sections of
// every other page.
const SCENE = ".scroll-scene, main section";
const CARD = '[class*="rounded-2xl"], [class*="rounded-3xl"], [class*="rounded-[2rem]"], .grid > *';
const CARDS = `:is(${SCENE}) :is(${CARD})`;
// The catalogue, product, news and events pages are for browsing, so they hold
// still, as does the Contact page.
// Running text and list rows that are not part of a card (a card carries its
// own content with it).
const TEXT = `:is(${SCENE}) :is(h3, p, li, blockquote, figure, table)`;
const STILL_PAGES = /^\/(products|contact|media\/news|media\/events)(\/|$)/;

// Sections take turns through these, so neighbouring sections never move the
// same way. Each says where a card starts from; `i` is its place in its row.
const CARD_STYLES = [
  // Rise from below.
  () => ({ translate: "0 110px", scale: "0.92" }),
  // Slide in from the sides.
  (i) => ({ translate: i % 2 ? "120px 0" : "-120px 0" }),
  // Zoom up from small.
  () => ({ scale: "0.6" }),
  // Flip up around the horizontal axis.
  () => ({ rotate: "x 70deg", translate: "0 40px" }),
  // Swing in with a slight tilt.
  (i) => ({ rotate: i % 2 ? "6deg" : "-6deg", translate: "0 90px" }),
  // Wipe open from the bottom.
  () => ({ clipPath: "inset(100% 0 0 0)" }),
];
const HEADING_STYLES = [
  { translate: "0 56px" },
  { translate: "-80px 0" },
  { scale: "0.8" },
  { translate: "80px 0" },
];
// On a phone everything simply rises: sideways movement would be cut off.
const SMALL_START = { translate: "0 48px" };
// Where each animated property ends up.
const REST = { translate: "0 0", scale: "1", rotate: "none", clipPath: "inset(0 0 0 0)", filter: "none" };

const EFFECTS = [
  {
    selector: `:is(${SCENE}) h2`,
    duration: 1200,
    from: ({ section }) => ({ filter: "opacity(0)", ...HEADING_STYLES[section % HEADING_STYLES.length] }),
  },
  {
    selector: CARDS,
    duration: 1300,
    from: ({ section, place, small }) => ({
      filter: "opacity(0)",
      ...(small ? SMALL_START : CARD_STYLES[section % CARD_STYLES.length](place)),
    }),
  },
  {
    selector: TEXT,
    duration: 1000,
    from: ({ section, place, small }) => ({
      filter: "opacity(0)",
      translate: small || section % 2 === 0 ? "0 48px" : place % 2 ? "64px 0" : "-64px 0",
    }),
  },
  {
    selector: `:is(${SCENE}) .overflow-hidden > img`,
    duration: 2000,
    from: ({ section }) => ({ scale: section % 2 ? "0.85" : "1.2" }),
  },
];

// A sliding row clips whatever leaves its box, so cards inside one hold still
// rather than being cut off as they move.
function inSlider(el) {
  for (let node = el.parentElement; node && node !== document.body; node = node.parentElement) {
    if (/auto|scroll/.test(getComputedStyle(node).overflowX)) return true;
  }
  return false;
}

export default function ScrollEffects() {
  const pathname = usePathname();

  useEffect(() => {
    if (STILL_PAGES.test(pathname) || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const small = window.matchMedia("(max-width: 767px)").matches;
    const waiting = new Map();

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach(({ isIntersecting, target }) => {
          const animation = waiting.get(target);
          if (!animation) return;
          // Out of view: back to its starting state, so it plays again the
          // next time it scrolls in, from either direction.
          if (!isIntersecting) {
            animation.pause();
            animation.currentTime = 0;
            return;
          }
          animation.currentTime = 0;
          animation.play();
        });
      },
      { rootMargin: "0px 0px -12% 0px" }
    );

    const seen = new WeakSet();
    const scan = () => {
      EFFECTS.forEach(({ selector, duration, from }, kind) => {
        document.querySelectorAll(selector).forEach((el) => {
          if (seen.has(el)) return;
          const box = el.getBoundingClientRect();
          // Not laid out yet (still arriving, or hidden): look again later.
          if (!box.width && !box.height) return;
          seen.add(el);
          // Part of the first screen, or waiting off to the side in a slider.
          // Measured from the top of the page, not the screen: after clicking a
          // link the new page can arrive before the scroll has returned to top.
          if (box.top + window.scrollY < window.innerHeight || box.left >= window.innerWidth || box.right <= 0) return;
          if ((selector === CARDS || selector === TEXT) && inSlider(el)) return;
          // Product cards hold their wording and artwork (which carries the
          // product name) exactly as they are.
          if (el.parentElement.closest('[class*="rounded-[28px]"]')) return;
          // Text inside a card, list row or figure moves with it.
          if (selector === TEXT && el.parentElement.closest(`:is(${SCENE}) :is(${CARD}, li, blockquote, figure, table)`)) return;
          // A card inside a card moves with its parent.
          if (selector === CARDS && el.parentElement.closest(`:is(${SCENE}) :is(${CARD})`)) return;
          const place = Array.prototype.indexOf.call(el.parentElement.children, el);
          const scene = el.closest(SCENE);
          const section = Array.prototype.indexOf.call(document.querySelectorAll(SCENE), scene);
          const start = from({ section, place, small });
          const end = Object.fromEntries(Object.keys(start).map((key) => [key, REST[key]]));
          const animation = el.animate([start, end], {
            duration,
            delay: kind === 0 ? 0 : (place % 4) * STAGGER_MS,
            easing: EASE,
            fill: "backwards",
          });
          animation.pause();
          waiting.set(el, animation);
          observer.observe(el);
        });
      });
    };

    // A page's content can arrive after this runs (the loading screen shows
    // first), so look again whenever the page changes.
    // Scan once the scroll position has held still: after clicking a link the
    // page glides back to the top, and anything set up on the way would play
    // unseen. A scan already waiting is left to run, so a page that keeps
    // changing (the hero's typed headline) can't postpone it for ever.
    let frame = 0;
    let pending = false;
    const soon = () => {
      if (pending) return;
      pending = true;
      let last = window.scrollY;
      let still = 0;
      const check = () => {
        still = window.scrollY === last ? still + 1 : 0;
        last = window.scrollY;
        if (still < 12) {
          frame = requestAnimationFrame(check);
          return;
        }
        pending = false;
        scan();
      };
      frame = requestAnimationFrame(check);
    };
    const changes = new MutationObserver(soon);
    changes.observe(document.body, { childList: true, subtree: true });
    soon();

    return () => {
      cancelAnimationFrame(frame);
      changes.disconnect();
      observer.disconnect();
      waiting.forEach((animation) => animation.cancel());
    };
  }, [pathname]);

  return null;
}
