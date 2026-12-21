"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import clsx from "clsx";
import { ArrowRight } from "lucide-react";
import SiteImage from "@/components/ui/SiteImage";
import Reveal, { RevealGroup, RevealItem } from "@/components/motion/Reveal";
import { useSiteText } from "@/components/SiteTextProvider";

// The homepage's Knowledge Centre: the resources side by side inside one thin
// border, ruled off from each other, each photograph above its name and text.
// `section` is the admin's: { title, body, config: { items: [{ image, title, text, href }] } }.
export default function KnowledgeCentre({ section }) {
  const t = useSiteText();
  const still = useReducedMotion();
  const items = (section.config?.items || []).filter((i) => i && (i.title || i.image));
  if (!items.length) return null;

  return (
    <section className="overflow-hidden bg-white py-12 sm:py-14">
      <Reveal className="container-page text-center">
        <h2 className="font-display text-2xl font-extrabold tracking-tight text-brand-800 sm:text-3xl">{section.title}</h2>
        {section.body && <p className="mt-3 text-sm leading-relaxed text-ink-soft sm:text-base">{section.body}</p>}
      </Reveal>

      <RevealGroup as="ul" className={clsx("container-page mt-8 grid gap-5", items.length > 1 && "sm:grid-flow-col sm:auto-cols-fr")} stagger={0.12}>
        {items.map((item, i) => (
          <RevealItem key={i} as="li" distance={20} duration={0.6}>
            <Link href={item.href || "#"} className="group block h-full rounded-2xl border-2 border-brand-100 p-3 pb-5 text-center transition duration-300 hover:-translate-y-2 hover:border-accent-500 hover:shadow-card motion-reduce:hover:translate-y-0 focus-visible:outline-2 focus-visible:outline-accent-500">
              {item.image && (
                // The unclipped wrapper watches for the scroll: a fully clipped
                // element never counts as in view, so it could not reveal itself.
                <motion.span
                  className="mb-4 block"
                  initial={still ? false : "hidden"}
                  whileInView="shown"
                  viewport={{ once: false, amount: 0.4 }}
                >
                  <motion.span
                    className="relative block h-52 overflow-hidden rounded-xl sm:h-60"
                    variants={{ hidden: { clipPath: "inset(0 0 100% 0)" }, shown: { clipPath: "inset(0 0 0% 0)" } }}
                    transition={{ duration: 0.9, delay: 0.2 + i * 0.18, ease: [0.22, 1, 0.36, 1] }}
                  >
                    <SiteImage src={item.image} alt="" sizes="(min-width: 640px) 36vw, 100vw" className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-110" />
                    <span aria-hidden="true" className="absolute inset-y-0 -left-1/2 w-1/3 -skew-x-12 bg-gradient-to-r from-transparent via-white/50 to-transparent transition-transform duration-1000 group-hover:translate-x-[500%] motion-reduce:hidden" />
                  </motion.span>
                </motion.span>
              )}
              <span className="mx-auto block max-w-sm px-3">
                <span className="block font-display text-xl font-bold text-brand-800 transition-colors group-hover:text-accent-600">{item.title}</span>
                <span aria-hidden="true" className="mx-auto mt-2 block h-0.5 w-8 rounded-full bg-accent-500 transition-all duration-500 group-hover:w-20" />
                {item.text && <span className="mt-2 line-clamp-2 text-sm leading-relaxed text-ink-soft">{item.text}</span>}
                <span className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-accent-600">
                  {t("home.explore")} <ArrowRight size={15} className="transition-transform group-hover:translate-x-1.5" />
                </span>
              </span>
            </Link>
          </RevealItem>
        ))}
      </RevealGroup>
    </section>
  );
}
