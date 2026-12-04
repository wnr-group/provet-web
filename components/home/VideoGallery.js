"use client";

import { useEffect, useRef, useState } from "react";
import clsx from "clsx";
import { ChevronLeft, ChevronRight } from "lucide-react";
import YouTubePlayer from "@/components/sections/YouTubePlayer";
import Reveal, { RevealGroup, RevealItem } from "@/components/motion/Reveal";
import { isYouTubeUrl } from "@/lib/youtube";

// The homepage's videos in a single row, stepped up and down, across a warm
// cream band that curves under them. Each keeps the same size however
// many there are: past four (three on small laptops, two on tablets, one on phones) the row slides.
// `section` is the admin's: { title, body, config: { items: [{ url, title, text }] } }.
export default function VideoGallery({ section }) {
  const track = useRef(null);
  // Whether there is more of the row to the left or the right.
  const [more, setMore] = useState({ back: false, on: false });
  const measure = () => {
    const el = track.current;
    if (!el) return;
    const back = el.scrollLeft > 4;
    const on = el.scrollLeft + el.clientWidth < el.scrollWidth - 4;
    setMore((was) => (was.back === back && was.on === on ? was : { back, on }));
  };
  useEffect(() => {
    const observer = new ResizeObserver(measure);
    if (track.current) observer.observe(track.current);
    return () => observer.disconnect();
  }, []);
  // One screenful of videos along.
  const slide = (way) => track.current?.scrollBy({ left: way * track.current.clientWidth, behavior: "smooth" });

  const items = (section.config?.items || []).filter((i) => i && isYouTubeUrl(i.url));
  if (!items.length) return null;

  return (
    <section className="relative bg-white py-12 sm:py-14">
      <span aria-hidden="true" className="absolute inset-x-0 top-0 h-[94%] rounded-b-[50%_6.5rem] bg-gradient-to-b from-[#f7ead4] to-[#efd9b4]" />

      <div className="relative mx-auto w-full max-w-[92rem] px-4 sm:px-6 lg:px-8">
        <Reveal className="text-center">
          <h2 className="font-display text-2xl font-bold tracking-tight text-brand-800 sm:text-[1.75rem]">{section.title}</h2>
          <span aria-hidden="true" className="mx-auto mt-3 block h-px w-12 bg-accent-500" />
          {section.body && <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-ink-soft">{section.body}</p>}
        </Reveal>

        {/* The padding leaves room for the shadows inside the scrolling area. */}
        <div ref={track} onScroll={measure} className="-mx-3 mt-5 snap-x snap-mandatory scroll-px-3 overflow-x-auto px-3 pb-6 pt-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        <RevealGroup as="ul" className="flex items-start justify-center-safe gap-5 lg:pb-6" stagger={0.13}>
          {items.map((item, i) => (
            <RevealItem
              key={`${item.url}-${i}`}
              as="li"
              distance={32}
              duration={0.65}
              className={clsx("w-[85%] shrink-0 snap-start sm:w-[calc(50%-0.625rem)] lg:w-[calc((100%-2.5rem)/3)] xl:w-[calc(25%-0.9375rem)]", i % 2 === 1 && "lg:mt-6")}
            >
              <div className="transition duration-500 hover:-translate-y-2 motion-reduce:hover:translate-y-0 [&>div]:rounded-xl [&>div]:shadow-[0_24px_40px_-24px_rgba(20,16,60,0.5)] [&>div]:ring-4 [&>div]:ring-white [&_button>span.rounded-full]:scale-[0.75]">
                <YouTubePlayer url={item.url} title={item.title} />
              </div>
              {(item.title || item.text) && <p className="mt-3 text-center text-sm font-semibold text-brand-800">{item.title || item.text}</p>}
            </RevealItem>
          ))}
        </RevealGroup>
        </div>

        {(more.back || more.on) && (
          <div className="flex justify-center gap-3">
            {[
              [-1, "Previous videos", ChevronLeft, more.back],
              [1, "More videos", ChevronRight, more.on],
            ].map(([way, label, Icon, enabled]) => (
              <button
                key={way}
                type="button"
                onClick={() => slide(way)}
                disabled={!enabled}
                aria-label={label}
                className="flex h-11 w-11 items-center justify-center rounded-full border border-brand-200 bg-white text-brand-800 transition hover:border-accent-500 hover:bg-accent-500 hover:text-white disabled:pointer-events-none disabled:opacity-35"
              >
                <Icon size={20} />
              </button>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
