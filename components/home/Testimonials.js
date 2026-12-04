import Carousel from "@/components/sections/Carousel";
import { parseSectionConfig } from "@/lib/sectionTypes";
import Reveal from "@/components/motion/Reveal";

// The homepage testimonials rail.
//
// The homepage is a bespoke layout rather than a stack of admin-built
// sections, so this reads its own ContentBlock ("home" / "testimonials") and
// renders the carousel from it. That keeps the slides editable in
// Admin > Website Content > Homepage alongside every other homepage block,
// using the same config shape as the carousel section type.
//
// Returns null when the admin clears it, so an emptied block leaves no
// hollow band behind.
export default function Testimonials({ section }) {
  // `isVisible === false` means the admin hid the block; the bespoke homepage
  // has to check that itself, where a managed page's renderer filters hidden
  // sections out before they ever reach it.
  if (!section || section.isVisible === false) return null;

  const config = parseSectionConfig("carousel", section.config);
  if (!config.items?.length) return null;

  return (
    <section className="relative isolate overflow-hidden bg-gradient-to-br from-[#dceefb] via-[#f4f9fe] to-[#fbe6f1] pb-16 pt-10 sm:pb-20 sm:pt-12">
      {/* Large quotation marks, a dotted texture in two corners and a wave
          along the foot. All decoration. */}
      <span aria-hidden="true" className="pointer-events-none absolute left-[4%] top-0 -z-10 select-none font-serif text-[16rem] leading-none text-brand-600/10">&ldquo;</span>
      <span aria-hidden="true" className="pointer-events-none absolute bottom-0 right-[4%] -z-10 select-none font-serif text-[16rem] leading-none text-accent-500/10">&rdquo;</span>
      <span aria-hidden="true" className="absolute right-0 top-0 -z-10 h-56 w-80 bg-[radial-gradient(rgba(57,49,133,0.22)_1.5px,transparent_1.5px)] [background-size:18px_18px] [mask-image:radial-gradient(ellipse_at_top_right,black,transparent_70%)]" />
      <span aria-hidden="true" className="absolute bottom-0 left-0 -z-10 h-56 w-80 bg-[radial-gradient(rgba(229,9,127,0.22)_1.5px,transparent_1.5px)] [background-size:18px_18px] [mask-image:radial-gradient(ellipse_at_bottom_left,black,transparent_70%)]" />
      <svg aria-hidden="true" viewBox="0 0 1440 120" preserveAspectRatio="none" className="absolute inset-x-0 bottom-0 -z-10 h-24 w-full">
        <path d="M0 64C240 120 480 8 720 40s480 90 720 16v64H0z" fill="#ffffff" fillOpacity="0.7" />
        <path d="M0 92C260 40 520 128 780 88s440-48 660-4v36H0z" fill="#ffffff" />
      </svg>
      <Reveal className="relative">
        <div className="mx-auto mb-10 max-w-2xl px-4 text-center">
          <span className="badge bg-accent-100 text-accent-700">In their words</span>
          <h2 className="mt-4 font-display text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">
            {section.title || "What Our Customers Say"}
          </h2>
          <span aria-hidden="true" className="mx-auto mt-4 block h-1 w-14 rounded-full bg-accent-400" />
          {section.body && <p className="mt-5 leading-relaxed text-ink-soft">{section.body}</p>}
        </div>

        {/* The rail runs wider than the page column so wide screens use the
            side space for a fourth slide, rather than squeezing three
            text-heavy graphics together. */}
        <div className="mx-auto w-full max-w-[100rem] px-4 sm:px-6 lg:px-8">
          <Carousel
            items={config.items}
            aspect={config.aspect}
            autoplay={config.autoplay}
            interval={config.interval}
            perView={4}
          />
        </div>
      </Reveal>
    </section>
  );
}
