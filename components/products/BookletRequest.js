import Link from "next/link";
import { ArrowRight, BookOpen } from "lucide-react";

const STEPS = [
  ["Open the booklets page", "See the technical booklets available."],
  ["Choose your booklet", "Select “Request this booklet” on the one you need."],
  ["Send your request", "Share your details so our team can send it to you."],
];

// Shown instead of a product list for a product group that is available
// through booklets only. Takes the range's colours from the page's theme.
export default function BookletRequest({ group }) {
  return (
    <section className="overflow-hidden rounded-3xl border border-brand-100 bg-white shadow-soft">
      <div className="grid items-center gap-8 bg-(--range-soft) px-6 py-10 sm:px-10 md:grid-cols-[minmax(0,1fr)_auto]">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-(--range-text)">Technical booklets</p>
          <h2 className="mt-2 text-balance font-display text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">
            Request a booklet on our {group.toLowerCase()}
          </h2>
          <p className="mt-3 max-w-lg text-sm leading-relaxed text-ink-soft sm:text-[15px]">
            Our {group.toLowerCase()} are not listed online. Request a booklet to get the product details you need.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href="/resources/booklets" className="btn-accent">
              Request for booklet <ArrowRight size={16} aria-hidden="true" />
            </Link>
            <Link href="/contact" className="btn-outline bg-white">
              Talk to our team
            </Link>
          </div>
        </div>

        {/* A booklet cover, drawn rather than photographed. */}
        <div aria-hidden="true" className="relative mx-auto hidden h-52 w-40 md:block">
          <span className="absolute inset-0 rotate-6 rounded-r-xl rounded-l-sm bg-white shadow-soft" />
          <span className="absolute inset-0 flex -rotate-3 flex-col justify-between rounded-r-xl rounded-l-sm bg-(--range-accent) p-4 text-white shadow-[0_24px_40px_-20px_rgba(32,27,75,0.55)]">
            <BookOpen size={28} />
            <span>
              <span className="block font-display text-lg font-extrabold leading-tight">{group}</span>
              <span className="mt-1 block text-[10px] font-semibold uppercase tracking-[0.18em] opacity-80">Booklet</span>
            </span>
          </span>
        </div>
      </div>

      <ol className="grid gap-6 px-6 py-7 sm:grid-cols-3 sm:px-10">
        {STEPS.map(([title, text], i) => (
          <li key={title}>
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-(--range-soft) text-sm font-bold text-(--range-text)">
              {i + 1}
            </span>
            <p className="mt-3 text-sm font-semibold text-ink">{title}</p>
            <p className="mt-1 text-sm leading-relaxed text-ink-soft">{text}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}
