"use client";

import { useRef, useState } from "react";
import { ArrowRight, Images, X } from "lucide-react";
import clsx from "clsx";
import Pic from "@/components/ui/Pic";
import PhotoGallery from "@/components/sections/PhotoGallery";
import { useSiteText } from "@/components/SiteTextProvider";

const dateOf = (event) => (event.day ? `${event.day} ${event.month} ${event.year}` : "");
// The cover first, then the rest.
const photosOf = (event) => [event.image, ...(event.images || [])].filter(Boolean);

// The cover photo of a card, with a count when the event has more.
function Cover({ event, sizes, className }) {
  const photos = photosOf(event);
  return (
    <span className={clsx("relative block overflow-hidden bg-brand-600", className)}>
      {photos[0] && (
        <Pic src={photos[0]} alt="" sizes={sizes} className="absolute inset-0 h-full w-full object-cover object-[50%_30%] transition duration-700 ease-out group-hover:scale-[1.04] motion-reduce:transition-none" />
      )}
      {photos.length > 1 && (
        <span className="absolute bottom-3 right-3 flex items-center gap-1.5 rounded-full bg-white px-3 py-1 text-xs font-semibold text-brand-600">
          <Images aria-hidden="true" className="h-3.5 w-3.5" />
          {photos.length}
        </span>
      )}
    </span>
  );
}

// Events laid out like a journal: the newest as a large feature, its story on
// a brand panel beside the photo, and the rest as open editorial cards. Any of
// them opens the full story.
export default function EventList({ events }) {
  const t = useSiteText();
  const [active, setActive] = useState(0);
  const dialog = useRef(null);
  const event = events[active];
  const [lead, ...rest] = events;

  const open = (i) => {
    setActive(i);
    dialog.current?.showModal();
  };

  return (
    <>
      <button
        type="button"
        onClick={() => open(0)}
        aria-haspopup="dialog"
        className="group mx-auto mt-10 grid w-full max-w-6xl overflow-hidden rounded-3xl bg-brand-600 text-left shadow-lift lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]"
      >
        <Cover event={lead} sizes="(min-width: 1024px) 660px, 92vw" className="aspect-[4/3] lg:aspect-auto lg:h-full lg:min-h-[27rem]" />
        <span className="flex flex-col justify-center p-7 text-white sm:p-10 lg:p-12">
          {lead.day && <span className="text-xs font-semibold uppercase tracking-[0.2em] text-brand-100">{dateOf(lead)}</span>}
          <span className="mt-4 block text-balance font-display text-2xl font-bold leading-tight tracking-tight sm:text-3xl">{lead.name}</span>
          <span aria-hidden="true" className="mt-5 block h-0.5 w-12 bg-accent-500 transition-all duration-500 group-hover:w-20" />
          {lead.text && <span className="mt-5 line-clamp-5 text-sm leading-7 text-brand-100">{lead.text}</span>}
          <span className="mt-8 inline-flex w-fit items-center gap-2 rounded-full bg-white px-5 py-2.5 text-sm font-semibold text-brand-600">
            {t("events.view")}
            <ArrowRight aria-hidden="true" className="h-4 w-4 transition-transform group-hover:translate-x-1" />
          </span>
        </span>
      </button>

      {rest.length > 0 && (
        // Four columns when three would leave one card alone on the last row.
        <ul className={clsx("mx-auto mt-16 grid max-w-6xl gap-x-8 gap-y-14 sm:grid-cols-2", rest.length % 3 === 1 ? "lg:grid-cols-4" : "lg:grid-cols-3")}>
          {rest.map((item, i) => (
            <li key={i}>
              <button type="button" onClick={() => open(i + 1)} aria-haspopup="dialog" className="group flex h-full w-full flex-col text-left">
                <Cover event={item} sizes="(min-width: 1024px) 360px, (min-width: 640px) 46vw, 92vw" className="aspect-[4/3] rounded-2xl" />
                {item.day && (
                  <span className="mt-5 flex items-center gap-4 border-b border-brand-200 pb-4">
                    <span className="font-display text-4xl font-extrabold leading-none tabular-nums text-brand-600">{String(item.day).padStart(2, "0")}</span>
                    <span className="text-xs font-semibold uppercase leading-5 tracking-[0.2em] text-ink-soft">
                      {item.month}
                      <br />
                      {item.year}
                    </span>
                  </span>
                )}
                <span className="mt-4 block text-balance font-display text-lg font-bold leading-snug text-ink transition-colors group-hover:text-brand-600">{item.name}</span>
                {item.text && <span className="mt-2 line-clamp-2 text-sm leading-6 text-ink-soft">{item.text}</span>}
                <span className="mt-auto inline-flex items-center gap-2 pt-4 text-sm font-semibold text-accent-600">
                  {t("events.view")}
                  <ArrowRight aria-hidden="true" className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}

      {/* A click on the dimmed page around the story closes it too. */}
      <dialog
        ref={dialog}
        onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}
        aria-label={event?.name}
        className="m-auto max-h-[90vh] w-[min(42rem,92vw)] overflow-y-auto rounded-3xl bg-white p-0 shadow-card backdrop:bg-brand-900/50"
      >
        {event && (
          <div className="relative p-5 sm:p-7">
            <button
              type="button"
              onClick={() => dialog.current?.close()}
              aria-label="Close"
              className="absolute right-3 top-3 z-10 flex h-10 w-10 items-center justify-center rounded-full bg-white text-brand-600 shadow-card"
            >
              <X aria-hidden="true" className="h-5 w-5" />
            </button>
            {photosOf(event).length > 0 && (
              <PhotoGallery
                key={active}
                photos={photosOf(event)}
                alt={event.name || ""}
                sizes="(min-width: 768px) 640px, 92vw"
                frameClassName="aspect-[16/9]"
                imageClassName="object-contain"
              />
            )}
            {event.day && <p className="mt-5 text-xs font-semibold uppercase tracking-[0.14em] text-accent-600">{dateOf(event)}</p>}
            <h3 className="mt-2 font-display text-2xl font-bold leading-snug tracking-tight text-brand-600">{event.name}</h3>
            {event.text && <p className="mt-3 whitespace-pre-line text-sm leading-7 text-ink-soft">{event.text}</p>}
          </div>
        )}
      </dialog>
    </>
  );
}
