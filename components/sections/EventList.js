"use client";

import { useRef, useState } from "react";
import { X } from "lucide-react";
import Pic from "@/components/ui/Pic";
import PhotoGallery from "@/components/sections/PhotoGallery";
import { useSiteText } from "@/components/SiteTextProvider";

const dateOf = (event) => (event.day ? `${event.day} ${event.month} ${event.year}` : "");
// The cover first, then the rest.
const photosOf = (event) => [event.image, ...(event.images || [])].filter(Boolean);

// Events as a photo album: each is an instant print taped to the page, lifting a
// little when pointed at. Clicking one opens its full story.
export default function EventList({ events }) {
  const t = useSiteText();
  const [active, setActive] = useState(0);
  const dialog = useRef(null);
  const event = events[active];

  const open = (i) => {
    setActive(i);
    dialog.current?.showModal();
  };

  return (
    <>
      <ul className="mx-auto mt-12 flex max-w-6xl flex-wrap justify-center gap-x-10 gap-y-14 pb-8">
        {events.map((item, i) => (
          <li key={i} className="w-full max-w-[20rem]">
            <button
              type="button"
              onClick={() => open(i)}
              aria-haspopup="dialog"
              className="group relative block h-full w-full bg-white p-3 pb-5 text-center shadow-card ring-1 ring-brand-100 transition duration-300 hover:-translate-y-1.5"
            >
              <span aria-hidden="true" className="absolute -top-3 left-1/2 z-10 h-7 w-24 -translate-x-1/2 bg-brand-200/70" />
              <span className="relative block aspect-[4/3] overflow-hidden bg-[#f3f2fc]">
                {photosOf(item)[0] && <Pic src={photosOf(item)[0]} alt="" sizes="320px" className="h-full w-full object-cover object-[50%_30%]" />}
              </span>
              {item.day && <span className="mt-4 block text-xs font-semibold uppercase tracking-[0.14em] text-accent-600">{dateOf(item)}</span>}
              <span className="mt-1 block text-balance font-display text-lg font-bold leading-snug text-brand-600">{item.name}</span>
              <span className="mt-2 block text-sm text-ink-soft underline-offset-4 group-hover:underline">{t("events.view")}</span>
            </button>
          </li>
        ))}
      </ul>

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
