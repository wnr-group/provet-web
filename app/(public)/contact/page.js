import { MapPin, Phone, Mail, Clock, Info } from "lucide-react";
import Reveal, { RevealGroup, RevealItem } from "@/components/motion/Reveal";
import ContactForm from "@/components/contact/ContactForm";
import SocialLinks from "@/components/ui/SocialLinks";
import FeedbackForm from "@/components/feedback/FeedbackForm";
import LocationCards from "@/components/sections/LocationCards";
import PageBanner from "@/components/ui/PageBanner";
import { getActiveSocialLinks, getContentSections, getFeedbackForm, getAddedSections } from "@/lib/data";
import PageSections from "@/components/sections/PageSections";
import { withContactDefaults, parseDetailLines, addressLines } from "@/lib/contactContent";
import { getSiteText } from "@/lib/getSiteText";
import { StillMotion } from "@/components/motion/MotionProvider";

// Rendered per request, like the other content pages: everything here comes
// from Admin > Website Content > Contact Us, and nothing on the page (no
// searchParams/cookies) would otherwise make it dynamic - a build would
// prerender it once and admin edits would not show until the next deploy.
export const dynamic = "force-dynamic";

export async function generateMetadata() {
  const t = await getSiteText();
  return { title: t("seo.contactTitle"), description: t("seo.contactDescription") };
}

// The contact details are free-form "Heading: value" lines the admin writes,
// so the icon is picked from the heading's wording rather than its position.
function detailIcon(label) {
  const text = label.toLowerCase();
  if (/visit|address|office|location/.test(text)) return MapPin;
  if (/call|phone|tel|mobile/.test(text)) return Phone;
  if (/mail/.test(text)) return Mail;
  if (/hour|time|open/.test(text)) return Clock;
  return Info;
}

const isAddress = (label) => /visit|address|office|location/i.test(label);

// A value that is a phone number or an email address becomes a link. Phone
// values may hold several numbers ("+91 44 2244 2124 / +91 44 2244 2127"),
// so each is linked on its own.
function DetailValue({ label, value }) {
  if (/mail/i.test(label) && /^\S+@\S+\.\S+$/.test(value)) {
    return (
      <a href={`mailto:${value}`} className="hover:text-accent-600">
        {value}
      </a>
    );
  }
  if (/call|phone|tel|mobile/i.test(label)) {
    const parts = value.split(/\s*\/\s*/);
    return parts.map((part, i) => (
      <span key={part}>
        {i > 0 && " / "}
        <a href={`tel:${part.replace(/[^\d+]/g, "")}`} className="hover:text-accent-600">
          {part}
        </a>
      </span>
    ));
  }
  return value;
}

export default async function Contact({ searchParams }) {
  const t = await getSiteText();
  const params = await searchParams;
  const productName = params.product || "";
  // Social links: same admin config the footer reads - no separate Contact-page setting.
  const [socialLinks, feedback, content, added] = await Promise.all([
    getActiveSocialLinks(),
    getFeedbackForm(),
    getContentSections("contact"),
    getAddedSections("contact"),
  ]);

  // Admin > Website Content > Contact Us. Blocks never saved fall back to the
  // defaults in lib/contactContent.js; a block the admin hid is dropped.
  const blocks = Object.fromEntries(withContactDefaults(content).map((s) => [s.key, s]));
  const visible = (key) => (blocks[key]?.isVisible === false ? null : blocks[key]);
  const hero = visible("hero");
  const details = visible("details");
  const branches = visible("branches");
  const detailLines = parseDetailLines(details?.body);

  return (
    <StillMotion>
    <div className="bg-white">
      <PageBanner
        variant="immersive"
        eyebrow={t("contact.eyebrow")}
        title={hero?.title || t("nav.contactUs")}
        description={hero?.body}
        image={t("images.contactBanner")}
        imageAlt="Customer support team wearing headsets at their desks"
        chip={
          branches?.config.items?.length
            ? { value: branches.config.items.length, label: t("contact.branchesChip") }
            : undefined
        }
      />

      <div className="bg-white">
      <div className="container-page grid gap-8 py-12 sm:py-16 lg:grid-cols-[1fr_1.3fr]">
        <RevealGroup mode="mount" className="space-y-4">
          {detailLines.map(({ label, value }) => {
            const Icon = detailIcon(label);
            return (
              <RevealItem key={`${label}-${value}`} direction="right" className="card flex items-start gap-4 p-5">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-accent-100 text-accent-700">
                  <Icon size={20} />
                </span>
                <div className="min-w-0">
                  {label && <p className="text-sm font-semibold text-ink">{label}</p>}
                  {isAddress(label) ? (
                    <address className="text-sm not-italic leading-relaxed text-ink-soft">
                      {addressLines(value).map((line) => (
                        <span key={line} className="block">
                          {line}
                        </span>
                      ))}
                    </address>
                  ) : (
                    <p className="break-words text-sm text-ink-soft">
                      <DetailValue label={label} value={value} />
                    </p>
                  )}
                </div>
              </RevealItem>
            );
          })}

          {socialLinks.length > 0 && (
            <RevealItem direction="right" className="card p-5">
              <p className="text-sm font-semibold text-ink">{t("contact.follow")}</p>
              <p className="mt-1 text-sm text-ink-soft">{t("contact.followText")}</p>
              <SocialLinks links={socialLinks} variant="light" className="mt-4" iconSize={16} />
            </RevealItem>
          )}
        </RevealGroup>

        <Reveal direction="left" delay={0.1} mode="mount" className="card p-6 sm:p-8">
          <ContactForm productName={productName} />
        </Reveal>
      </div>
      </div>

      {branches?.config.items?.length > 0 && (
        <section className="border-t border-brand-100 bg-white">
          <div className="container-page py-12 sm:py-16">
            <Reveal className="mx-auto mb-8 max-w-2xl text-center">
              <span className="badge bg-accent-100 text-accent-700">{t("contact.acrossIndia")}</span>
              {branches.title && (
                <h2 className="mt-4 font-display text-2xl font-extrabold text-ink sm:text-3xl">{branches.title}</h2>
              )}
              {branches.body && <p className="mx-auto mt-3 max-w-lg text-ink-soft">{branches.body}</p>}
            </Reveal>
            <LocationCards items={branches.config.items} columns={branches.config.columns} />
          </div>
        </section>
      )}

      {/* Separate from the enquiry form above on purpose: an enquiry expects a
          reply, feedback doesn't. Hidden entirely when the admin disables it. */}
      {feedback.config.isEnabled && feedback.fields.length > 0 && (
        <div className="border-t border-brand-100 bg-white">
          <div className="container-page py-12 sm:py-16">
            <Reveal className="mx-auto max-w-2xl">
              <div className="text-center">
                <span className="badge bg-accent-100 text-accent-700">{t("contact.feedback")}</span>
                <h2 className="mt-4 font-display text-2xl font-extrabold text-ink sm:text-3xl">
                  {feedback.config.title}
                </h2>
                {feedback.config.description && (
                  <p className="mx-auto mt-3 max-w-lg text-ink-soft">{feedback.config.description}</p>
                )}
              </div>
              <div className="card mt-8 p-6 sm:p-8">
                <FeedbackForm fields={feedback.fields} />
              </div>
            </Reveal>
          </div>
        </div>
      )}

      {/* Sections added in Admin > Website Content > Contact Us. */}
      <PageSections sections={added} />
    </div>
    </StillMotion>
  );
}
