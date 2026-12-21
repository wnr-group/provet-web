"use client";

import { useState } from "react";
import clsx from "clsx";
import Pic from "@/components/ui/Pic";

// An event's or story's photos: one large, with a row of thumbnails under it to
// switch between them when there is more than one. `children` sits over the
// large photo.
export default function PhotoGallery({ photos, alt = "", frameClassName, imageClassName, sizes, children }) {
  const [shown, setShown] = useState(0);
  const at = shown < photos.length ? shown : 0;

  return (
    <div className="min-w-0">
      <div className={clsx("relative overflow-hidden rounded-2xl bg-[#f3f2fc]", frameClassName)}>
        <Pic key={photos[at]} src={photos[at]} alt={alt} sizes={sizes} className={clsx("h-full w-full", imageClassName)} />
        {children}
      </div>
      {photos.length > 1 && (
        <ul className="mt-2 flex flex-wrap gap-2">
          {photos.map((photo, i) => (
            <li key={`${photo}-${i}`}>
              <button
                type="button"
                onClick={() => setShown(i)}
                aria-label={`Photo ${i + 1} of ${photos.length}`}
                aria-pressed={i === at}
                className={clsx(
                  "relative block h-12 w-14 overflow-hidden rounded-lg bg-[#f3f2fc] transition",
                  i === at ? "ring-2 ring-brand-500" : "opacity-70 hover:opacity-100"
                )}
              >
                <Pic src={photo} alt="" sizes="56px" className="h-full w-full object-cover" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
