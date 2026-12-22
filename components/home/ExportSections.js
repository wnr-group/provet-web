import {
  Bird, ChevronDown, Factory, FileCheck, Fish, FlaskConical, Globe2, Handshake, Layers, MapPin, Milk, Network, Package,
  PiggyBank, Stethoscope, Users, Wheat,
} from "lucide-react";
import SectionHeading from "@/components/ui/SectionHeading";
import SiteImage from "@/components/ui/SiteImage";
import Reveal from "@/components/motion/Reveal";
import { parseHeadedItems } from "@/lib/contentFormat";

// The Export page's sections around the map, each drawn from one block in Admin
// > Website Content > Export (lib/exportContent.js). Each has its own shape, so
// the page does not read as one long run of the same thing.

const PRESENCE_ICONS = [MapPin, Network, Handshake];
const REACH_ICONS = [Globe2, Layers, Network];
const STRENGTH_ICONS = [Factory, FileCheck, FlaskConical, Globe2, Package, Handshake];
const PARTNER_ICONS = [Globe2, Wheat, Users, Stethoscope, Handshake];
// By name, so the right icon follows a species if the rows are reordered.
const SPECIES_ICONS = [[/poultry/i, Bird], [/swine|pig/i, PiggyBank], [/cattle|dairy/i, Milk], [/aqua|fish|shrimp/i, Fish]];

const paragraphs = (body) =>
  String(body || "")
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);

function Glyph({ icon: Icon, size = 28, className = "text-brand-600" }) {
  return <Icon size={size} strokeWidth={1.75} aria-hidden="true" className={`shrink-0 ${className}`} />;
}

function Heading({ eyebrow, title }) {
  return (
    <Reveal>
      <SectionHeading animated align="center" eyebrow={eyebrow} title={title} />
    </Reveal>
  );
}

// Words beside two overlapping photos.
export function ExportIntro({ eyebrow, block }) {
  if (!block) return null;
  const [lead, ...rest] = paragraphs(block.body);
  // With three or more, the last paragraph is the sign-off.
  const closing = rest.length > 1 ? rest.pop() : "";
  const main = block.image;
  const second = block.config?.photos?.second;
  return (
    <section className="bg-white py-14 sm:py-20">
      <div className="container-page grid items-center gap-12 lg:grid-cols-2 lg:gap-16">
        <div>
          <SectionHeading align="left" eyebrow={eyebrow} title={block.title} />
          <div>
            {lead && <p className="mt-8 text-pretty text-xl font-medium leading-relaxed text-ink">{lead}</p>}
            {rest.map((p) => (
              <p key={p} className="mt-5 text-base leading-7 text-ink">{p}</p>
            ))}
            {closing && (
              <p className="mt-8 border-l-4 border-accent-500 pl-5 font-display text-xl font-bold leading-relaxed text-brand-700">{closing}</p>
            )}
          </div>
        </div>
        {(main || second) && (
          <Reveal delay={0.1} className="relative aspect-square w-full">
            {main && (
              <div className={`absolute right-0 top-0 overflow-hidden rounded-[3rem] rounded-bl-none ${second ? "h-[72%] w-[80%]" : "h-full w-full"}`}>
                <SiteImage src={main} alt="" sizes="(min-width: 1024px) 40vw, 80vw" className="absolute inset-0 h-full w-full object-cover" />
              </div>
            )}
            {second && (
              <div className="absolute bottom-0 left-0 h-[52%] w-[58%] overflow-hidden rounded-full border-8 border-white shadow-lift">
                <SiteImage src={second} alt="" sizes="(min-width: 1024px) 28vw, 58vw" className="absolute inset-0 h-full w-full object-cover" />
              </div>
            )}
          </Reveal>
        )}
      </div>
    </section>
  );
}

export function ExportPresence({ eyebrow, presence, reach }) {
  const stats = reach ? parseHeadedItems(reach.body) : [];
  if (!presence && !stats.length) return null;
  return (
    <>
      {presence && (
        // Half photo, edge to edge, half words.
        <section className={`bg-brand-50 ${presence.image ? "lg:grid lg:grid-cols-2" : ""}`}>
          {presence.image && (
            <div className="relative h-72 sm:h-96 lg:h-auto">
              <SiteImage src={presence.image} alt="" sizes="(min-width: 1024px) 50vw, 100vw" className="absolute inset-0 h-full w-full object-cover" />
            </div>
          )}
          <div className="max-w-2xl px-4 py-14 sm:px-10 sm:py-20 lg:px-16">
            <Reveal>
              <SectionHeading animated align="left" eyebrow={eyebrow} title={presence.title} />
            </Reveal>
            <ul className="mt-10 space-y-8">
              {paragraphs(presence.body).map((p, i) => (
                <li key={p}>
                  <Reveal delay={0.08 * i} className="flex gap-5">
                    <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-accent-500">
                      <Glyph icon={PRESENCE_ICONS[i % PRESENCE_ICONS.length]} size={26} className="text-white" />
                    </span>
                    <p className="text-base leading-7 text-ink">{p}</p>
                  </Reveal>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}
      {stats.length > 0 && (
        <section className="bg-brand-600 py-12 text-white sm:py-16">
          <div className="container-page">
            {reach.title && <h3 className="text-center font-display text-2xl font-extrabold">{reach.title}</h3>}
            <span aria-hidden="true" className="mx-auto mt-3 block h-1 w-14 rounded-full bg-white" />
            <ul className="mt-8 grid gap-10 sm:grid-cols-3 sm:gap-0 sm:divide-x sm:divide-white/30">
              {stats.map((s, i) => (
                <li key={s.heading + s.text} className="flex flex-col items-center px-4 text-center">
                  <span className="flex h-16 w-16 items-center justify-center rounded-full bg-accent-500">
                    <Glyph icon={REACH_ICONS[i % REACH_ICONS.length]} size={32} className="text-white" />
                  </span>
                  <span className="mt-4 font-display text-5xl font-extrabold">{s.heading}</span>
                  <span className="mt-2 text-lg font-medium">{s.text}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}
    </>
  );
}

// The headings in a list, one open at a time, beside a photo: the long text is
// there when it is wanted without filling the page.
export function ExportStrengths({ eyebrow, block }) {
  const items = block ? parseHeadedItems(block.body) : [];
  if (!items.length) return null;
  const photo = block.config?.photos?.main;
  return (
    <section className="bg-white py-14 sm:py-20">
      <div className="container-page">
        <Heading eyebrow={eyebrow} title={block.title} />
        <div className={`mt-12 grid gap-10 lg:gap-14 ${photo ? "lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]" : "mx-auto max-w-3xl"}`}>
          {photo && <Reveal className="relative hidden overflow-hidden rounded-3xl lg:block">
            <SiteImage src={photo} alt="" sizes="40vw" className="absolute inset-0 h-full w-full object-cover" />
          </Reveal>}
          <div className="divide-y divide-brand-100 border-y border-brand-100">
            {items.map((item, i) => (
              <details key={item.heading} name="export-strength" open={i === 0} className="group">
                <summary className="flex cursor-pointer list-none items-center gap-5 rounded-xl px-3 py-5 focus-visible:-outline-offset-2 [&::-webkit-details-marker]:hidden">
                  <Glyph icon={STRENGTH_ICONS[i % STRENGTH_ICONS.length]} className="text-accent-600" />
                  <h3 className="flex-1 font-display text-xl font-bold text-brand-700">{item.heading}</h3>
                  <ChevronDown aria-hidden="true" className="shrink-0 text-brand-400 transition-transform group-open:rotate-180" />
                </summary>
                <p className="pb-6 pl-[3.75rem] pr-3 text-base leading-7 text-ink">{item.text}</p>
              </details>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

// One tall photo to each species, edge to edge.
export function ExportSegments({ eyebrow, block }) {
  const items = block ? parseHeadedItems(block.body) : [];
  if (!items.length) return null;
  return (
    <section className="bg-white pt-14 sm:pt-20">
      <div className="container-page">
        <Heading eyebrow={eyebrow} title={block.title} />
      </div>
      <ul className="mt-12 grid sm:grid-cols-2 lg:grid-flow-col lg:auto-cols-fr lg:grid-cols-none">
        {items.map((item) => {
          const Icon = SPECIES_ICONS.find(([re]) => re.test(item.heading))?.[1] ?? Layers;
          const photo = block.config?.gallery?.[item.heading]?.[0];
          return (
            <li key={item.heading} className="relative isolate flex min-h-[28rem] flex-col justify-end overflow-hidden bg-gradient-to-br from-accent-500 to-brand-700 p-7 text-white">
              {photo ? (
                <SiteImage src={photo} alt="" sizes="(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw" className="absolute inset-0 -z-20 h-full w-full object-cover" />
              ) : (
                <Icon aria-hidden="true" size={180} strokeWidth={1} className="absolute left-1/2 top-12 -z-10 -translate-x-1/2 text-white/30" />
              )}
              <span aria-hidden="true" className="absolute inset-0 -z-10 bg-gradient-to-t from-brand-900/95 via-brand-900/55 to-transparent" />
              <Glyph icon={Icon} size={34} className="text-white" />
              <h3 className="mt-3 font-display text-3xl font-extrabold">{item.heading}</h3>
              {item.text && <p className="mt-2 text-base leading-7 text-white/90">{item.text}</p>}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

// The words on the left, who we work with as large rows on the right.
export function ExportPartners({ eyebrow, block }) {
  if (!block) return null;
  const parts = paragraphs(block.body);
  const isList = (p) => p.startsWith("- ");
  const partners = parts.filter(isList).flatMap((p) => p.split("\n")).map((l) => l.replace(/^-\s*/, "").trim()).filter(Boolean);
  const listAt = parts.findIndex(isList);
  const before = listAt < 0 ? parts : parts.slice(0, listAt);
  const after = listAt < 0 ? [] : parts.slice(listAt).filter((p) => !isList(p));
  // A short line ending in a colon introduces the list.
  const label = before.at(-1)?.endsWith(":") ? before.at(-1) : "";
  return (
    <section className="bg-brand-50 py-14 sm:py-20">
      <div className="container-page grid items-start gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-16">
        <div className="lg:sticky lg:top-28">
          <SectionHeading animated align="left" eyebrow={eyebrow} title={block.title} />
          {(label ? before.slice(0, -1) : before).map((p) => (
            <p key={p} className="mt-6 text-lg leading-relaxed text-ink">{p}</p>
          ))}
          {after.map((p) => (
            <p key={p} className="mt-6 border-l-4 border-accent-500 pl-5 text-base font-semibold leading-7 text-brand-700">{p}</p>
          ))}
        </div>

        <div>
          {label && <h3 className="mb-5 font-display text-xl font-bold text-brand-700">{label}</h3>}
          <ul className="space-y-3">
            {partners.map((name, i) => (
              <li key={name}>
                <Reveal delay={0.05 * i} direction="left" className="flex items-center gap-5 rounded-full bg-white py-3 pl-3 pr-8 shadow-card">
                  <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-brand-600">
                    <Glyph icon={PARTNER_ICONS[i % PARTNER_ICONS.length]} size={26} className="text-white" />
                  </span>
                  <span className="text-lg font-semibold leading-snug text-ink">{name}</span>
                </Reveal>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
