import { notFound } from "next/navigation";
import { eventPhotos } from "@/lib/newsPhotos";
import { getManagedPage } from "@/lib/data";
import { MANAGED_PAGES } from "@/lib/navigation";
import PageSections from "@/components/sections/PageSections";
import PageBanner from "@/components/ui/PageBanner";
import { navLabel } from "@/lib/siteText";
import { getSiteText } from "@/lib/getSiteText";

export const DEFAULT_HERO =
  "https://images.unsplash.com/photo-1594987057733-1fb3fe5707c9?auto=format&fit=crop&w=900&h=700&q=80";

const unsplash = (id, w = 1200, h = 900) =>
  `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${w}&h=${h}&q=80`;

// Each menu page's banner composition (components/ui/PageBanner.js), by page
// key or by section; anything unlisted gets the asymmetric composition. The
// banner's title, intro and main photo stay the admin's (page settings); a
// composition that pairs two photos takes its second from here.
const BANNERS = {
  "about/who-we-are": { variant: "split", solid: true },
  "about/core-values": { variant: "layered", solid: true },
  "about/why-provet": { variant: "layered", solid: true },
  careers: { variant: "immersive" },
};
const BANNERS_BY_SECTION = {
  resources: { variant: "split" },
  media: { variant: "split" },
};
// Banner photos are stored wide (1920x600) for the wide compositions. The
// asymmetric one shows its photo in a tall frame, where a wide strip was
// zoomed and cropped into a blurry slice - so for it, ask Unsplash for a shape
// that fits the frame. Other URLs (uploads) are left as they are.
function framedImage(url, variant) {
  if (variant !== "asymmetric" || !/^https:\/\/images\.unsplash\.com\//.test(url || "")) return url;
  return url.replace(/([?&])w=\d+/, "$1w=1200").replace(/([?&])h=\d+/, "$1h=1000");
}

// Banner photos since replaced by a file in the site, keyed by the address the
// admin saved. Any other photo is shown as it is.
const REPLACED_HEROES = {
  "https://idunefhzkgfcpwqwefbr.supabase.co/storage/v1/object/public/uploads/site/hero-photo-1764857078450-5c2763876309.jpg": "/content/about/who-we-are-modern-lab.jpg",
  "/content/resources/why-provet-banner.jpg": "/content/about/why-provet-lab.jpg",
};

// Per-page layout choices for sections that are drawn in an open, editorial way
// instead of the default boxes (components/sections/PageSections): page key ->
// section key -> config to merge in. Only how a section is laid out is chosen
// here; its title, copy and links stay the admin's.
//   layout "editorial": a page's opening note (EditorialIntro; `photos` is the
//     round pictures above it - a list of site image paths, or false for none)
//   layout "list":      a titled list of reports as open rows (ReportList;
//     `listImage` is the picture under its title)
//   layout "band":      a closing call to action as a full-width band
// The Who We Are page gives each section its own open layout: "statement" (an
// opening statement), "journey" (cards as steps along a dashed line), "strip"
// (a list as one row of ticked phrases), "people" (avatar cards as open
// profiles) and "bar" (a call to action as one row, text left, button right).
// The Events page shows its events as a "zigzag": big photos alternating sides,
// the date and story opposite.
const PAGE_LAYOUTS = {
  "resources/magazine": { intro: { layout: "editorial" } },
  "about/who-we-are": {
    intro: { layout: "statement" },
    reach: { layout: "journey" },
    differentiators: { layout: "strip" },
    "management-team": { layout: "people" },
    cta: { layout: "bar" },
  },
  "about/why-provet": {
    "why-choose": { layout: "reasons" },
  },
  "media/news": {
    items: { layout: "newsroom" },
  },
  "media/events": {
    items: { layout: "zigzag" },
    cta: { layout: "bar" },
  },
  "resources/technical-articles": {
    streams: { layout: "streams" },
    "poultry-articles": { layout: "articles" },
    "aqua-articles": { layout: "articles" },
  },
  "resources/trial-reports": {
    intro: { layout: "editorial", photos: false },
    "poultry-reports": { layout: "list", listImage: "/content/hero/01-poultry-house.jpg" },
    "aqua-reports": { layout: "list", listImage: "/content/ranges/blunova-shrimp.jpg" },
    cta: { layout: "band" },
  },
};

// Layouts chosen by a section's type rather than its key: page key -> type ->
// layout. Why Provet shows its list as "pillars" and its ranges as "ranges".
const TYPE_LAYOUTS = {
  "about/why-provet": { list: "pillars", categoryGrid: "ranges", cards: "pillars" },
};

function withPageLayouts(pageKey, sections) {
  const byType = TYPE_LAYOUTS[pageKey];
  const patches = PAGE_LAYOUTS[pageKey];
  if (!byType && !patches) return sections;
  return sections.map((s) => {
    let layout = byType?.[s.type];
    const patch = patches?.[s.key];
    if (!layout && !patch) return s;
    return { ...s, config: { ...(s.config || {}), ...(layout ? { layout } : {}), ...(patch || {}) } };
  });
}

export function bannerFor(pageKey) {
  return BANNERS[pageKey] || BANNERS_BY_SECTION[pageKey.split("/")[0]] || { variant: "asymmetric" };
}

// Home / the menu the page hangs off / the page. Only About Us has a page of
// its own to link back to.
export function pageCrumbs(pageKey, title, t) {
  const group = MANAGED_PAGES.find((p) => p.key === pageKey)?.group;
  return [
    { label: t("nav.home"), href: "/" },
    ...(group && group !== title ? [{ label: navLabel(t, group), href: group === "About Us" ? "/about" : undefined }] : []),
    { label: title },
  ];
}

// Builds the <head> for a managed page. Exported so each route can hand it
// its own key - the fallbacks (SEO title -> page title) already live in the
// serializer, so this stays a lookup.
export async function buildPageMetadata(key) {
  const t = await getSiteText();
  const data = await getManagedPage(key);
  if (!data) return { title: t("notFound.title") };
  return {
    title: data.page.seoTitle,
    description: data.page.seoDescription || undefined,
  };
}

// Stories without photos of their own borrow the events' (lib/newsPhotos.js).
async function withNewsPhotos(sections) {
  const events = await getManagedPage("media/events");
  const photos = eventPhotos(events?.sections.flatMap((s) => s.config?.items || []));
  return sections.map((s) => (s.key === "items" ? { ...s, config: { ...(s.config || {}), photos } } : s));
}

// The one renderer behind every menu page. The route supplies the key; the
// hero, the copy and every section below it come from the database, so a new
// page needs a row rather than a component.
export default async function ContentPage({ pageKey }) {
  const t = await getSiteText();
  const data = await getManagedPage(pageKey);
  // No row yet means the admin hasn't set the page up - a 404 is honest,
  // where an empty shell would look like a broken page.
  if (!data) notFound();

  const { page, sections } = data;
  const content = pageKey === "media/news" ? await withNewsPhotos(sections) : sections;

  return (
    <div className="bg-white">
      {/* Everything in the banner is edited in Admin > Website Content > page
          settings (title, intro, hero image); the breadcrumb names the menu
          the page hangs off. */}
      <PageBanner
        {...bannerFor(pageKey)}
        crumbs={pageCrumbs(pageKey, page.title, t)}
        title={page.title}
        description={page.description}
        image={REPLACED_HEROES[page.heroImage] || framedImage(page.heroImage || DEFAULT_HERO, bannerFor(pageKey).variant)}
      />

      <PageSections sections={withPageLayouts(pageKey, content)} navy />
    </div>
  );
}
