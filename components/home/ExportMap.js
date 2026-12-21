"use client";

import { useRef, useState } from "react";
import clsx from "clsx";
import { Globe2 } from "lucide-react";
import { MAP_WIDTH, MAP_HEIGHT } from "@/lib/mapSize";

// The world map with the countries we export to filled in; pointing at or
// tapping one shows its name.
export default function ExportMap({ outlines, dots, regions }) {
  // The regions are only how the admin groups the countries; each counts once.
  const countries = [...new Map(regions.flatMap((r) => r.countries).map((c) => [c.key, c])).values()];
  const total = countries.length;

  // The country under the pointer (any country, not only the ones we export
  // to): it grows out of the map and a label with its name follows the cursor.
  // Mouse hover, and tap on touch screens. The label's text comes from the
  // admin's spelling for our countries, the map's own name for the rest.
  const wrapRef = useRef(null);
  const [hover, setHover] = useState(null);
  const names = new Map(countries.map((c) => [c.key, c.name]));
  const track = (e, key, name, region) => {
    const box = wrapRef.current?.getBoundingClientRect();
    if (!box) return;
    setHover({ key, region, name: names.get(key) || name, x: e.clientX - box.left, y: e.clientY - box.top, w: box.width });
  };
  const hoverHandlers = (key, name, region) => ({
    onPointerEnter: (e) => track(e, key, name, region),
    onPointerMove: (e) => track(e, key, name, region),
    onPointerLeave: () => setHover(null),
    onClick: (e) => track(e, key, name, region),
  });
  const popped = hover && outlines.find((o) => o.key === hover.key);

  return (
    <div ref={wrapRef} className="relative overflow-hidden rounded-3xl bg-white p-2 shadow-card ring-1 ring-brand-100 sm:p-4">
      <svg viewBox={`0 0 ${MAP_WIDTH} ${MAP_HEIGHT}`} role="img" aria-label={`World map highlighting ${total} export countries`} className="w-full">
        {outlines.map((o) => (
          <path
            key={o.name}
            d={o.d}
            className={clsx(
              "transition-colors duration-300",
              o.region ? "cursor-pointer stroke-white" : "stroke-white",
              o.region ? "fill-accent-500" : "fill-brand-600"
            )}
            strokeWidth={0.6}
            {...(o.region ? hoverHandlers(o.key, o.name, o.region) : {})}
          />
        ))}
        {/* The hovered country again, on top and bigger, in the logo magenta
            with a white outline and a shadow, growing from its own centre.
            Only countries we export to pop. It ignores the pointer, so
            moving between neighbours never flickers. */}
        {popped && (
          <path
            key={popped.key}
            d={popped.d}
            pointerEvents="none"
            className="fill-accent-500 stroke-white"
            strokeWidth={1.6}
            style={{
              transformOrigin: `${popped.cx}px ${popped.cy}px`,
              "--pop": popped.pop,
              animation: "country-pop 220ms cubic-bezier(0.22, 1, 0.36, 1) forwards",
              filter: "drop-shadow(0 8px 10px rgba(57,49,133,0.55))",
            }}
          />
        )}
        {dots.map((d) => (
          <circle
            key={d.key}
            cx={d.x}
            cy={d.y}
            r={hover?.key === d.key ? 9 : 4.5}
            className={clsx("cursor-pointer stroke-white transition-all duration-300", "fill-accent-500")}
            strokeWidth={1.2}
            {...hoverHandlers(d.key, names.get(d.key) || d.key, d.region)}
          />
        ))}
      </svg>

      {hover && (
        // Kept inside the map: clamped sideways, and flipped below the
        // pointer when there is no room above it.
        <div
          role="status"
          className={clsx(
            "pointer-events-none absolute z-10 -translate-x-1/2 whitespace-nowrap rounded-xl bg-white px-3 py-1.5 text-sm font-semibold text-brand-700 shadow-lift ring-2 ring-accent-500",
            hover.y < 64 ? "translate-y-5" : "-translate-y-full"
          )}
          style={{ left: Math.min(Math.max(hover.x, 70), hover.w - 70), top: hover.y < 64 ? hover.y : hover.y - 18 }}
        >
          <span className="flex items-center gap-1.5">
            <Globe2 size={14} className="text-accent-500" />
            {hover.name}
          </span>
        </div>
      )}
    </div>
  );
}
