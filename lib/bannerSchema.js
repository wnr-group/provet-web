const { z } = require("zod");

// A banner video: an uploaded file, one shipped with the site, or an http(s)
// link. It lands in a <video src> on the homepage, so nothing else is accepted.
const videoAddress = z
  .string()
  .trim()
  .refine(
    (v) => v === "" || (/^\/(uploads|content)\/[\w./-]+$/.test(v) && !v.includes("..")) || /^https?:\/\//i.test(v),
    "The video must be an uploaded file or an http(s) link"
  )
  .transform((v) => v || null)
  .optional()
  .nullable();

const bannerSchema = z.object({
  title: z.string().trim().min(1, "Title is required"),
  subtitle: z.string().trim().optional().nullable(),
  // The photo of a photo slide, or a video slide's optional poster (empty
  // for none). Whether it may be empty depends on `video`: see missingPhoto.
  image: z.string().trim(),
  // The slide's background video, or empty/null for a photo slide.
  video: videoAddress,
  // Portrait versions shown on phones; empty shows the wide ones there too.
  imageMobile: z.string().trim().transform((v) => v || null).optional().nullable(),
  videoMobile: videoAddress,
  ctaText: z.string().trim().optional().nullable(),
  ctaLink: z.string().trim().optional().nullable(),
  order: z.number().int().optional(),
  isActive: z.boolean().optional(),
});

// A photo slide needs its photo; a video slide can do without a poster. Takes
// the whole slide, so an update is checked as merged with what is saved.
const missingPhoto = (slide) => (slide.video || slide.image ? null : "Image is required");

module.exports = { bannerSchema, missingPhoto };
