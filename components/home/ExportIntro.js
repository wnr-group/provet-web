import clsx from "clsx";
import { Globe2, Handshake, Layers } from "lucide-react";
import SectionHeading from "@/components/ui/SectionHeading";
import SiteImage from "@/components/ui/SiteImage";
import Reveal from "@/components/motion/Reveal";
import { getSiteText } from "@/lib/getSiteText";

// The Export page's introduction, above the map: the "intro" block (heading,
// text, optional photo) and the "highlights" block (one card per "Heading:
// text" row). See lib/exportContent.js.
const ICONS = [Layers, Handshake, Globe2];

export default async function ExportIntro({ title, body, image, highlights = [] }) {
  const t = await getSiteText();
  const paragraphs = String(body || "")
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);
  const hasText = Boolean(title || paragraphs.length);
  if (!hasText && !highlights.length) return null;

  return (
    <section className="bg-white py-12 sm:py-16">
      <div className="container-page">
        {hasText && (
          <div className={clsx(image ? "grid items-center gap-10 lg:grid-cols-2" : "mx-auto max-w-3xl text-center")}>
            <Reveal>
              {title && (
                <SectionHeading animated align={image ? "left" : "center"} eyebrow={t("export.eyebrow")} title={title} />
              )}
              <div className="mt-5 space-y-4 leading-relaxed text-ink-soft">
                {paragraphs.map((p, i) => (
                  <p key={i}>{p}</p>
                ))}
              </div>
            </Reveal>
            {image && (
              <Reveal delay={0.1}>
                <div className="relative aspect-[4/3] overflow-hidden rounded-3xl shadow-card ring-1 ring-brand-100">
                  <SiteImage src={image} alt="" sizes="(min-width: 1024px) 45vw, 100vw" className="absolute inset-0 h-full w-full object-cover" />
                </div>
              </Reveal>
            )}
          </div>
        )}

        {highlights.length > 0 && (
          <ul className={clsx("flex flex-wrap justify-center gap-5", hasText && "mt-10")}>
            {highlights.map((item, i) => {
              const Icon = ICONS[i % ICONS.length];
              return (
                <li key={i} className="flex w-full sm:w-[calc(50%-0.625rem)] lg:w-[calc(33.333%-0.834rem)]">
                  <Reveal delay={0.08 * i} className="w-full">
                    <div className="h-full rounded-2xl border-t-4 border-accent-500 bg-brand-50 p-6 ring-1 ring-brand-100 transition duration-300 hover:-translate-y-1 hover:shadow-card motion-reduce:hover:translate-y-0">
                      <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-white text-accent-600 shadow-soft">
                        <Icon size={22} aria-hidden="true" />
                      </span>
                      <h3 className="mt-4 text-lg font-bold text-ink">{item.heading}</h3>
                      {item.text && <p className="mt-2 text-sm leading-relaxed text-ink-soft">{item.text}</p>}
                    </div>
                  </Reveal>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </section>
  );
}
