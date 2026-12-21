import { BookOpen, Fish, Feather, Beef } from "lucide-react";
import Reveal from "@/components/motion/Reveal";
import { Tilt, Parallax, DrawLine, SplitText } from "@/components/motion/effects";
import Counter from "@/components/motion/Counter";
import { getSiteText } from "@/lib/getSiteText";

// The About page's "Our Story": an editorial split, a layered picture on one
// side and the story set as a lead paragraph on the other.
//
// The picture is a small 3D scene rather than an image in a card: a gradient
// plate set back, the main photo, an aquaculture inset overlapping its corner
// and a "founded" tag floating in front, each at its own depth, so the whole
// composition leans toward the pointer (Tilt) and the layers slide against one
// another. On hover the photos zoom slowly, the overlay deepens and a caption
// rises; while scrolling the main photo drifts inside its frame (Parallax).
//
// Scrolling adds depth: the main photo and the aquaculture inset drift in
// opposite directions, so the layers separate as the section passes; the
// heading uncovers word by word and the figures count up once seen.
//
// Tilt and Parallax switch themselves off on touch screens and under
// prefers-reduced-motion; the CSS hover movement is `motion-safe:` only, with
// the global reduced-motion rule in globals.css as the backstop.
export default async function OurStory({ story }) {
  const t = await getSiteText();
  if (!story?.title && !story?.body) return null;

  // The first sentence leads, larger; the rest follows as body copy.
  const body = String(story.body || "").trim();
  const split = body.match(/^(.+?[.!?])\s+([\s\S]+)$/);
  const lead = split ? split[1] : body;
  const rest = split ? split[2] : "";

  return (
    <section className="relative overflow-hidden bg-white py-12 sm:py-16">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-40 top-10 h-96 w-96 rounded-full bg-[radial-gradient(circle,rgba(72,62,168,0.10),transparent_65%)]"
      />
      <div className="container-page grid items-center gap-10 lg:grid-cols-[1.05fr_0.95fr] lg:gap-14">
        <Reveal direction="right">
          <Tilt max={6} lift={1.02} shadow className="mx-auto w-full max-w-xl">
            <figure className="group relative pb-10 pr-8 [transform-style:preserve-3d] sm:pb-12 sm:pr-14">
              {/* Plate set back behind the photo. */}
              <div
                aria-hidden="true"
                className="absolute inset-0 bottom-10 right-8 translate-x-5 translate-y-5 rounded-[2rem] bg-brand-600 opacity-90 [transform:translateZ(-40px)] sm:bottom-12 sm:right-14 sm:translate-x-7 sm:translate-y-7"
              />
              <div
                aria-hidden="true"
                className="bg-dots absolute -left-6 -top-6 h-32 w-32 text-brand-300/60 [transform:translateZ(-20px)]"
              />

              {/* Main photo */}
              <div className="relative aspect-[5/4] overflow-hidden rounded-[2rem] bg-mist-100 shadow-card ring-1 ring-black/5">
                <Parallax distance={18} className="absolute -inset-y-[6%] inset-x-0">
                  {/* eslint-disable-next-line @next/next/no-img-element -- fixed decorative photo */}
                  <img
                    src={t("images.storyMain")}
                    alt="White broiler hens in a commercial poultry house"
                    loading="lazy"
                    className="h-full w-full object-cover motion-safe:transition-transform motion-safe:duration-[1400ms] motion-safe:ease-out motion-safe:group-hover:scale-[1.07]"
                  />
                </Parallax>
                <span
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-t from-brand-900/65 via-brand-900/10 to-transparent opacity-70 transition-opacity duration-700 group-hover:opacity-100"
                />
                <figcaption className="absolute bottom-0 left-0 flex max-w-[75%] flex-wrap items-center gap-x-2 gap-y-1 p-5 text-sm font-semibold text-white motion-safe:translate-y-2 motion-safe:opacity-80 motion-safe:transition motion-safe:duration-500 motion-safe:group-hover:translate-y-0 motion-safe:group-hover:opacity-100 sm:p-6">
                  <Feather size={15} className="text-accent-300" /> {t("story.tagPoultry")}
                  <span className="text-white/40">·</span>
                  <Fish size={15} className="text-accent-300" /> {t("story.tagAqua")}
                  <span className="text-white/40">·</span>
                  <Beef size={15} className="text-accent-300" /> {t("story.tagLivestock")}
                </figcaption>
              </div>

              {/* Aquaculture inset, floating in front of the corner. */}
              <div className="absolute bottom-0 right-0 w-[40%] [transform:translateZ(45px)]">
                <Parallax distance={-22}>
                  <div className="aspect-square overflow-hidden rounded-3xl bg-mist-100 shadow-[0_24px_40px_-18px_rgba(21,18,48,0.55)] ring-[6px] ring-white motion-safe:transition-transform motion-safe:duration-700 motion-safe:ease-out motion-safe:group-hover:-translate-x-2 motion-safe:group-hover:-translate-y-2">
                    {/* eslint-disable-next-line @next/next/no-img-element -- fixed decorative photo */}
                    <img
                      src={t("images.storyInset")}
                      alt="Circular fish-farm pens seen from above"
                      loading="lazy"
                      className="h-full w-full object-cover motion-safe:transition-transform motion-safe:duration-[1400ms] motion-safe:ease-out motion-safe:group-hover:scale-110"
                    />
                  </div>
                </Parallax>
              </div>

              {/* Founded tag, frontmost. */}
              <div className="absolute left-1 top-6 rounded-2xl bg-white px-4 py-3 shadow-card ring-1 ring-brand-100 [transform:translateZ(70px)] motion-safe:transition-transform motion-safe:duration-500 motion-safe:group-hover:-translate-y-1 sm:-left-6 sm:top-8">
                <p className="text-xs font-medium text-ink-soft">{t("story.sinceLabel")}</p>
                <p className="mt-1 font-display text-2xl font-extrabold leading-none text-brand-700">{t("story.sinceYear")}</p>
              </div>
            </figure>
          </Tilt>
        </Reveal>

        <Reveal direction="left" delay={0.1}>
          <span className="badge bg-accent-100 text-accent-700">
            <BookOpen size={14} /> {t("story.eyebrow")}
          </span>
          <SplitText
            as="h2"
            text={story.title || t("story.eyebrow")}
            delay={0.1}
            className="mt-4 block font-display text-3xl font-extrabold tracking-tight text-ink sm:text-4xl"
          />
          <DrawLine className="mt-5 block h-1 w-16 rounded-full bg-accent-400" origin="left" delay={0.2} />
          {lead && <p className="mt-6 text-lg font-medium leading-relaxed text-ink sm:text-xl">{lead}</p>}
          {rest && <p className="mt-4 whitespace-pre-line leading-relaxed text-ink-soft">{rest}</p>}

          <dl className="mt-8 grid max-w-md grid-cols-2 gap-4 border-t border-brand-100 pt-6">
            <div>
              <dt className="sr-only">{t("story.yearsLabel")}</dt>
              <dd className="font-display text-3xl font-extrabold tabular-nums text-brand-700"><Counter value={t("story.yearsValue")} /></dd>
              <dd className="mt-1 text-xs font-medium text-ink-soft">{t("story.yearsLabel")}</dd>
            </div>
            <div>
              <dt className="sr-only">{t("story.rangesLabel")}</dt>
              <dd className="font-display text-3xl font-extrabold tabular-nums text-brand-700"><Counter value={t("story.rangesValue")} duration={0.9} /></dd>
              <dd className="mt-1 text-xs font-medium text-ink-soft">
                {t("story.rangesLabel")}
                <ul className="mt-0.5 space-y-0.5">
                  {t("story.rangesList").split("\n").map((range) => (
                    <li key={range}>{range}</li>
                  ))}
                </ul>
              </dd>
            </div>
          </dl>
        </Reveal>
      </div>
    </section>
  );
}
