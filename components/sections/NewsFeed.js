"use client";

import { useState } from "react";
import { ArrowRight, CalendarDays, Search } from "lucide-react";
import clsx from "clsx";
import Pic from "@/components/ui/Pic";
import PhotoGallery from "@/components/sections/PhotoGallery";
import { useSiteText } from "@/components/SiteTextProvider";

// Text longer than this is cut to a few lines with a "Read more" under it.
const LONG_TEXT = 150;

const dateOf = (story) => (story.day ? `${story.day} ${story.month} ${story.year}` : "");

function Story({ story, id, latest, open, onToggle }) {
  const t = useSiteText();
  const long = story.text.length > LONG_TEXT;
  return (
    <article id={id} className={clsx("group grid scroll-mt-28 gap-5 py-7 first:pt-0 sm:gap-7", story.images.length && "sm:grid-cols-[15rem_minmax(0,1fr)]")}>
      {story.images.length > 0 && (
        <div className="self-start">
          <PhotoGallery
            photos={story.images}
            alt={story.name}
            sizes="(min-width: 640px) 240px, 92vw"
            frameClassName="aspect-[4/3]"
            imageClassName="object-cover object-[50%_30%]"
          >
            {latest && (
              <span className="absolute left-3 top-3 rounded-full bg-white px-3 py-1 text-xs font-semibold uppercase tracking-[0.14em] text-brand-600 shadow-soft">
                {t("news.latest")}
              </span>
            )}
          </PhotoGallery>
        </div>
      )}
      <div className="min-w-0">
        {story.day && (
          <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-accent-600">
            <CalendarDays aria-hidden="true" className="h-4 w-4" />
            {dateOf(story)}
          </p>
        )}
        <h3 className="mt-2 font-display text-xl font-bold leading-snug tracking-tight text-brand-600">{story.name}</h3>
        {story.text && (
          <p className={clsx("mt-2 whitespace-pre-line text-sm leading-7 text-ink-soft", long && !open && "line-clamp-3")}>{story.text}</p>
        )}
        {long && (
          <button type="button" onClick={onToggle} aria-expanded={open} className="mt-3 inline-flex items-center gap-2 text-sm font-semibold text-brand-600">
            {open ? t("news.less") : t("news.more")}
            <ArrowRight aria-hidden="true" className={clsx("h-4 w-4 transition", open ? "-rotate-90" : "group-hover:translate-x-1")} />
          </button>
        )}
      </div>
    </article>
  );
}

export default function NewsFeed({ stories }) {
  const t = useSiteText();
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState({});
  const q = query.trim().toLowerCase();
  const all = stories.map((story, i) => ({ ...story, i }));
  const shown = q ? all.filter((s) => `${s.name} ${s.text} ${dateOf(s)}`.toLowerCase().includes(q)) : all;

  // A "Recent news" link opens its story and brings it into view. The search is
  // cleared first, so the story is on the page to scroll to.
  const jump = (i) => {
    setQuery("");
    setOpen((o) => ({ ...o, [i]: true }));
    requestAnimationFrame(() => document.getElementById(`news-${i}`)?.scrollIntoView({ behavior: "smooth", block: "start" }));
  };

  return (
    <div className="mx-auto mt-10 grid max-w-6xl gap-10 lg:grid-cols-[minmax(0,1fr)_19rem] lg:gap-12">
      <div className="min-w-0 divide-y divide-brand-100">
        {shown.map((story) => (
          <Story
            key={story.i}
            id={`news-${story.i}`}
            story={story}
            latest={story.i === 0}
            open={Boolean(open[story.i])}
            onToggle={() => setOpen((o) => ({ ...o, [story.i]: !o[story.i] }))}
          />
        ))}
        {!shown.length && <p className="text-sm text-ink-soft">{t("news.none")}</p>}
      </div>

      <aside className="self-start lg:sticky lg:top-28">
        <label className="relative block">
          <span className="sr-only">{t("news.search")}</span>
          <Search aria-hidden="true" className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-brand-500" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t("news.search")}
            className="w-full rounded-full bg-[#f3f2fc] py-3 pl-11 pr-4 text-sm text-ink outline-none ring-brand-300 focus:ring-2"
          />
        </label>
        <div className="mt-6 rounded-2xl bg-[#f3f2fc] p-5">
          <h3 className="font-display text-lg font-bold text-brand-600">{t("news.recent")}</h3>
          <ul className="mt-3 divide-y divide-brand-100">
            {all.map((story) => (
              <li key={story.i}>
                <button type="button" onClick={() => jump(story.i)} className="group flex w-full items-center gap-3 py-3 text-left">
                  {story.images[0] && (
                    <span className="relative h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-white">
                      <Pic src={story.images[0]} alt="" sizes="56px" className="h-full w-full object-cover" />
                    </span>
                  )}
                  <span className="min-w-0">
                    <span className="block text-sm font-semibold leading-snug text-ink group-hover:text-brand-600">{story.name}</span>
                    {story.day && <span className="mt-1 block text-xs font-medium text-accent-600">{dateOf(story)}</span>}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      </aside>
    </div>
  );
}
