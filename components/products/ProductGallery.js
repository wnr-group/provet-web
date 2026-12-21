"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { ImageOff } from "lucide-react";
import clsx from "clsx";
import Pic from "@/components/ui/Pic";
import { useSiteText } from "@/components/SiteTextProvider";

// Three.js is loaded only here, in the browser.
const PackScene = dynamic(() => import("./PackScene"), { ssr: false });

// The product page's showcase: a large square stage, with a row of thumbnail
// cards beneath when there are several pictures. A cut-out pack shot is shown
// in 3D (PackScene) on white, inside a Provet blue frame;
// any other picture sits, contained, on a plain stage.
const isPackshot = (src) => typeof src === "string" && /^\/content\/products\/(avinova|blunova)\//.test(src);

export default function ProductGallery({ images, name }) {
  const t = useSiteText();
  const [activeImg, setActiveImg] = useState(0);
  // Tracked per-index so one broken URL does not blank out the whole gallery -
  // uploaded and external image URLs both end up here and either can rot.
  const [failed, setFailed] = useState({});

  // Set when 3D cannot be drawn: the photograph is shown in its place.
  const [flat, setFlat] = useState(false);

  const markFailed = (i) => setFailed((f) => (f[i] ? f : { ...f, [i]: true }));
  const hasMultiple = images.length > 1;
  const studio = isPackshot(images[activeImg]);
  const label = `${name}${hasMultiple ? ` - view ${activeImg + 1} of ${images.length}` : ""}`;

  // Arrow keys move between thumbnails, which is what makes the row behave
  // like the tablist it is announced as.
  const onThumbKeyDown = (e) => {
    const delta = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!delta) return;
    e.preventDefault();
    const next = (activeImg + delta + images.length) % images.length;
    setActiveImg(next);
    e.currentTarget.parentElement?.children[next]?.focus();
  };

  return (
    <div>
      <div className="relative aspect-square overflow-hidden rounded-3xl bg-white border-8 border-brand-600 shadow-[0_26px_50px_-34px_rgba(21,18,48,0.45)]">
        {failed[activeImg] ? (
          <div className="relative flex h-full flex-col items-center justify-center gap-2 text-ink-soft">
            <ImageOff size={28} />
            <span className="text-sm">{t("product.noImage")}</span>
          </div>
        ) : studio && !flat ? (
          <PackScene key={images[activeImg]} src={images[activeImg]} label={label} onError={() => setFlat(true)} />
        ) : (
          <Pic
            key={images[activeImg]}
            src={images[activeImg]}
            priority
            sizes="(min-width: 1024px) 560px, 92vw"
            alt={label}
            onError={() => markFailed(activeImg)}
            className="absolute inset-0 h-full w-full object-contain p-[6%]"
          />
        )}
        {hasMultiple && (
          <span className="absolute bottom-3 right-3 rounded-full bg-brand-600 px-2.5 py-1 text-xs font-semibold tabular-nums text-white">
            {activeImg + 1} / {images.length}
          </span>
        )}
      </div>

      {hasMultiple && (
        <div className="mt-4 flex flex-wrap justify-center gap-3" role="tablist" aria-label={`${name} images`}>
          {images.map((img, i) => (
            <button
              key={img + i}
              type="button"
              role="tab"
              aria-selected={i === activeImg}
              aria-label={`View image ${i + 1} of ${images.length}`}
              tabIndex={i === activeImg ? 0 : -1}
              onClick={() => setActiveImg(i)}
              onKeyDown={onThumbKeyDown}
              className={clsx(
                "h-16 w-16 overflow-hidden rounded-2xl bg-white p-1.5 shadow-soft transition duration-300 motion-safe:hover:-translate-y-1",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2",
                i === activeImg
                  ? "ring-2 ring-accent-500 ring-offset-2"
                  : "opacity-60 ring-1 ring-brand-100 hover:opacity-100 hover:ring-brand-300"
              )}
            >
              {failed[i] ? (
                <span className="flex h-full w-full items-center justify-center bg-mist-100 text-ink-soft">
                  <ImageOff size={14} />
                </span>
              ) : (
                <Pic src={img} alt="" sizes="96px" widths={[96, 128, 256]} onError={() => markFailed(i)} className="h-full w-full object-contain" />
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
