const { z } = require("zod");
const { isYouTubeUrl } = require("./youtube");

// The catalogue of section types a managed page can be built from, and the
// validation for each one's extra settings.
//
// One registry drives three things - the type dropdown in the admin, which
// editor fields that type shows, and which renderer the public page picks -
// so a type can never exist in one place and not the others.
//
// `config` holds whatever a type needs beyond the shared title/body/image
// columns. It is stored JSON-encoded in ContentBlock.config, the same
// convention Product.specifications and Feedback.answers already use.

const buttonSchema = z.object({
  label: z.string().trim().min(1, "Button label is required"),
  href: z.string().trim().min(1, "Button link is required"),
  style: z.enum(["primary", "accent", "outline"]).optional(),
  newTab: z.boolean().optional(),
});

// Which of the shared columns each type actually uses. The admin editor
// renders exactly these, so a rich-text section never shows an unused image
// picker and a product grid never shows a body box it would ignore.
const SECTION_TYPES = {
  richText: {
    label: "Rich text",
    description: "A heading and body copy, shown in a card. Blank lines start a new paragraph.",
    fields: ["title", "body"],
    configSchema: z
      .object({
        // Only the homepage "Solutions by Species" block uses these: the small
        // tag and the button over the range cards, and per-range overrides
        // of each card (matched to a top-level category by slug).
        eyebrow: z.string().trim().max(60).optional().nullable(),
        buttonLabel: z.string().trim().max(40).optional().nullable(),
        ranges: z
          .array(
            z.object({
              slug: z.string().trim().min(1),
              name: z.string().trim().max(60).optional().nullable(),
              label: z.string().trim().max(40).optional().nullable(),
              logo: z.string().trim().optional().nullable(),
              image: z.string().trim().optional().nullable(),
            })
          )
          .max(12)
          .optional(),
      })
      .strict(),
    defaults: {},
  },
  imageText: {
    label: "Image + text",
    description: "Body copy beside an image.",
    fields: ["title", "body", "image"],
    configSchema: z
      .object({
        imagePosition: z.enum(["left", "right"]).optional(),
        // Extra photos a built-in block has a place for, by name (Export page).
        photos: z.record(z.string(), z.string().trim()).optional(),
      })
      .strict(),
    defaults: { imagePosition: "right" },
  },
  list: {
    label: "Bullet list",
    description: "One item per line, shown as checklist cards that tilt on hover.",
    fields: ["title", "body"],
    configSchema: z.object({}).strict(),
    defaults: {},
  },
  cards: {
    label: "Card grid",
    description: "One card per line, written as \"Heading: text\". Numbered 3D cards that tilt on hover.",
    fields: ["title", "body"],
    configSchema: z
      .object({
        columns: z.union([z.literal(2), z.literal(3), z.literal(4)]).optional(),
        photos: z.record(z.string(), z.string().trim()).optional(),
        // News and Export species: each card's photos, by its heading.
        gallery: z.record(z.string(), z.array(z.string().trim()).max(30)).optional(),
        // Only the homepage trust strip uses these: the text and links that
        // open under a point, matched to its row by heading
        // (lib/featureDetails.js). `links` is one "Label | address" per line.
        details: z
          .array(
            z.object({
              heading: z.string().trim().optional().nullable(),
              text: z.string().optional().nullable(),
              links: z.string().optional().nullable(),
            })
          )
          .max(8)
          .optional(),
      })
      .strict(),
    defaults: { columns: 3 },
  },
  // Full-width numbered rows instead of a grid of boxes: an oversized
  // numeral beside the text, hairline between each. Same "Heading: text" body
  // as `cards`, so content moves between the two without being retyped - it
  // is the presentation that differs, which is the point of having both.
  numberedRows: {
    label: "Numbered rows",
    description: "Large numbered rows, one per line. Suits values, principles or a process.",
    fields: ["title", "body"],
    configSchema: z.object({}).strict(),
    defaults: {},
  },
  // Cards that each carry their own picture. Separate from `cards` because
  // that type's body is one line of text per card with nowhere to hang an
  // image; team portraits, booklet covers and magazine issues all need one.
  imageCards: {
    label: "Image cards",
    description: "Pictures with a heading and text: covers on a 3D shelf that scrolls sideways, or portrait cards for people.",
    fields: ["title", "body"],
    configSchema: z
      .object({
        columns: z.union([z.literal(2), z.literal(3), z.literal(4)]).optional(),
        // "cover" fills the card's width - right for booklet and magazine
        // covers, which are artwork worth showing large. "avatar" is a small
        // circle above the text, which is what a 300px headshot needs: shown
        // full-width it is both overbearing and visibly upscaled. "magazine"
        // presents issues as printed magazines: the first featured as the
        // latest issue, the rest on a rack (components/sections/MagazineRack).
        // "poster" shows job posters whole, as uploaded, for the Careers page
        // (components/sections/JobPosters).
        // "booklet" presents technical booklets as stapled reference volumes
        // (components/sections/BookletShelf).
        // "accordion": tall photo panels that open out on hover
        // (components/sections/ImageAccordion).
        imageStyle: z.enum(["cover", "card", "avatar", "magazine", "booklet", "accordion", "poster"]).optional(),
        // Crop for "cover" only: covers are tall, photos are not.
        aspect: z.enum(["square", "portrait", "landscape"]).optional(),
        // Job posters only: the HR address that gets the "Apply now" form's
        // applications, besides info@provet.in. Blank falls back to HR_EMAIL
        // (lib/applicationRecipient.js). Read on the server only.
        applyEmail: z.union([z.string().trim().email("Enter a valid email address").max(160), z.literal("")]).optional().nullable(),
        items: z
          .array(
            z.object({
              image: z.string().trim().optional().nullable(),
              title: z.string().trim().optional().nullable(),
              text: z.string().trim().optional().nullable(),
              href: z.string().trim().optional().nullable(),
              // Events only: photos besides `image`, the cover.
              images: z.array(z.string().trim()).max(30).optional(),
            })
          )
          // Magazine archives run to dozens of issues; 12 was for shelves.
          .max(200)
          .optional(),
      })
      .strict(),
    defaults: { columns: 3, imageStyle: "cover", aspect: "square", items: [] },
  },
  // The same per-item shape as imageCards, shown as a slider instead of a
  // grid. Kept as its own type rather than a layout flag on imageCards so the
  // admin picks the presentation from one dropdown, and so the grid can stay
  // a server component while only this one ships JavaScript.
  carousel: {
    label: "Carousel",
    description: "Image slides that advance automatically - testimonials, awards, partner logos.",
    fields: ["title", "body"],
    configSchema: z
      .object({
        aspect: z.enum(["square", "portrait", "landscape", "wide"]).optional(),
        autoplay: z.boolean().optional(),
        // Below 2s nothing is readable before it moves on.
        interval: z.number().int().min(2000).max(20000).optional(),
        items: z
          .array(
            z.object({
              image: z.string().trim().optional().nullable(),
              title: z.string().trim().optional().nullable(),
              text: z.string().trim().optional().nullable(),
              href: z.string().trim().optional().nullable(),
            })
          )
          .max(12)
          .optional(),
      })
      .strict(),
    defaults: { aspect: "square", autoplay: true, interval: 6000, items: [] },
  },
  // Offices, branches and distributors. Structured per item (rather than a
  // "Heading: text" line like `cards`) because an address runs over several
  // lines and the phone number has to come out on its own to become a
  // tap-to-call link.
  locations: {
    label: "Locations",
    description: "Address cards for offices, branches or distributors, each with a contact person and phone.",
    fields: ["title", "body"],
    configSchema: z
      .object({
        columns: z.union([z.literal(2), z.literal(3), z.literal(4)]).optional(),
        items: z
          .array(
            z.object({
              title: z.string().trim().optional().nullable(),
              subtitle: z.string().trim().optional().nullable(),
              address: z.string().trim().optional().nullable(),
              contact: z.string().trim().optional().nullable(),
              phone: z.string().trim().optional().nullable(),
            })
          )
          .max(24)
          .optional(),
      })
      .strict(),
    defaults: { columns: 3, items: [] },
  },
  productGrid: {
    label: "Product grid",
    description: "Products pulled live from the catalogue.",
    fields: ["title", "body"],
    configSchema: z
      .object({
        // Empty means "any category" rather than "none", so a freshly added
        // section shows something instead of looking broken.
        categorySlug: z.string().trim().optional().nullable(),
        limit: z.number().int().min(1).max(12).optional(),
        featuredOnly: z.boolean().optional(),
      })
      .strict(),
    defaults: { categorySlug: null, limit: 3, featuredOnly: false },
  },
  categoryGrid: {
    label: "Category grid",
    description: "Product categories pulled live from the catalogue.",
    fields: ["title", "body"],
    configSchema: z
      .object({
        limit: z.number().int().min(1).max(12).optional(),
        // Why Provet: the photo chosen for a range's circle, by category slug.
        ranges: z.array(z.object({ slug: z.string().trim().min(1), image: z.string().trim().min(1) })).max(12).optional(),
      })
      .strict(),
    defaults: { limit: 6 },
  },
  // YouTube videos embedded on the page with YouTube's own player - nothing is
  // downloaded or stored. Each link is checked on save (lib/youtube.js), so a
  // channel page, a playlist or a typo is refused with the video's number
  // rather than rendering a broken player.
  videos: {
    label: "Videos",
    description: "YouTube videos played right on the page.",
    fields: ["title", "body"],
    configSchema: z
      .object({
        // "featured": the first video large, the rest in a row beneath it.
        layout: z.enum(["grid", "featured"]).optional(),
        items: z
          .array(
            z.object({
              url: z.string().trim().min(1, "Paste a YouTube link"),
              title: z.string().trim().optional().nullable(),
              text: z.string().trim().optional().nullable(),
            })
          )
          .max(12, "A section can hold up to 12 videos")
          .superRefine((items, ctx) => {
            items.forEach((item, index) => {
              if (!isYouTubeUrl(item.url)) {
                ctx.addIssue({
                  code: "custom",
                  path: [index, "url"],
                  message: `Video ${index + 1}: "${item.url}" is not a link to a YouTube video`,
                });
              }
            });
          })
          .optional(),
      })
      .strict(),
    defaults: { layout: "grid", items: [] },
  },
  cta: {
    label: "Call to action",
    description: "A closing panel with buttons.",
    fields: ["title", "body"],
    configSchema: z.object({ buttons: z.array(buttonSchema).max(3).optional() }).strict(),
    defaults: { buttons: [] },
  },
};

const SECTION_TYPE_KEYS = Object.keys(SECTION_TYPES);
const DEFAULT_SECTION_TYPE = "richText";

function isSectionType(type) {
  return SECTION_TYPE_KEYS.includes(type);
}

function sectionTypeFields(type) {
  return SECTION_TYPES[type]?.fields || SECTION_TYPES[DEFAULT_SECTION_TYPE].fields;
}

// Parses the stored JSON and fills in the type's defaults. Unknown or
// malformed config degrades to the defaults rather than throwing - a bad row
// must not take the whole public page down.
function parseSectionConfig(type, raw) {
  const definition = SECTION_TYPES[type] || SECTION_TYPES[DEFAULT_SECTION_TYPE];
  let parsed = {};
  if (raw && typeof raw === "object") parsed = raw;
  else if (typeof raw === "string" && raw.trim()) {
    try {
      const json = JSON.parse(raw);
      if (json && typeof json === "object" && !Array.isArray(json)) parsed = json;
    } catch {
      parsed = {};
    }
  }
  const checked = definition.configSchema.safeParse(parsed);
  return { ...definition.defaults, ...(checked.success ? checked.data : {}) };
}

// Validates config on the way in, so the admin gets a message instead of a
// silently ignored setting.
function validateSectionConfig(type, config) {
  const definition = SECTION_TYPES[type] || SECTION_TYPES[DEFAULT_SECTION_TYPE];
  return definition.configSchema.safeParse(config || {});
}

module.exports = {
  SECTION_TYPES,
  SECTION_TYPE_KEYS,
  DEFAULT_SECTION_TYPE,
  buttonSchema,
  isSectionType,
  sectionTypeFields,
  parseSectionConfig,
  validateSectionConfig,
};
