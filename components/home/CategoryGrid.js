import Link from "next/link";
import { ArrowRight } from "lucide-react";
import clsx from "clsx";
import Reveal, { RevealGroup, RevealItem } from "@/components/motion/Reveal";
import { categoryTheme } from "@/lib/categoryTheme";
import RangeLogo from "@/components/ui/RangeLogo";
import FallbackPic from "@/components/ui/FallbackPic";

const FALLBACK_IMG =
  "https://images.unsplash.com/photo-1589922583749-6b8473a85048?auto=format&fit=crop&w=1200&h=900&q=80";

// Each range's own stand-in, for when its uploaded photo is missing.
const RANGE_FALLBACKS = {
  blunova: "/content/ranges/blunova-shrimp.jpg",
  bovinova: "/content/ranges/bovinova-cattle.jpg",
};

// A six-sided window, point at the top.
const HEXAGON = "[clip-path:polygon(50%_0,100%_25%,100%_75%,50%_100%,0_75%,0_25%)]";

// The homepage's view of the portfolio: a honeycomb of top-level ranges
// (Avinova, Blunova, ...), each photograph in a hexagon with its wordmark and
// counts beneath. Each opens its range in the catalogue.
// Takes the tree from getCategoryTree, so the counts include every
// subcategory.
// `title` / `description` come from the "species" block in Admin > Website
// Content > Homepage (lib/homeContent.js).
export default function CategoryGrid({ categories, title = "Solutions by Species", description, config = {} }) {
  if (!categories?.length) return null;
  const eyebrow = config.eyebrow || "Our Portfolio";
  const buttonLabel = config.buttonLabel || "View Full Portfolio";
  const overrides = new Map((config.ranges || []).map((r) => [r.slug, r]));

  return (
    <section className="relative isolate overflow-hidden bg-gradient-to-br from-[#fdf0d8] via-[#f1effb] to-[#d9eefb] py-10 sm:py-12">
      {/* Soft glows in the ranges' colours under a faint honeycomb that fades
          out behind the photographs. */}
      <span aria-hidden="true" className="absolute -left-40 top-10 -z-10 h-[30rem] w-[30rem] rounded-full bg-[#ffcf7a]/45 blur-3xl" />
      <span aria-hidden="true" className="absolute -right-40 bottom-0 -z-10 h-[30rem] w-[30rem] rounded-full bg-[#7fd0f5]/45 blur-3xl" />
      <span aria-hidden="true" className="absolute left-1/2 top-1/2 -z-10 h-96 w-[40rem] -translate-x-1/2 -translate-y-1/2 rounded-full bg-white/80 blur-3xl" />
      <svg aria-hidden="true" className="absolute inset-0 -z-10 h-full w-full text-brand-600/[0.13] [mask-image:radial-gradient(ellipse_at_center,transparent_25%,black_80%)]">
        <defs>
          <pattern id="species-honeycomb" width="56" height="97" patternUnits="userSpaceOnUse">
            <path d="M28 0v16L0 32v33l28 16 28-16V32L28 16M28 81v16" fill="none" stroke="currentColor" strokeWidth="1.5" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#species-honeycomb)" />
      </svg>
      <Reveal className="container-page text-center">
        <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-accent-600">{eyebrow}</p>
        <h2 className="mt-2 font-display text-2xl font-extrabold tracking-tight text-brand-800 sm:text-3xl">{title}</h2>
        {description && <p className="mx-auto mt-2 max-w-xl text-sm leading-relaxed text-ink-soft">{description}</p>}
      </Reveal>

      <RevealGroup as="ul" className="mx-auto mt-8 flex max-w-[84rem] flex-wrap justify-center gap-x-6 gap-y-8 px-4 lg:gap-x-16" stagger={0.16}>
        {categories.map((category, i) => (
          <RevealItem key={category.id} as="li" distance={34} duration={0.7} className={clsx("w-full max-w-[19rem] sm:w-72 lg:w-[calc((100%-8rem)/3)] lg:max-w-[22rem]", i % 2 === 1 && "lg:mt-10")}>
            <RangeCell category={category} override={overrides.get(category.slug)} />
          </RevealItem>
        ))}
      </RevealGroup>

      <div className="mt-6 text-center">
        <Link href="/products" className="btn-accent">
          {buttonLabel} <ArrowRight size={16} />
        </Link>
      </div>
    </section>
  );
}

function RangeCell({ category, override = {} }) {
  const theme = categoryTheme(category);
  // Set in Admin > Website Content > Homepage > Solutions by Species; empty
  // keeps the range's own name, photo, label and wordmark.
  const name = override.name || category.name;
  const label = override.label || theme.label;
  const logo = override.logo ? { src: override.logo } : theme.logo;

  return (
    <Link href={`/products?category=${category.slug}`} className="group block text-center focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent-500">
      {/* The hexagon behind, in the range's colour, shows as its border. */}
      <span className={clsx("relative block aspect-[0.9] w-full transition-transform duration-500 group-hover:-translate-y-2", HEXAGON)} style={{ backgroundColor: theme.bannerAccent }}>
        <span className={clsx("absolute inset-1 overflow-hidden bg-white", HEXAGON)}>
          <FallbackPic
            src={override.image || category.image}
            fallback={RANGE_FALLBACKS[category.slug] || FALLBACK_IMG}
            alt=""
            sizes="(min-width: 1024px) 360px, 300px"
            className="h-full w-full object-cover object-[center_25%] transition-transform duration-1000 ease-out group-hover:scale-110"
          />
        </span>
      </span>
      <span className="mt-4 block">
        {label && <span className="block text-[11px] font-bold uppercase tracking-[0.18em] text-ink-soft">{label}</span>}
        <h3 className="mt-2 flex justify-center font-display text-xl font-bold text-brand-800">
          {logo ? <RangeLogo logo={logo} alt={name} sizes="180px" className="h-8" /> : name}
        </h3>
        <span className="mt-2 inline-flex items-center gap-1.5 text-sm text-ink-soft transition-colors group-hover:text-accent-600">
          {category.productCount > 0
            ? `${category.productCount} products · ${category.children.length} product groups`
            : "Explore the range"}
          <ArrowRight size={15} aria-hidden="true" className="transition-transform group-hover:translate-x-1.5" />
        </span>
      </span>
    </Link>
  );
}
