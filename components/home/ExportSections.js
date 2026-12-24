import clsx from "clsx";
import {
  Bird, ChevronDown, Factory, FileCheck, Fish, FlaskConical, Globe2, Handshake, Layers, Milk, Package,
  PiggyBank, Plus, Stethoscope,
} from "lucide-react";
import SiteImage from "@/components/ui/SiteImage";
import Reveal from "@/components/motion/Reveal";
import { DrawLine } from "@/components/motion/effects";

// The Export page's parts below the banner, around the map: an overview with
// the figures, the species, why Provet, and our partners. The words and
// photos are Admin > Website Content > Export; app/(public)/export/page.js
// reads the blocks and passes them here.

const STRENGTH_ICONS = [Factory, FileCheck, FlaskConical, Globe2, Package, Handshake];
// By name, so the right icon follows a species if the rows are reordered.
const SPECIES_ICONS = [[/poultry/i, Bird], [/swine|pig/i, PiggyBank], [/cattle|dairy/i, Milk], [/aqua|fish|shrimp/i, Fish]];

// Tried in order: "Poultry ... integrators" and "Feed manufacturers" are matched
// before the broader words.
const PARTNER_ICONS = [[/importer|distributor/i, Globe2], [/feed|mill/i, Factory], [/integrator|poultry|livestock/i, Bird], [/veterinar|nutrition|consult/i, Stethoscope]];

const eyebrowClass = "text-xs font-bold uppercase tracking-[0.3em]";

function Eyebrow({ children, center, light }) {
  return (
    <p className={clsx(eyebrowClass, "flex items-center gap-4", center && "justify-center", light ? "text-accent-200" : "text-accent-600")}>
      <DrawLine origin="left" className="block h-px w-12 bg-current" />
      {children}
    </p>
  );
}

// The rest of a longer text, folded away until it is asked for.
function More({ paragraphs, label, center }) {
  if (!paragraphs.length) return null;
  return (
    <details className={clsx("group mt-6", center && "text-center")}>
      <summary className={clsx("inline-flex cursor-pointer list-none items-center gap-2 text-sm font-bold text-brand-700 [&::-webkit-details-marker]:hidden")}>
        {label}
        <ChevronDown size={16} aria-hidden="true" className="transition-transform group-open:rotate-180" />
      </summary>
      <div className="mt-2">
        {paragraphs.map((p) => (
          <p key={p} className="mt-4 text-pretty text-base leading-8 text-ink-soft">{p}</p>
        ))}
      </div>
    </details>
  );
}

// The figures as one ribbon of interlocking arrows in the logo colours.
const ARROW = "polygon(0 0, calc(100% - 28px) 0, 100% 50%, calc(100% - 28px) 100%, 0 100%, 28px 50%)";
function StatRibbon({ stats }) {
  return (
    <ul className="container-page mt-10 flex flex-col gap-2 md:flex-row md:gap-0">
      {stats.map((stat, i) => (
        <li
          key={stat.heading + stat.text}
          className={clsx("flex min-h-20 flex-1 items-center justify-center gap-4 px-12 py-4 text-left text-white", i % 2 ? "bg-accent-500" : "bg-brand-600")}
          // Each arrow tucks into the notch of the next; a sliver stays white between.
          style={{ clipPath: ARROW, marginInlineStart: i ? "-18px" : 0 }}
        >
          <span className="font-display text-3xl font-extrabold tracking-tight">{stat.heading}</span>
          <span className="max-w-44 text-sm font-medium leading-snug">{stat.text}</span>
        </li>
      ))}
    </ul>
  );
}

// The introduction, centred: heading, opening line, the figures and a wide photo.
export function ExportOverview({ eyebrow, moreLabel, title, lead, rest, closing, photo, stats }) {
  return (
    <section className="bg-white pt-10 sm:pt-12">
      <div className="container-page text-center">
        {title && (
          <div className="mx-auto max-w-4xl">
            <Eyebrow center>{eyebrow}</Eyebrow>
            <h2 className="mt-4 text-balance text-3xl font-extrabold leading-[1.15] tracking-[-0.03em] text-brand-900 sm:text-4xl lg:text-5xl">
              {title}
            </h2>
            {lead && <p className="mx-auto mt-5 max-w-3xl text-pretty text-xl font-light leading-9 text-brand-700">{lead}</p>}
            <div className="mx-auto max-w-2xl">
              <More center paragraphs={rest} label={moreLabel} />
            </div>
          </div>
        )}
      </div>
      {stats.length > 0 && <StatRibbon stats={stats} />}
      {photo && (
        <div className="relative mt-10 w-full">
          <div className="relative h-72 sm:h-[32rem]">
            <SiteImage src={photo} alt="" sizes="100vw" className="absolute inset-0 h-full w-full object-cover object-[50%_62%]" />
            {closing && <span aria-hidden="true" className="absolute inset-x-0 bottom-0 hidden h-48 bg-gradient-to-t from-brand-900/95 via-brand-900/60 to-transparent sm:block" />}
          </div>
          {/* On the photo, low enough to leave the handshake clear; on phones,
              where there is no room for that, under it. */}
          {closing && (
            <p className="container-page py-8 text-balance text-center font-display text-xl font-bold leading-relaxed text-brand-900 sm:absolute sm:inset-x-0 sm:bottom-0 sm:py-4 sm:text-[1.75rem] sm:leading-snug sm:text-white">{closing}</p>
          )}
        </div>
      )}
    </section>
  );
}

// One tall photo box to each species, side by side and edge to edge.
export function ExportSpecies({ eyebrow, title, items }) {
  if (!items.length) return null;
  return (
    <section className="bg-white pt-16 sm:pt-20">
      <div className="container-page text-center">
        <Eyebrow center>{eyebrow}</Eyebrow>
        <h2 className="mt-5 text-balance text-2xl font-extrabold tracking-[-0.025em] text-brand-900 sm:text-4xl">{title}</h2>
      </div>
      <ul className="mt-12 grid sm:grid-cols-2 lg:grid-flow-col lg:auto-cols-fr lg:grid-cols-none">
        {items.map((item) => {
          const Icon = SPECIES_ICONS.find(([re]) => re.test(item.heading))?.[1] ?? Layers;
          return (
            <li key={item.heading} className="relative isolate flex min-h-[28rem] flex-col justify-end overflow-hidden bg-brand-700 p-7 text-white">
              {item.photo && (
                <>
                  <SiteImage src={item.photo} alt="" sizes="(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw" className="absolute inset-0 -z-20 h-full w-full object-cover object-top" />
                  <span
                    aria-hidden="true"
                    className="absolute inset-0 -z-10 bg-gradient-to-t from-brand-900/95 via-brand-900/55 to-transparent"
                  />
                </>
              )}
              <Icon size={34} strokeWidth={1.75} aria-hidden="true" />
              <h3 className="mt-3 font-display text-3xl font-extrabold">{item.heading}</h3>
              {item.text && <p className="mt-2 text-base leading-7 text-white/90">{item.text}</p>}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

// Our presence on the left, holding its place, beside the strengths.
export function ExportWhy({ presence, strengths, moreLabel }) {
  const items = strengths?.items ?? [];
  if (!presence && !items.length) return null;
  const [lead, ...rest] = presence?.paragraphs ?? [];
  return (
    <section className="bg-white pb-8 pt-16 sm:pt-20">
      <div className={clsx("container-page grid items-start gap-16 lg:gap-24", presence && items.length && "lg:grid-cols-2")}>
        {presence && (
          <div className="lg:sticky lg:top-28">
            <Eyebrow>{presence.eyebrow}</Eyebrow>
            <h2 className="mt-6 text-balance text-3xl font-extrabold leading-[1.15] tracking-[-0.03em] text-brand-900 sm:text-4xl">{presence.title}</h2>
            {lead && <p className="mt-6 text-pretty text-lg font-light leading-8 text-brand-800">{lead}</p>}
            <More paragraphs={rest} label={moreLabel} />
            {presence.photo && (
              <Reveal className="relative mt-10 aspect-[4/3] overflow-hidden">
                <SiteImage src={presence.photo} alt="" sizes="(min-width: 1024px) 45vw, 100vw" className="absolute inset-0 h-full w-full object-cover" />
              </Reveal>
            )}
          </div>
        )}
        {items.length > 0 && (
          <div>
            <Eyebrow>{strengths.eyebrow}</Eyebrow>
            <h2 className="mt-6 text-balance text-2xl font-extrabold leading-snug tracking-tight text-brand-900 sm:text-3xl">{strengths.title}</h2>
            <div className="mt-8 border-t border-brand-200">
              {items.map((item, i) => {
                const Icon = STRENGTH_ICONS[i % STRENGTH_ICONS.length];
                return (
                  <details key={item.heading} name="export-strength" open={i === 0} className="group border-b border-brand-200">
                    <summary className="flex cursor-pointer list-none items-center gap-5 py-7 [&::-webkit-details-marker]:hidden">
                      <Icon size={32} strokeWidth={1.1} aria-hidden="true" className="shrink-0 text-brand-400 transition-colors group-open:text-accent-600" />
                      <h3 className="flex-1 font-display text-lg font-bold text-brand-900 sm:text-xl">{item.heading}</h3>
                      <Plus size={20} aria-hidden="true" className="shrink-0 text-brand-400 transition-transform duration-300 group-open:rotate-45" />
                    </summary>
                    <p className="pb-7 pl-[3.25rem] text-pretty text-base leading-8 text-ink-soft">{item.text}</p>
                  </details>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

// Who we work with: the words in a logo-blue shape, the kinds of partner beside
// it under solid icon circles. Flat logo colours, and no scroll animation so it
// is never blank while being read.
export function ExportPartner({ partners }) {
  if (!partners) return null;
  return (
    <section className="bg-brand-50 py-10">
      <div className="container-page grid items-stretch gap-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-12">
        <div className="flex flex-col justify-center rounded-3xl rounded-br-[5rem] rounded-tl-[5rem] bg-brand-600 p-8 text-white sm:p-12">
          <p className={clsx(eyebrowClass, "tracking-[0.22em]")}>{partners.eyebrow}</p>
          <span aria-hidden="true" className="mt-4 block h-1 w-14 rounded-full bg-accent-500" />
          <h2 className="mt-5 text-balance text-2xl font-extrabold leading-tight tracking-[-0.02em] sm:text-3xl">{partners.title}</h2>
          {[...partners.before, ...partners.after].map((p) => (
            <p key={p} className="mt-4 text-pretty text-sm leading-7 text-white">{p}</p>
          ))}
        </div>

        <div className="self-center">
          {partners.label && (
            <h3 className="font-display text-xl font-bold text-brand-600">{partners.label}</h3>
          )}
          <ul className="mt-7 grid gap-x-8 gap-y-7 sm:grid-cols-2">
            {partners.names.map((name, i) => {
              const Icon = PARTNER_ICONS.find(([re]) => re.test(name))?.[1] ?? Handshake;
              return (
                <li key={name} className="group flex items-center gap-4 last:odd:sm:col-span-2">
                  <span className={clsx("flex h-16 w-16 shrink-0 items-center justify-center rounded-full text-white transition-transform duration-300 group-hover:scale-110", i % 2 ? "bg-brand-600" : "bg-accent-500")}>
                    <Icon size={28} strokeWidth={1.5} aria-hidden="true" />
                  </span>
                  <p className="text-pretty font-display text-base font-bold leading-snug text-brand-900 sm:text-lg">{name}</p>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </section>
  );
}
