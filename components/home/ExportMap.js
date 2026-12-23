"use client";

import { useId, useRef, useState } from "react";
import clsx from "clsx";
import { MAP_WIDTH, MAP_HEIGHT } from "@/lib/mapSize";

const WALLS = [5, 4, 3, 2, 1]; // copies stacked under the land to give it an edge

// The map's steel blue colours; the land itself is white. `back` is the studio
// backdrop, lit from the top; `edge` the side of the land; `shade` a pointed-at
// country; `ink` the pins and labels.
const COLORS = { back: ["#aacdea", "#6f9dc1", "#3d6789"], edge: "#c4d5e3", shade: "#8db5d6", ink: "#14324b", shadow: "#0c2a42", depth: 0.55 };

// The world map as one raised white shape, without country borders, with a pin
// on each country we export to. Pointing at a pin or its country (or tapping
// it) shades that country and names it in a label clear of it.
export default function ExportMap({ outlines, dots, regions }) {
  const [top, middle, bottom] = COLORS.back;
  // The regions are only how the admin groups the countries; each counts once.
  const countries = [...new Map(regions.flatMap((r) => r.countries).map((c) => [c.key, c])).values()];
  const names = new Map(countries.map((c) => [c.key, c.name]));
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");

  const wrapRef = useRef(null);
  const [picked, setPicked] = useState(null); // tapped or clicked: { key, x, top }
  const [hover, setHover] = useState(null); // under the pointer or focused
  const tip = hover || picked;
  const active = tip?.key;

  const exported = outlines.filter((o) => o.region);
  const landId = `${uid}-land`;
  const shadowId = `${uid}-shadow`;
  const shapeId = (key) => `${uid}-${key.replace(/[^a-z0-9]/g, "_")}`;
  const markers = [
    ...exported.map((o) => ({ key: o.key, x: o.cx, y: o.cy })),
    ...dots.map((d) => ({ key: d.key, x: d.x, y: d.y })),
  ];

  // The label hangs above the pin, not from the pointer, so it never covers it.
  const spot = (key) => {
    const marker = markers.find((m) => m.key === key);
    return { key, x: marker.x, top: marker.y - 24 };
  };
  const pick = (e, key) => {
    e.stopPropagation();
    setPicked(spot(key));
  };
  const handlers = (key) => ({
    onPointerEnter: () => setHover(spot(key)),
    onPointerLeave: () => setHover(null),
    onClick: (e) => pick(e, key),
  });

  const label = () => {
    const name = names.get(tip.key);
    const width = name.length * 7.6 + 28;
    const x = Math.min(Math.max(tip.x, width / 2 + 4), MAP_WIDTH - width / 2 - 4);
    const y = tip.top - 34;
    return (
      <g pointerEvents="none" role="status">
        <path d={`M${x - 6},${y + 25}L${tip.x},${tip.top - 1}L${x + 6},${y + 25}Z`} fill={COLORS.ink} />
        <rect x={x - width / 2} y={y} width={width} height={26} rx={8} fill={COLORS.ink} />
        <text x={x} y={y + 17.5} textAnchor="middle" className="fill-white text-[13px] font-bold">
          {name}
        </text>
      </g>
    );
  };

  return (
    <div
      ref={wrapRef}
      onClick={() => setPicked(null)}
      onKeyDown={(e) => e.key === "Escape" && setPicked(null)}
      className="relative overflow-hidden rounded-3xl px-2 py-3 shadow-card sm:px-4 sm:py-4"
      style={{ backgroundImage: `radial-gradient(120% 110% at 50% 0%, ${top}, ${middle} 48%, ${bottom})` }}
    >
      <svg
        viewBox={`0 -8 ${MAP_WIDTH} ${MAP_HEIGHT + 24}`}
        role="group"
        aria-label="World map marking our export countries"
        className="aspect-[21/10] w-full overflow-visible"
      >
        <defs>
          {/* One path for all the land, so no seams show between countries. */}
          <path id={landId} d={outlines.map((o) => o.d).join("")} />
          {exported.map((o) => (
            <path key={o.key} id={shapeId(o.key)} d={o.d} />
          ))}
          <filter id={shadowId} x="-10%" y="-10%" width="120%" height="130%">
            <feDropShadow dx="-5" dy="11" stdDeviation="7" floodColor={COLORS.shadow} floodOpacity={COLORS.depth} />
          </filter>
        </defs>

        {/* The land: its shadow and edge, then the white top. */}
        <g filter={`url(#${shadowId})`}>
          {WALLS.map((y) => (
            <use key={y} href={`#${landId}`} y={y} fill={COLORS.edge} />
          ))}
          <use href={`#${landId}`} fill="#ffffff" stroke="#ffffff" strokeWidth={0.5} />
        </g>

        {/* Export countries look like the rest until pointed at. */}
        {exported.map((o) => (
          <use
            key={o.key}
            href={`#${shapeId(o.key)}`}
            fill={COLORS.shade}
            className={clsx("cursor-pointer transition-opacity duration-300", active === o.key ? "opacity-100" : "opacity-0")}
            {...handlers(o.key)}
          />
        ))}

        {markers.map((m) => (
          <g
            key={m.key}
            role="button"
            tabIndex={0}
            aria-label={names.get(m.key)}
            aria-pressed={picked?.key === m.key}
            onFocus={() => setHover(spot(m.key))}
            onBlur={() => setHover(null)}
            onKeyDown={(e) => {
              if (e.key !== "Enter" && e.key !== " ") return;
              e.preventDefault();
              pick(e, m.key);
            }}
            className="cursor-pointer outline-none"
            transform={`translate(${m.x} ${m.y})`}
            {...handlers(m.key)}
          >
            <g className="transition-transform duration-300 motion-reduce:transition-none" style={{ transform: `scale(${active === m.key ? 1.3 : 0.9})` }}>
              <ellipse rx={4} ry={1.6} fill={COLORS.shadow} opacity={0.25} />
              <path d="M0,0C-2,-5 -7,-8 -7,-13.5a7,7 0 1 1 14,0C7,-8 2,-5 0,0Z" fill={COLORS.ink} stroke="#ffffff" strokeWidth={1} />
              <circle cy={-13.5} r={2.6} fill="#ffffff" />
            </g>
          </g>
        ))}

        {tip && label()}
      </svg>
    </div>
  );
}
