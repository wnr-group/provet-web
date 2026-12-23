// Where each piece of small wording (lib/siteText.js) is edited in Admin >
// Website Content: on a page, either inside one of its sections (`block`, the
// section's key) or under the page's "Page settings" row (`block` null).
const { SITE_TEXT_GROUPS } = require("./siteText");

// [key or key prefix, page, block]. The first match wins, so exact keys sit
// above the prefix that would otherwise take them.
const RULES = [
  // Header, menu, search and 404 are on every page; they are kept with the homepage.
  ["nav.contactUs", "contact", "footer"],
  ["footer.", "contact", "footer"],
  ["images.logo", "home", null],
  ["header.", "home", null],
  ["nav.", "home", null],
  ["search.", "home", null],
  ["notFound.", "home", null],
  ["video.", "home", null],
  ["seo.home", "home", null],

  ["hero.", "home", "hero-stats"],
  ["home.strengthsEyebrow", "home", "feature-strip"],
  ["home.featuredEyebrow", "home", "featured"],
  ["home.viewAll", "home", "featured"],
  ["home.brandsEyebrow", "home", "top-brands"],
  ["home.livestock", "home", "top-brands"],
  ["home.comingSoon", "home", "top-brands"],
  ["home.statsEyebrow", "home", "stats"],
  ["home.testimonials", "home", "testimonials"],
  ["home.", "home", "species"],
  ["cta.", "home", "cta"],

  ["about.eyebrow", "about", "banner"],
  ["about.chip", "about", "banner"],
  ["images.aboutBanner", "about", "banner"],
  ["images.story", "about", "story"],
  ["story.", "about", "story"],
  ["vision.mission", "about", "mission"],
  ["vision.", "about", "vision"],
  ["about.valuesHeading", "about", "quality"],
  ["images.aboutValues", "about", "quality"],
  ["images.whyUs", "about", "why-us"],
  ["whyUs.", "about", "why-us"],
  ["seo.about", "about", null],

  ["coreValues.", "about/core-values", null],
  ["pages.exploreRange", "about/who-we-are", null],
  ["pages.viewAllProducts", "about/who-we-are", null],
  ["pages.", "resources/technical-articles", null],

  ["products.", "products", null],
  ["images.allProducts", "products", null],
  ["images.productsBanner", "products", null],
  ["images.tile.", "products", null],
  ["images.banner.", "products", null],
  ["range.", "products", null],
  ["booklet.", "products", null],
  ["product.", "products", null],
  ["brochure.", "products", null],
  ["seo.products", "products", null],

  ["contact.eyebrow", "contact", "hero"],
  ["contact.branchesChip", "contact", "hero"],
  ["images.contactBanner", "contact", "hero"],
  ["contact.follow", "contact", "details"],
  ["contact.acrossIndia", "contact", "branches"],
  ["contact.", "contact", null],
  ["form.", "contact", null],
  ["feedback.", "contact", null],
  ["seo.contact", "contact", null],

  ["export.readStory", "export", "intro"],
  ["export.readMore", "export", "presence"],
  ["export.map", "export", "regions"],
  ["export.trust", "export", "regions"],
  ["export.presence", "export", "presence"],
  ["export.strengths", "export", "highlights"],
  ["export.segments", "export", "segments"],
  ["export.partners", "export", "partners"],
  ["export.connect", "export", "connect"],
  ["export.", "export", "hero"],
  ["seo.export", "export", null],

  ["news.", "media/news", null],
  ["events.", "media/events", null],
  ["booklets.", "resources/booklets", null],
  ["magazine.", "resources/magazine", null],
  ["careers.", "careers", null],
];

const matches = (key, rule) => (rule.endsWith(".") ? key.startsWith(rule) : key === rule || key.startsWith(rule));

function placeOf(key) {
  const rule = RULES.find(([prefix]) => matches(key, prefix));
  return rule ? { page: rule[1], block: rule[2] } : null;
}

// Groups kept out of the admin, at the client's request: the site shows their
// original wording.
const HIDDEN_GROUPS = new Set(["products"]);

// The fields edited at one spot, under their headings:
// [{ key, label, fields }], empty when there are none.
function fieldsAt(page, block = null) {
  return SITE_TEXT_GROUPS.filter((group) => !HIDDEN_GROUPS.has(group.key)).map((group) => ({
    ...group,
    fields: group.fields.filter(([key]) => {
      const place = placeOf(key);
      return place?.page === page && place.block === block;
    }),
  })).filter((group) => group.fields.length);
}

module.exports = { placeOf, fieldsAt };
