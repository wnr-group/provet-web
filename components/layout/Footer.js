import Link from "next/link";
import Image from "next/image";
import { MapPin, Phone, Mail } from "lucide-react";
import SocialLinks from "@/components/ui/SocialLinks";
import { getActiveSocialLinks, getContentSections } from "@/lib/data";
import { contactInfo, telHref, addressLines } from "@/lib/contactContent";
import { FOOTER_NAV } from "@/lib/navigation";
import { RevealGroup, RevealItem } from "@/components/motion/Reveal";
import { navLabel } from "@/lib/siteText";
import { getSiteText } from "@/lib/getSiteText";

export default async function Footer() {
  const t = await getSiteText();
  // Contact facts and the tagline come from Admin > Website Content >
  // Contact Us (the same blocks the contact page shows), so the footer can't
  // drift out of step with it.
  const [socialLinks, contactSections] = await Promise.all([
    getActiveSocialLinks(),
    getContentSections("contact"),
  ]);
  const info = contactInfo(contactSections);
  // The short line bottom-right: the tagline up to its first dash or full stop.
  const motto = info.tagline.split(/\s+[—-]\s+|\.\s/)[0].replace(/\.$/, "");

  return (
    <footer className="relative bg-brand-900 text-brand-100">
      <div
        aria-hidden="true"
        className="absolute inset-x-0 top-0 h-1 bg-accent-500"
      />
      {/* Footer motion is deliberately the quietest on the site: the four
          columns drift up a few pixels in sequence, and everything else is
          hover feedback. A footer that performs on arrival reads as a demo.

          Per device: phones put the two link columns side by side under the
          brand, with the contact details full width below; tablets give the
          brand its own row (tagline left, social links right) over three
          columns; desktops lay out all four in one row. */}
      <RevealGroup
        className="container-page grid grid-cols-2 gap-x-6 gap-y-10 py-14 md:grid-cols-3 lg:grid-cols-[1.4fr_1fr_1fr_1.2fr]"
        stagger={0.07}
      >
        <RevealItem
          distance={12}
          duration={0.45}
          className="col-span-2 md:col-span-3 md:flex md:items-end md:justify-between md:gap-8 lg:col-span-1 lg:block"
        >
          <div>
            <Link href="/" aria-label="Provet - home" className="inline-block rounded-xl bg-white px-3 py-2">
              <Image src={t("images.logo")} alt={t("header.logoAlt")} width={894} height={331} className="h-14 w-auto" />
            </Link>
            {info.tagline && (
              <p className="mt-4 max-w-xs text-sm leading-relaxed text-brand-200 md:max-w-md lg:max-w-xs">{info.tagline}</p>
            )}
          </div>
          <SocialLinks links={socialLinks} variant="dark" className="mt-5 md:mt-0 md:shrink-0 lg:mt-5" />
        </RevealItem>

        {/* Both columns come from lib/navigation.js, the same tree the header
            reads, so the footer can't drift out of step with the menu. The
            previous "Categories" column listed four names by hand that all
            pointed at /products; real categories now come from the database. */}
        {FOOTER_NAV.map((group) => (
          <RevealItem key={group.title} distance={12} duration={0.45}>
            <h4 className="mb-4 text-sm font-semibold uppercase tracking-wide text-white">{t(group.title === "About Us" ? "footer.aboutTitle" : "footer.linksTitle")}</h4>
            <ul className="space-y-2.5 text-sm">
              {group.links.map((link) => (
                <li key={link.href}>
                  {/* Slides a few pixels toward its own arrow on hover: enough
                      feedback to feel alive, not enough to reflow the column. */}
                  <Link
                    href={link.href}
                    className="inline-block transition-transform duration-200 ease-out hover:translate-x-1 hover:text-accent-300"
                  >
                    {navLabel(t, link.label)}
                  </Link>
                </li>
              ))}
            </ul>
          </RevealItem>
        ))}

        <RevealItem distance={12} duration={0.45} className="col-span-2 md:col-span-1">
          <h4 className="mb-4 text-sm font-semibold uppercase tracking-wide text-white">{t("footer.contactTitle")}</h4>
          <ul className="space-y-3 text-sm">
            {info.address && (
              <li className="flex items-start gap-2.5">
                <MapPin size={16} className="mt-0.5 shrink-0 text-accent-300" />
                <address className="not-italic leading-relaxed">
                  {addressLines(info.address).map((line) => (
                    <span key={line} className="block">
                      {line}
                    </span>
                  ))}
                </address>
              </li>
            )}
            {info.phones.length > 0 && (
              <li className="flex items-start gap-2.5">
                <Phone size={16} className="mt-0.5 shrink-0 text-accent-300" />
                <span>
                  {info.phones.map((phone, i) => (
                    <span key={phone}>
                      {i > 0 && " / "}
                      <a href={telHref(phone)} className="transition-colors hover:text-accent-300">
                        {phone}
                      </a>
                    </span>
                  ))}
                </span>
              </li>
            )}
            {info.email && (
              <li className="flex items-center gap-2.5">
                <Mail size={16} className="shrink-0 text-accent-300" />
                <a href={`mailto:${info.email}`} className="break-all transition-colors hover:text-accent-300">
                  {info.email}
                </a>
              </li>
            )}
          </ul>
        </RevealItem>
      </RevealGroup>

      <div className="border-t border-white/10 py-5">
        <div className="container-page flex flex-col flex-wrap items-center justify-between gap-2 text-center text-xs text-brand-300 sm:flex-row">
          <p>
            &copy; {new Date().getFullYear()} {info.companyName || "Provet"}. {t("footer.rights")}
          </p>
          {motto && <p>{motto}.</p>}
          <p>
            Powered by{" "}
            <a
              href="https://www.wnradvisory.com/"
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-white transition-colors hover:text-accent-300"
            >
              WnR Groups
            </a>
          </p>
        </div>
      </div>
    </footer>
  );
}
