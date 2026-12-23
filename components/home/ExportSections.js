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

const STAT_ICONS = [[/countr/i, Globe2], [/segment|species/i, Layers], [/partner|network/i, Handshake]];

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

function StatsBand({ stats }) {
  return (
    <dl className="mx-auto mt-10 flex max-w-5xl flex-col gap-6 rounded-3xl rounded-br-[3.5rem] rounded-tl-[3.5rem] bg-brand-600 px-8 py-7 text-left text-white md:flex-row md:items-center md:justify-between md:px-12">
      {stats.map((stat) => {
        const Icon = STAT_ICONS.find(([re]) => re.test(stat.text))?.[1] ?? Layers;
        return (
          <div key={stat.heading + stat.text} className="flex items-center gap-4">
            <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-accent-500">
              <Icon size={26} strokeWidth={1.5} aria-hidden="true" />
            </span>
            <div className="flex flex-col-reverse">
              <dt className="max-w-48 text-sm leading-snug">{stat.text}</dt>
              <dd className="font-display text-3xl font-extrabold leading-tight tracking-tight">{stat.heading}</dd>
            </div>
          </div>
        );
      })}
    </dl>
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
        {stats.length > 0 && <StatsBand stats={stats} />}
      </div>
      {photo && (
        <div className="relative mt-10 h-72 w-full sm:h-[32rem]">
          <SiteImage src={photo} alt="" sizes="100vw" className="absolute inset-0 h-full w-full object-cover" />
          {closing && (
            <>
              <span aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-brand-900/85 via-brand-900/25 to-transparent" />
              <p className="container-page absolute inset-x-0 bottom-0 pb-10 text-balance text-center font-display text-xl font-bold leading-relaxed text-white sm:pb-14 sm:text-3xl sm:leading-relaxed">{closing}</p>
            </>
          )}
        </div>
      )}
    </section>
  );
}

// The species in one row: round photos strung on a fine line, no boxes.
export function ExportSpecies({ eyebrow, title, items }) {
  if (!items.length) return null;
  return (
    <section className="bg-white py-16 sm:py-20">
      <div className="container-page text-center">
        <Eyebrow center>{eyebrow}</Eyebrow>
        <h2 className="mt-5 text-balance text-2xl font-extrabold tracking-[-0.025em] text-brand-900 sm:text-4xl">{title}</h2>

        <div className="relative mt-12">
          {/* Runs behind the photos, only where all four share a row. */}
          <DrawLine origin="left" duration={1.4} className="absolute inset-x-[12%] top-24 hidden h-px bg-gradient-to-r from-transparent via-brand-300 to-transparent lg:block" />
          <ul className="grid grid-cols-2 gap-x-6 gap-y-10 lg:grid-cols-4">
            {items.map((item, i) => {
              const Icon = SPECIES_ICONS.find(([re]) => re.test(item.heading))?.[1] ?? Layers;
              return (
                <li key={item.heading}>
                  <Reveal delay={0.1 * i} className="group flex flex-col items-center">
                    <div className="relative">
                      <span aria-hidden="true" className="absolute -inset-2 rounded-full border border-brand-200 transition-all duration-500 group-hover:-inset-3 group-hover:border-accent-400" />
                      <div className="relative h-36 w-36 overflow-hidden rounded-full bg-gradient-to-br from-brand-500 to-brand-900 sm:h-48 sm:w-48">
                        {item.photo && (
                          <SiteImage src={item.photo} alt="" sizes="192px" className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 motion-safe:group-hover:scale-110" />
                        )}
                      </div>
                      <span className="absolute -bottom-3 left-1/2 flex h-11 w-11 -translate-x-1/2 items-center justify-center rounded-full bg-white text-accent-600 shadow-[0_10px_24px_-10px_rgba(21,18,48,0.45)]">
                        <Icon size={22} strokeWidth={1.4} aria-hidden="true" />
                      </span>
                    </div>
                    <h3 className="mt-9 font-display text-xl font-bold text-brand-900">{item.heading}</h3>
                    <p className="mt-2 max-w-[16rem] text-pretty text-sm leading-6 text-ink-soft">{item.text}</p>
                  </Reveal>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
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
