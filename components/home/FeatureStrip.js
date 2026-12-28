import { Truck, ShieldCheck, FlaskConical, Microscope, GraduationCap, Factory, Handshake, ClipboardCheck, HeartPulse } from "lucide-react";
import clsx from "clsx";
import Reveal, { RevealGroup, RevealItem } from "@/components/motion/Reveal";
import { getSiteText } from "@/lib/getSiteText";

// The icons, by position - the points themselves are the admin's.
const ICONS = [Truck, ShieldCheck, FlaskConical, Microscope, GraduationCap, Factory, Handshake, ClipboardCheck, HeartPulse];

const DEFAULT_ITEMS = [
  { heading: "Reliable Supply", text: "Consistent stock & timely delivery" },
  { heading: "Certified Quality", text: "GMP-compliant manufacturing" },
  { heading: "Research Backed", text: "Formulated with veterinary experts" },
  { heading: "Animal Wellness", text: "Focused on better health outcomes" },
];

// The trust strip under the hero, under its own heading.
//
// `items` ([{ heading, text }]) come from the "feature-strip" block in Admin >
// Website Content > Homepage (lib/homeContent.js), and `title` is that
// block's title; up to twelve points show. Up to four stand on the band in a
// row (a line icon over a soft disc, the point, a short magenta rule and a
// line of description, with hairline dividers between columns). More than
// that would make a tall, sparse wall of text, so they become compact cards
// in a grid: three across (two on tablets), icon beside the text.
export default async function FeatureStrip({ items = DEFAULT_ITEMS, title = "" }) {
  const t = await getSiteText();
  const features = items.slice(0, 12).map((item, i) => ({
    icon: ICONS[i % ICONS.length],
    title: item.heading,
    desc: item.text,
  }));
  if (!features.length) return null;
  const compact = features.length > 4;

  if (!compact) {
    return (
      <section className="bg-white">
        <div className="container-page py-10 sm:py-14">
          {title && (
            <Reveal className="mx-auto mb-8 max-w-2xl text-center sm:mb-10">
              <span className="text-xs font-semibold uppercase tracking-[0.25em] text-accent-600">{t("home.strengthsEyebrow")}</span>
              <h2 className="mt-3 font-display text-2xl font-bold tracking-tight text-brand-900 sm:text-3xl">{title}</h2>
            </Reveal>
          )}
          <RevealGroup
            className="grid gap-6 md:grid-cols-[repeat(var(--cols),minmax(0,1fr))] md:gap-5 lg:gap-10"
            style={{ "--cols": features.length }}
            stagger={0.1}
          >
            {features.map(({ icon: Icon, title: heading, desc }) => (
              <RevealItem
                key={heading}
                className="group flex items-start gap-4 md:flex-col lg:flex-row rounded-2xl border-l-4 border-accent-500 bg-accent-50 p-6 ring-1 ring-accent-100 transition-[transform,box-shadow] duration-300 hover:-translate-y-1 hover:shadow-lg hover:shadow-accent-500/20"
                distance={14}
                duration={0.5}
              >
                <span aria-hidden="true" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-accent-500 text-white shadow-sm shadow-accent-500/30">
                  <Icon size={22} strokeWidth={1.6} absoluteStrokeWidth />
                </span>
                <div className="min-w-0">
                  <h3 className="font-display text-sm font-semibold leading-relaxed tracking-tight text-brand-900 sm:text-[0.95rem]">{heading}</h3>
                  {desc && <p className="mt-1.5 text-sm leading-relaxed text-ink-soft">{desc}</p>}
                </div>
              </RevealItem>
            ))}
          </RevealGroup>
        </div>
      </section>
    );
  }

  return (
    <section className="bg-brand-100">
      <div className="container-page py-12 sm:py-16">
        {title && (
          <Reveal className="mx-auto mb-8 max-w-2xl text-center sm:mb-10">
            <h2 className="font-display text-2xl font-extrabold tracking-tight text-brand-800 sm:text-3xl">{title}</h2>
            <span aria-hidden="true" className="mx-auto mt-4 block h-1 w-14 rounded-full bg-accent-400" />
          </Reveal>
        )}

        {/* Equal spacing in the row layout: every column has the same padding
            on both sides and the dividers sit between them. The grid is pulled
            out by that padding (-mx) so the first and last columns still line
            up with the page edges. Phones: a compact two-by-two grid. */}
        <RevealGroup
          className={clsx(
            "grid",
            compact
              ? "gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:gap-5"
              : "gap-5 md:grid-cols-[repeat(var(--cols),minmax(0,1fr))] lg:gap-6"
          )}
          style={{ "--cols": features.length }}
          stagger={0.08}
        >
          {features.map(({ icon: Icon, title: heading, desc }, i) =>
            compact ? (
              <RevealItem
                key={heading}
                className="group rounded-2xl bg-white p-5 ring-1 ring-brand-100 transition-[transform,box-shadow] duration-300 hover:-translate-y-1 hover:shadow-lg hover:shadow-brand-800/10 hover:ring-accent-300"
                distance={14}
                duration={0.5}
              >
                <div className="flex h-full items-start gap-4">
                  <span
                    aria-hidden="true"
                    className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-brand-100 text-brand-700 transition-all duration-300 group-hover:rotate-3 group-hover:scale-110 group-hover:bg-brand-600 group-hover:text-white"
                  >
                    <Icon size={24} strokeWidth={1.6} absoluteStrokeWidth />
                  </span>
                  <div className="min-w-0 flex-1">
                    <h3 className="font-display text-base font-semibold leading-snug tracking-tight text-brand-800">{heading}</h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-ink-soft">{desc}</p>
                  </div>
                </div>
              </RevealItem>
            ) : (
              <RevealItem
                key={heading}
                className="group relative overflow-hidden rounded-3xl bg-white p-7 pt-8 shadow-sm ring-1 ring-brand-200/70 transition-[transform,box-shadow] duration-300 hover:-translate-y-1.5 hover:shadow-xl hover:shadow-brand-800/15 sm:p-8"
                distance={14}
                duration={0.5}
              >
                <span aria-hidden="true" className="absolute inset-x-0 top-0 h-1 origin-left scale-x-30 bg-gradient-to-r from-accent-500 to-brand-600 transition-transform duration-500 group-hover:scale-x-100" />
                <span aria-hidden="true" className="pointer-events-none absolute -right-2 -top-4 font-display text-8xl font-extrabold leading-none text-brand-100/80 select-none">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <span
                  aria-hidden="true"
                  className="relative flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-accent-500 to-brand-600 text-white shadow-lg shadow-accent-500/25 transition-transform duration-300 group-hover:-rotate-6 group-hover:scale-110"
                >
                  <Icon size={26} strokeWidth={1.6} absoluteStrokeWidth />
                </span>
                <h3 className="relative mt-6 font-display text-lg font-semibold leading-snug tracking-tight text-brand-800">{heading}</h3>
                {desc && <p className="relative mt-2.5 text-sm leading-relaxed text-ink-soft">{desc}</p>}

              </RevealItem>
            )
          )}
        </RevealGroup>
      </div>
    </section>
  );
}
