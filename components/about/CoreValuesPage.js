import { notFound } from "next/navigation";
import clsx from "clsx";
import {
  Compass,
  Handshake,
  Heart,
  Leaf,
  Lightbulb,
  Link2,
  Scale,
  ShieldCheck,
  Sparkles,
  Target,
  TrendingUp,
  Users,
} from "lucide-react";
import { getManagedPage } from "@/lib/data";
import { parseHeadedItems } from "@/lib/contentFormat";
import PageBanner from "@/components/ui/PageBanner";
import PageSections from "@/components/sections/PageSections";
import LineMark from "@/components/ui/LineMark";
import Reveal from "@/components/motion/Reveal";
import { DrawLine } from "@/components/motion/effects";
import { Enter, EnterGroup, EnterItem } from "@/components/sections/entrances";
import { DEFAULT_HERO, bannerFor, pageCrumbs } from "@/components/sections/ContentPage";
import { getSiteText } from "@/lib/getSiteText";

const PAGE_KEY = "about/core-values";

// The banner photo since replaced by a file in the site, keyed by the address
// the admin saved. Any other photo is shown as it is.
const REPLACED_HEROES = {
  "https://idunefhzkgfcpwqwefbr.supabase.co/storage/v1/object/public/uploads/site/hero-photo-1454179083322-198bb4daae41.jpg": "/content/about/core-values-board.jpg",
};

// Each value's mark (components/ui/LineMark.js), matched on a word in its
// name so it follows the admin's copy; a value that matches nothing gets
// the default pair.
const MARKS = [
  { match: /customer|client/i, icon: Handshake, companion: Heart },
  { match: /performance|result|excellence/i, icon: TrendingUp, companion: Target },
  { match: /entrepreneur|innovat|ownership/i, icon: Lightbulb, companion: Compass },
  { match: /team|together|collaborat/i, icon: Users, companion: Link2 },
  { match: /trust|integrity|honest|respect/i, icon: ShieldCheck, companion: Scale },
];
const DEFAULT_MARK = { icon: Sparkles, companion: Leaf };
const markFor = (name) => MARKS.find((m) => m.match.test(name)) || DEFAULT_MARK;

// The Core Values page (About Us > Core Values). Its content is the admin's
// (Admin > Website Content > Core Values): the banner from the page settings,
// then its blocks -
//
//   intro   the block's title and text, centred on a soft ground.
//   values  one "Name: tagline" per line, in a single stepped row over a
//           curved warm band - each an illustrated mark in a disc, the name,
//           a magenta rule and the tagline.
//   cta     last, as on every menu page.
//
// Any other block an admin adds renders between the values and the CTA,
// through PageSections, so nothing added in the admin is dropped.
export default async function CoreValuesPage() {
  const t = await getSiteText();
  const data = await getManagedPage(PAGE_KEY);
  if (!data) notFound();
  const { page, sections } = data;

  const intro = sections.find((s) => s.key === "intro");
  const valuesBlock = sections.find((s) => s.key === "values");
  const cta = sections.find((s) => s.key === "cta");
  const rest = sections.filter((s) => !["intro", "values", "cta"].includes(s.key));
  const values = parseHeadedItems(valuesBlock?.body);

  return (
    <div className="bg-white">
      <PageBanner
        {...bannerFor(PAGE_KEY)}
        crumbs={pageCrumbs(PAGE_KEY, page.title, t)}
        title={page.title}
        description={page.description}
        image={REPLACED_HEROES[page.heroImage] || page.heroImage || DEFAULT_HERO}
      />

      {intro?.body && (
        <section className="relative overflow-hidden bg-gradient-to-br from-[#e2f0fc] via-white to-[#fdeef5] py-12 sm:py-14">
          {/* Motion: the label's rule draws in, then the statement comes into
              focus in place - a quiet read, not a slide. */}
          <div className="container-page max-w-4xl text-center">
            <Reveal distance={8}>
              <h2 className="text-balance font-display text-2xl font-extrabold leading-tight tracking-tight text-brand-800 sm:text-3xl">
                {intro.title || t("coreValues.heading")}
              </h2>
              <DrawLine className="mx-auto mt-3 block h-1 w-16 rounded-full bg-accent-500" />
            </Reveal>
            <Enter preset="blur" delay={0.15}>
              <p className="mt-5 whitespace-pre-line text-pretty text-base leading-relaxed text-ink-soft sm:text-lg">{intro.body}</p>
            </Enter>
          </div>
        </section>
      )}

      {values.length > 0 && (
        <section className="relative isolate overflow-hidden bg-white pb-16 pt-10 sm:pb-20 sm:pt-12">
          {/* A warm band that curves under the values. */}
          <span aria-hidden="true" className="absolute inset-x-0 top-0 -z-10 h-[95%] rounded-b-[50%_6rem] bg-gradient-to-b from-[#fbf1df] to-[#f1dfbd]" />
          <div className="mx-auto w-full max-w-[90rem] px-4 sm:px-6 lg:px-8">
            {valuesBlock.title && (
              <Reveal distance={12} className="text-center">
                <h2 className="font-display text-2xl font-extrabold tracking-tight text-brand-800 sm:text-3xl">{valuesBlock.title}</h2>
                <span aria-hidden="true" className="mx-auto mt-3 block h-1 w-14 rounded-full bg-accent-500" />
              </Reveal>
            )}

            {/* One row on large screens, every other value set lower; no
                boxes - each is its mark in a white disc over its words.
                Motion: they tip upright one after another. */}
            <EnterGroup className="mt-10 flex flex-wrap justify-center gap-x-8 gap-y-10 lg:flex-nowrap" stagger={0.1}>
              {values.map((value, i) => {
                const mark = markFor(value.heading);
                return (
                  <EnterItem
                    key={value.heading}
                    preset="flip"
                    className={clsx("w-full max-w-[16rem] sm:w-56 lg:w-auto lg:flex-1", i % 2 === 1 && "lg:mt-10")}
                  >
                    <article className="group flex flex-col items-center text-center">
                      <span className="relative flex h-36 w-36 items-center justify-center rounded-full bg-white shadow-card transition duration-500 group-hover:-translate-y-2 group-hover:shadow-lift">
                        <span aria-hidden="true" className="absolute -inset-2.5 rounded-full border-[3px] border-dashed border-accent-500 transition-transform duration-[1400ms] group-hover:rotate-90" />
                        <LineMark icon={mark.icon} companion={mark.companion} backdrop="#fff" />
                      </span>
                      <h3 className="mt-6 font-display text-lg font-bold tracking-tight text-brand-800 transition-colors group-hover:text-accent-600">
                        {value.heading}
                      </h3>
                      <span aria-hidden="true" className="mt-2 block h-0.5 w-8 rounded-full bg-accent-500 transition-all duration-500 group-hover:w-16" />
                      {value.text && <p className="mt-3 text-sm leading-relaxed text-ink-soft">{value.text}</p>}
                    </article>
                  </EnterItem>
                );
              })}
            </EnterGroup>
          </div>
        </section>
      )}

      <PageSections navy offset={3} sections={[...rest, ...(cta ? [cta] : [])]} />
    </div>
  );
}
