"use client";

import { useState } from "react";
import { ImageOff } from "lucide-react";
import clsx from "clsx";
import Pic from "@/components/ui/Pic";
import { useSiteText } from "@/components/SiteTextProvider";

// The product page's image on a single square stage, contained and never
// cropped (the shots are label artwork with the name printed on them), with a
// row of equal thumbnails beneath when there are several. The page already
// puts the gallery on a white card that leans toward the pointer, so nothing
// here is a second card or a second tilt.
const isPackshot = (src) => typeof src === "string" && /^\/content\/products\/(avinova|blunova)\//.test(src);

// A light wall meeting a slightly darker table, the join softened.
const STUDIO_BACKDROP =
  "linear-gradient(180deg, #f8f9fc 0%, #edf0f6 82%, #dde2ec 89%, #e9edf4 100%)";

// The pack standing on the table: its base on the table edge, a soft contact
// shadow under it, a shadow cast behind and a faint reflection in the surface,
// fading out. The pack stands in the top three quarters of the stage; the table
// is the rest.
function Studio({ src, alt, onError }) {
  const box = "absolute inset-x-[6%] top-[4%] h-[84%]";
  const fade = "linear-gradient(to top, transparent 55%, #000 100%)";
  return (
    <>
      {/* Reflection: the same picture flipped under the pack, fading. */}
      <div
        aria-hidden="true"
        className={`${box} top-[88%] -scale-y-100 opacity-30`}
        style={{ maskImage: fade, WebkitMaskImage: fade }}
      >
        <Pic src={src} alt="" sizes="(min-width: 1024px) 560px, 92vw" className="h-full w-full object-contain object-bottom blur-[1.5px]" />
      </div>
      {/* Shadows on the table: a wide soft one, and a tight dark one where the
          pack touches it. */}
      <span
        aria-hidden="true"
        className="absolute left-1/2 top-[85.5%] h-[7%] w-[78%] -translate-x-1/2 rounded-[50%] bg-ink/25 blur-xl"
      />
      <span
        aria-hidden="true"
        className="absolute left-1/2 top-[86.8%] h-[2.6%] w-[52%] -translate-x-1/2 rounded-[50%] bg-ink/55 blur-[6px]"
      />
      <div className={box}>
        <Pic
          src={src}
          priority
          sizes="(min-width: 1024px) 560px, 92vw"
          alt={alt}
          onError={onError}
          className="h-full w-full object-contain object-bottom [filter:drop-shadow(10px_14px_14px_rgba(32,27,75,0.28))_drop-shadow(0_2px_3px_rgba(32,27,75,0.25))]"
        />
      </div>
    </>
  );
}

export default function ProductGallery({ images, name }) {
  const t = useSiteText();
  const [activeImg, setActiveImg] = useState(0);
  // Tracked per-index so one broken URL does not blank out the whole gallery -
  // uploaded and external image URLs both end up here and either can rot.
  const [failed, setFailed] = useState({});

  const markFailed = (i) => setFailed((f) => (f[i] ? f : { ...f, [i]: true }));
  const hasMultiple = images.length > 1;
  // Packshots are cut-outs of the real pack, so they are staged like a product
  // on a studio table (see Studio below); other pictures sit on the plain stage.
  const studio = isPackshot(images[activeImg]);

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
      {/* The image is centred and contained at the same padding whatever its
          proportions. */}
      <div
        className="relative aspect-square overflow-hidden rounded-2xl bg-mist-50"
        style={studio ? { background: STUDIO_BACKDROP } : undefined}
      >
        {failed[activeImg] ? (
          <div className="flex h-full flex-col items-center justify-center gap-2 text-ink-soft">
            <ImageOff size={28} />
            <span className="text-sm">{t("product.noImage")}</span>
          </div>
        ) : studio ? (
          <Studio
            key={images[activeImg]}
            src={images[activeImg]}
            alt={`${name}${hasMultiple ? ` - view ${activeImg + 1} of ${images.length}` : ""}`}
            onError={() => markFailed(activeImg)}
          />
        ) : (
          <Pic
            key={images[activeImg]}
            src={images[activeImg]}
            priority
            sizes="(min-width: 1024px) 560px, 92vw"
            alt={`${name}${hasMultiple ? ` - view ${activeImg + 1} of ${images.length}` : ""}`}
            onError={() => markFailed(activeImg)}
            className="absolute inset-0 h-full w-full object-contain p-[3%]"
          />
        )}
        {hasMultiple && (
          <span className="absolute bottom-3 right-3 rounded-full bg-white/90 px-2.5 py-1 text-xs font-semibold tabular-nums text-ink ring-1 ring-brand-100">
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
                "h-16 w-16 overflow-hidden rounded-2xl bg-white transition duration-300",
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
