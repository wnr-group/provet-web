import Link from "next/link";
import { ArrowRight, Mail, PhoneCall } from "lucide-react";
import { RevealGroup, RevealItem } from "@/components/motion/Reveal";
import { CenterReveal, Parallax } from "@/components/motion/effects";
import { getContentSections } from "@/lib/data";
import { contactInfo, telHref } from "@/lib/contactContent";
import { getSiteText } from "@/lib/getSiteText";

// `title` / `body` come from the homepage's "cta" block in Admin > Website
// Content > Homepage (lib/homeContent.js); other pages use these defaults.
// With `email`, the panel is a mail-only one: the button writes to that address
// (shown beside it) instead of opening the Contact page, and no number shows.
export default async function CtaBanner({ title: ownTitle, body: ownBody, eyebrow, buttonLabel, email } = {}) {
  const t = await getSiteText();
  // The call button uses the first number in Admin > Website Content >
  // Contact Us > Contact details, so it always matches the contact page.
  const { phones } = contactInfo(await getContentSections("contact"));
  const phone = email ? null : phones[0];
  const Action = email ? "a" : Link;
  const title = ownTitle || t("cta.title");
  const body = ownBody === undefined ? t("cta.body") : ownBody;
  return (
    <section className="bg-white py-10 sm:py-12">
      <div className="container-page">
        {/* CTA identity: the panel expands out of its own centre, then the
            headline, copy and buttons rise inside it. Nothing slides in from
            an edge - this is the one band on the page that should feel like it
            opened rather than arrived, which is what separates it from the
            content sections either side. */}
        {/* The brand gradient pans very slowly behind the copy - the one
            ambient loop on the page, and it only moves colour, never content. */}
        <CenterReveal className="bg-brand-gradient relative isolate animate-gradient-pan overflow-hidden rounded-3xl px-6 py-12 text-center shadow-[0_30px_60px_-24px_rgba(57,49,133,0.55)] sm:px-12 sm:py-16">
          <div
            aria-hidden="true"
            className="bg-dots pointer-events-none absolute inset-0 -z-10 text-white/10 [mask-image:radial-gradient(ellipse_at_center,black,transparent_75%)]"
          />
          {/* The two orbs drift against the scroll, giving the panel depth
              without anything looping forever in the corner of the eye. */}
          <Parallax
            distance={26}
            className="pointer-events-none absolute -right-16 -top-16 h-56 w-56"
            aria-hidden="true"
          >
            <span className="block h-full w-full rounded-full bg-white/10 blur-sm" />
          </Parallax>
          <Parallax
            distance={-18}
            className="pointer-events-none absolute -bottom-20 -left-10 h-56 w-56"
            aria-hidden="true"
          >
            <span className="block h-full w-full rounded-full bg-accent-400/25 blur-sm" />
          </Parallax>

          <RevealGroup className="relative mx-auto max-w-xl" stagger={0.1} delay={0.15}>
            {eyebrow && (
              <RevealItem distance={12}>
                <p className="mb-3 text-xs font-bold uppercase tracking-[0.2em] text-brand-100">{eyebrow}</p>
              </RevealItem>
            )}
            <RevealItem distance={16}>
              <h2 className="font-display text-2xl font-extrabold tracking-tight text-white sm:text-3xl lg:text-4xl">
                {title}
              </h2>
            </RevealItem>
            {body && (
              <RevealItem distance={14}>
                <p className="mt-4 whitespace-pre-line text-brand-100">{body}</p>
              </RevealItem>
            )}
            <RevealItem distance={12}>
              <div className="mt-7 flex flex-wrap justify-center gap-3">
                <Action
                  href={email ? `mailto:${email}` : "/contact"}
                  className="btn group bg-white text-brand-800 shadow-lift transition-transform duration-200 hover:-translate-y-0.5 hover:bg-mist-50"
                >
                  {buttonLabel || t("cta.button")}
                  <ArrowRight size={16} className="transition-transform duration-200 group-hover:translate-x-1" />
                </Action>
                {email && (
                  <a
                    href={`mailto:${email}`}
                    className="btn group bg-white/10 text-white ring-1 ring-white/30 backdrop-blur-sm transition-transform duration-200 hover:-translate-y-0.5 hover:bg-white/20"
                  >
                    <Mail size={16} />
                    {email}
                  </a>
                )}
                {phone && (
                <a
                  href={telHref(phone)}
                  className="btn group bg-white/10 text-white ring-1 ring-white/30 backdrop-blur-sm transition-transform duration-200 hover:-translate-y-0.5 hover:bg-white/20"
                >
                  <PhoneCall size={16} className="transition-transform duration-200 group-hover:-rotate-12" />
                  {phone}
                </a>
                )}
              </div>
            </RevealItem>
          </RevealGroup>
        </CenterReveal>
      </div>
    </section>
  );
}
