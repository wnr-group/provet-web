// Shared read-side data access, used both by Server Components (direct calls,
// no self-fetch over HTTP) and by the public API routes under app/api - one
// source of truth for how "public" data is queried and serialized.
const prisma = require("./prisma");
const {
  serializeCategory,
  serializeProductListItem,
  serializeProductDetail,
  serializeBanner,
  serializePage,
  serializeSection,
  serializeSocialLink,
  serializeFeedbackConfig,
  serializeFeedbackField,
} = require("./serializers");
const { DEFAULT_FEEDBACK_CONFIG } = require("./feedbackSchema");
const {
  normalizeQuery,
  isSearchableQuery,
  productNameFilter,
  productNamePrefixFilter,
  productDetailFilter,
  productNameExclusionFilter,
  productSearchFilter,
  categorySearchFilter,
  pageSearchFilter,
  contentSearchFilter,
  buildPageResults,
} = require("./search");
const { buildCategoryTree, flattenCategoryTree, productCategoryWhere } = require("./categoryTree");
const { builtInSectionKeys } = require("./fixedPages");
const { getBrochureSettings } = require("./brochureSettings");
const { cachedRead } = require("./publicCache");
const { withHomeDefaults } = require("./homeContent");
const { serializePublicMagazine } = require("./magazines");
const { resolveMagazineSettings } = require("./magazineLibrary");

// Every product read loads its category's ancestors too, so the serializers can
// report every level (see productTaxonomy in lib/categoryTree.js).
const PRODUCT_CATEGORY_INCLUDE = { category: { include: { parent: { include: { parent: true } } } } };

// What a product card needs, and nothing more. Listings used to load every
// column (composition, uses, dosage, specifications - several KB a product)
// and the whole category and parent rows, only to show a name, a line of
// text and a picture.
const PRODUCT_LIST_SELECT = {
  id: true,
  name: true,
  slug: true,
  sku: true,
  shortDescription: true,
  images: true,
  packSize: true,
  isFeatured: true,
  categoryId: true,
};

// Products in a listing carry only their categoryId; the category and its
// ancestors are attached here from the (cached) category list. Selecting them
// through the relation made Prisma run two more queries per listing - one for
// the categories, one for their parents - each a round trip to the database.
async function withTaxonomy(rows) {
  const byId = new Map((await categoriesCached()).map((c) => [c.id, c]));
  // `depth` stops a bad parent loop in the data from recursing forever.
  const withParents = (c, depth = 1) =>
    c ? { id: c.id, name: c.name, slug: c.slug, parent: depth < 3 ? withParents(byId.get(c.parentId), depth + 1) : null } : null;
  return rows.map(({ categoryId, ...row }) => ({ ...row, category: withParents(byId.get(categoryId)) }));
}

// Public counts are of products a visitor can actually see.
const ACTIVE_PRODUCT_COUNT = { _count: { select: { products: { where: { isActive: true } } } } };

// Every category at both levels, flat, each with the count of its own active
// products and its parentId. Kept flat for /api/categories; the site itself
// browses the nested form from getCategoryTree.
async function getCategories() {
  const categories = await prisma.category.findMany({
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    include: ACTIVE_PRODUCT_COUNT,
  });
  return categories.map((c) => serializeCategory(c, c._count.products));
}

const categoriesCached = cachedRead("categories", getCategories);

// Top-level categories, each with its subcategories as `children` and a
// product count that includes theirs - the catalogue's browsing structure.
async function getCategoryTree() {
  return buildCategoryTree(await categoriesCached());
}

async function getCategoryBySlug(slug) {
  const category = await prisma.category.findUnique({
    where: { slug },
    include: { parent: true, ...ACTIVE_PRODUCT_COUNT },
  });
  if (!category) return null;
  return serializeCategory(category, category._count.products);
}

// `prefixFirst` (the catalogue page's search box): products whose name starts
// with the query - or has a word that does - and only when there are none,
// the full search over names and details. Typing "bac" should list BACITOX
// and BACTOMAX, not the 57 products whose description mentions bacteria;
// "coccidiosis" still finds what it means, through the fallback.
async function getProducts({ search, category, sort, featured = false, page = 1, limit = 12, prefixFirst = false } = {}) {
  const where = { isActive: true };
  // Read-only narrowing for the catalogue's featured spotlight.
  if (featured) where.isFeatured = true;
  // A slug at either level: a category shows everything in its subcategories.
  if (category) Object.assign(where, productCategoryWhere(category));
  // One matching rule for the whole site (see lib/search.js), so a query that
  // finds a product from the header search box also finds it here. Combined
  // with AND, since the search filters are top-level ORs of their own.
  const query = normalizeQuery(search);
  const orderBy = sort === "name" ? { name: "asc" } : { createdAt: "desc" };
  const take = Math.min(Math.max(limit, 1), 100);
  const currentPage = Math.max(page, 1);

  const run = async (filter) => {
    const scoped = filter ? { AND: [where, filter] } : where;
    const [items, total] = await Promise.all([
      prisma.product.findMany({
        where: scoped,
        select: PRODUCT_LIST_SELECT,
        orderBy,
        skip: (currentPage - 1) * take,
        take,
      }),
      prisma.product.count({ where: scoped }),
    ]);
    return { items: (await withTaxonomy(items)).map(serializeProductListItem), total, page: currentPage, limit: take };
  };

  if (!isSearchableQuery(query)) return run(null);
  // Name matches first; the full name-and-details search only when no name
  // matches. Both tiers are one parallel round trip each, and the common
  // case - the name tier has results - needs only the first.
  if (prefixFirst) {
    const byName = await run(productNamePrefixFilter(query));
    if (byName.total > 0) return byName;
  }
  return run(productSearchFilter(query));
}

async function getProductBySlug(slug) {
  const product = await prisma.product.findUnique({ where: { slug }, include: PRODUCT_CATEGORY_INCLUDE });
  if (!product || !product.isActive) return null;
  return serializeProductDetail(product);
}

// Siblings from the same category, for the detail page's "Related products"
// row. Featured first so the strongest of the range leads, then newest. The
// product being viewed is excluded, and an empty array is a normal result -
// a category holding a single product has nothing to relate it to.
async function getRelatedProducts({ categoryId, excludeId, limit = 4 }) {
  if (!categoryId) return [];
  const products = await prisma.product.findMany({
    where: { isActive: true, categoryId, NOT: { id: excludeId } },
    select: PRODUCT_LIST_SELECT,
    orderBy: [{ isFeatured: "desc" }, { createdAt: "desc" }],
    take: Math.min(Math.max(limit, 1), 12),
  });
  return (await withTaxonomy(products)).map(serializeProductListItem);
}

// Active products picked by the admin by name or slug (the homepage's Top
// Brands rows), in the order asked for. Names match case-insensitively, so a
// row typed "Bambercin Plus" finds "BAMBERCIN PLUS". A reference that matches
// nothing - a typo, a deactivated product - is left out.
async function getProductsByReference(references = []) {
  const wanted = references.map((r) => String(r).trim()).filter(Boolean);
  if (!wanted.length) return [];
  const rows = await prisma.product.findMany({
    where: {
      isActive: true,
      OR: [{ slug: { in: wanted.map((r) => r.toLowerCase()) } }, ...wanted.map((r) => ({ name: { equals: r, mode: "insensitive" } }))],
    },
    select: PRODUCT_LIST_SELECT,
  });
  const products = (await withTaxonomy(rows)).map(serializeProductListItem);
  const find = (ref) => {
    const lower = ref.toLowerCase();
    return products.find((p) => p.slug === lower) || products.find((p) => p.name.toLowerCase() === lower);
  };
  return wanted.map((ref) => find(ref) || null);
}

// Banner photos since replaced by a file in the site, keyed by the address the
// admin saved. Any other photo is shown as it is.
const REPLACED_BANNERS = {
  "https://idunefhzkgfcpwqwefbr.supabase.co/storage/v1/object/public/uploads/site/686eb29933-02-dairy-cows.jpg": "/content/hero/07-three-cows-hd.jpg?full",
  // The lab video slide's still, deleted from storage: the video's last frame.
  "https://idunefhzkgfcpwqwefbr.supabase.co/storage/v1/object/public/uploads/1793777998434-b6163a5877ab.png": "/content/hero/poster-lab-video-v3.jpg",
};

// The same, for one banner only, where another banner uses that photo too.
// A new photo saved in the admin still wins.
const REPLACED_BANNER_PHOTOS = {
  // "Transforming Research into Performance": the R&D team in a modern lab.
  cmvyw5v410006s4s0fwpkdszt: {
    from: "https://idunefhzkgfcpwqwefbr.supabase.co/storage/v1/object/public/uploads/site/50a384a928-05-farm-animals.jpg",
    to: "/content/hero/11-lab-research-team.png?full",
  },
  // "Science-Backed Nutritional Interventions": test tube analysis in the lab.
  cmvyw5ulb0004s4s0mxbbsvlh: {
    from: "https://idunefhzkgfcpwqwefbr.supabase.co/storage/v1/object/public/uploads/site/35b0d2a03c-06-broiler-hens.jpg",
    to: "/content/hero/10-lab-test-tubes.png?full",
  },
  // "Every Process Matters": the lab, warehouse and review video. `video`
  // plays over the poster given as `to`.
  cmw1t4nhm0001sks0jizf80ry: {
    from: "https://idunefhzkgfcpwqwefbr.supabase.co/storage/v1/object/public/uploads/1797937482273-4c3e422274fd.png",
    to: "/content/hero/poster-every-process-video.jpg",
    video: "/content/hero/every-process-video-7.mp4",
  },
  // "Advancing Animal Health": a nutritionist testing feed in the lab.
  cmvyw5to20001s4s0d579q53y: {
    from: "https://idunefhzkgfcpwqwefbr.supabase.co/storage/v1/object/public/uploads/site/4b5964efb6-04-fish-live.jpg",
    to: "/content/hero/09-lab-nutritionist.png?full",
  },
  // "Partnering with Farmers and Veterinarians": the vet with farmers in the barn.
  cmvyw5u220002s4s0p1jbvult: {
    from: "https://idunefhzkgfcpwqwefbr.supabase.co/storage/v1/object/public/uploads/site/50a384a928-05-farm-animals.jpg",
    to: "/content/hero/08-vet-consult-barn.png",
  },
};

async function readActiveBanners() {
  const banners = await prisma.banner.findMany({ where: { isActive: true }, orderBy: { order: "asc" } });
  return banners.map(serializeBanner);
}

// Links that are safe to render publicly: enabled *and* actually configured.
// The URL check is a second line of defence - the admin API already rejects
// enabling a platform without a URL, but a row edited directly in the DB (or
// left behind by an older migration) must never reach the footer as a dead
// icon pointing at nothing.
async function getActiveSocialLinks() {
  const links = await prisma.socialLink.findMany({
    where: { isActive: true, NOT: { url: null } },
    orderBy: { order: "asc" },
  });
  return links.filter((l) => l.url && l.url.trim()).map(serializeSocialLink);
}

// Reads the singleton feedback config, falling back to the defaults when no
// row exists yet so callers never have to null-check. Both the public form
// and the submit route read through here, which is what keeps server-side
// validation in step with what the visitor was actually shown.
async function getFeedbackConfig() {
  const config = await prisma.feedbackSetting.findUnique({ where: { key: "default" } });
  return config ? serializeFeedbackConfig(config) : { ...DEFAULT_FEEDBACK_CONFIG };
}

// Every field the admin has defined, in display order. Raw rows (not
// serialized) so callers that need `options` as stored can have it; the
// public reader below serializes.
async function getFeedbackFieldRows() {
  return prisma.feedbackField.findMany({ orderBy: { order: "asc" } });
}

// The whole public form in one read: the config plus the enabled fields in
// order. The submit route and the page both go through here, which is what
// keeps server-side validation in step with what the visitor was shown.
async function getFeedbackForm() {
  const [config, rows] = await Promise.all([getFeedbackConfig(), getFeedbackFieldRows()]);
  return { config, fields: rows.filter((f) => f.isEnabled).map(serializeFeedbackField) };
}

// A managed page plus the sections that should actually render: visible
// ones, in order, with each section's live data already resolved. Returns
// null when the page has no row yet, which the route turns into a 404 rather
// than an empty shell.
async function getManagedPage(key) {
  const [page, blocks] = await Promise.all([
    prisma.page.findUnique({ where: { key } }),
    prisma.contentBlock.findMany({ where: { page: key, isVisible: true }, orderBy: { order: "asc" } }),
  ]);
  if (!page) return null;

  const sections = blocks.map(serializeSection);
  return { page: serializePage(page), sections: await resolveSectionData(sections) };
}

// Fills in the rows a section needs from other tables. Done here, in one
// pass, rather than inside each renderer: a Server Component that queried per
// section would fan out a request per card on the page.
async function resolveSectionData(sections) {
  return Promise.all(
    sections.map(async (section) => {
      if (section.type === "productGrid") {
        const { categorySlug, limit, featuredOnly } = section.config;
        const where = { isActive: true };
        if (categorySlug) Object.assign(where, productCategoryWhere(categorySlug));
        if (featuredOnly) where.isFeatured = true;
        const rows = await prisma.product.findMany({
          where,
          select: PRODUCT_LIST_SELECT,
          orderBy: [{ isFeatured: "desc" }, { createdAt: "desc" }],
          take: Math.min(Math.max(limit || 3, 1), 12),
        });
        return { ...section, products: (await withTaxonomy(rows)).map(serializeProductListItem) };
      }

      // The top-level categories, each counting its subcategories' products.
      if (section.type === "categoryGrid") {
        const tree = await getCategoryTree();
        const limit = Math.min(Math.max(section.config.limit || 6, 1), 12);
        // Each range takes the photo and logo set in Website Content >
        // Homepage > Solutions by Species, so it looks the same here as on
        // the homepage.
        const species = withHomeDefaults(await getContentSections("home")).find((b) => b.key === "species");
        const overrides = new Map((species?.config?.ranges || []).map((r) => [r.slug, r]));
        // A photo chosen on this block itself wins over both.
        const own = new Map((section.config.ranges || []).map((r) => [r.slug, r.image]));
        const categories = tree.slice(0, limit).map((c) => {
          const o = overrides.get(c.slug);
          const shown = o ? { ...c, image: o.image || c.image, ...(o.logo ? { logo: { src: o.logo } } : {}) } : c;
          return own.has(c.slug) ? { ...shown, pagePhoto: own.get(c.slug) } : shown;
        });
        return { ...section, categories };
      }

      // The magazine library: the published issues and the page's settings,
      // from Admin > Magazine. The section's own card list (how the page was
      // first built) is used only if the tables cannot be read - this code
      // running before its migration - never because the admin has no issues:
      // deleting every issue must leave an empty library, not bring old cards
      // back.
      if (section.type === "imageCards" && section.config?.imageStyle === "magazine") {
        try {
          const [rows, settings, recentYears] = await Promise.all([
            prisma.magazine.findMany({ where: { isPublished: true }, orderBy: [{ publishedAt: "desc" }, { id: "desc" }] }),
            prisma.magazineSetting.findUnique({ where: { key: "default" } }),
            prisma.magazineYear.findMany({ where: { isRecent: true }, select: { year: true } }),
          ]);
          return {
            ...section,
            config: { ...section.config, items: rows.map(serializePublicMagazine) },
            magazineSettings: resolveMagazineSettings(settings),
            magazineRecentYears: recentYears.map((y) => y.year),
          };
        } catch (error) {
          // The tables are not there yet (this code ran before its migration):
          // show the page as it was rather than failing it.
          console.error("Magazine tables unavailable, using the section's own list:", error?.message || error);
          return section;
        }
      }

      return section;
    })
  );
}

// Every section of a page including the hidden ones, for the admin screen.
async function getPageForAdmin(key) {
  const [page, blocks] = await Promise.all([
    prisma.page.findUnique({ where: { key } }),
    prisma.contentBlock.findMany({ where: { page: key }, orderBy: { order: "asc" } }),
  ]);
  return { page: page ? serializePage(page) : null, sections: blocks.map(serializeSection) };
}

// Product search for the results page, ranked in two tiers: rows whose name
// or SKU matches come before rows that only matched deeper in the copy
// (composition, dosage, ...). Two counts plus a windowed read rather than
// sorting in JS, because the ranking has to survive pagination - sorting only
// the rows on the current page would reshuffle the list per page.
async function searchProducts({ query, page = 1, limit = 12 } = {}) {
  const q = normalizeQuery(query);
  // `|| n` also absorbs NaN, which is what `?page=abc` in the URL produces.
  const take = Math.min(Math.max(Number(limit) || 12, 1), 100);
  const currentPage = Math.max(Number(page) || 1, 1);
  if (!isSearchableQuery(q)) return { items: [], total: 0, page: currentPage, limit: take };

  const primaryWhere = { isActive: true, ...productNameFilter(q) };
  // A hit in the body copy, minus everything the first tier already covers -
  // so the two tiers are disjoint and their union is the full result set.
  const secondaryWhere = {
    isActive: true,
    ...productDetailFilter(q),
    ...productNameExclusionFilter(q),
  };

  const [primaryTotal, secondaryTotal] = await Promise.all([
    prisma.product.count({ where: primaryWhere }),
    prisma.product.count({ where: secondaryWhere }),
  ]);

  const orderBy = [{ isFeatured: "desc" }, { name: "asc" }];
  const skip = (currentPage - 1) * take;
  const rows = [];

  if (skip < primaryTotal) {
    rows.push(
      ...(await prisma.product.findMany({ where: primaryWhere, select: PRODUCT_LIST_SELECT, orderBy, skip, take }))
    );
  }
  if (rows.length < take) {
    // Once the first tier is exhausted the window continues into the second,
    // offset by however much of the first tier is behind us.
    const secondarySkip = Math.max(skip - primaryTotal, 0);
    rows.push(
      ...(await prisma.product.findMany({
        where: secondaryWhere,
        select: PRODUCT_LIST_SELECT,
        orderBy,
        skip: secondarySkip,
        take: take - rows.length,
      }))
    );
  }

  return {
    items: (await withTaxonomy(rows)).map(serializeProductListItem),
    total: primaryTotal + secondaryTotal,
    page: currentPage,
    limit: take,
  };
}

// Site-wide search: products, categories and pages in one call, used by the
// header dropdown and by /search. Only products are paginated; there are only
// ever a handful of categories and pages, so `auxiliaryLimit` caps those two
// lists independently of the product page size (the dropdown wants a preview
// of each, the results page wants them all). Their `total` is always the real
// match count either way.
async function globalSearch({ query, page = 1, limit = 5, auxiliaryLimit } = {}) {
  const q = normalizeQuery(query);
  const take = Math.min(Math.max(Number(limit) || 5, 1), 100);
  const auxTake = Math.min(Math.max(Number(auxiliaryLimit) || take, 1), 100);

  if (!isSearchableQuery(q)) {
    return {
      query: q,
      total: 0,
      products: { items: [], total: 0, page: 1, limit: take },
      categories: { items: [], total: 0 },
      pages: { items: [], total: 0 },
    };
  }

  const [products, categoryRows, tree, pageRows, contentRows] = await Promise.all([
    searchProducts({ query: q, page, limit: take }),
    prisma.category.findMany({
      where: categorySearchFilter(q),
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      include: { parent: true },
    }),
    // For the counts: a top-level category's count includes its
    // subcategories', which a per-row _count cannot express.
    getCategoryTree(),
    prisma.page.findMany({ where: pageSearchFilter(q), orderBy: { key: "asc" } }),
    // Hidden sections are not on the public page, so a hit inside one would
    // send the visitor to a page that does not contain what they searched.
    prisma.contentBlock.findMany({
      where: { isVisible: true, ...contentSearchFilter(q) },
      orderBy: [{ page: "asc" }, { order: "asc" }],
    }),
  ]);

  const counts = new Map(flattenCategoryTree(tree).map((c) => [c.id, c.productCount]));
  // Top-level matches first, then subcategories, each group in catalogue order.
  const categories = categoryRows
    .map((c) => serializeCategory(c, counts.get(c.id) ?? 0))
    .sort((a, b) => Number(Boolean(a.parentId)) - Number(Boolean(b.parentId)));
  const pages = buildPageResults(q, pageRows, contentRows);

  return {
    query: q,
    total: products.total + categories.length + pages.length,
    products,
    categories: { items: categories.slice(0, auxTake), total: categories.length },
    pages: { items: pages.slice(0, auxTake), total: pages.length },
  };
}

// Sections the admin added to a fixed page (home, about, contact) on top of
// its built-in blocks - see lib/fixedPages.js. Visible ones only, in order,
// serialized and with their live data resolved, ready for PageSections.
async function getAddedSections(page) {
  const builtIn = new Set(builtInSectionKeys(page));
  const blocks = (await pageBlocks(page)).filter((b) => b.isVisible && !builtIn.has(b.key));
  return resolveSectionData(blocks.map(serializeSection));
}

// Every block of a page, in order - shared by getContentSections and
// getAddedSections, and cached, so a page's blocks are one read.
const pageBlocks = cachedRead("page-blocks", (page) =>
  prisma.contentBlock.findMany({ where: { page }, orderBy: { order: "asc" } })
);

async function getContentSections(page) {
  const blocks = await pageBlocks(page);
  // `config` and `isVisible` are included so the bespoke home/about
  // layouts can render a configurable block (the homepage testimonials
  // carousel) and honour the admin hiding one.
  return blocks.map((b) => ({
    key: b.key,
    type: b.type,
    title: b.title,
    body: b.body,
    image: b.image,
    config: b.config,
    isVisible: b.isVisible,
    order: b.order,
  }));
}

async function getPublicBrochureSettings() {
  return getBrochureSettings(prisma);
}

// What the public site reads, cached (lib/publicCache.js). Searches are left
// out: their keys are whatever a visitor types, and they must reflect the
// catalogue as it is.
const cachedGetProducts = cachedRead("products", getProducts);
const cachedBanners = cachedRead("banners", readActiveBanners);

// The swap happens outside the cache, so a change to it shows at once.
// A still from each banner video that has none saved, so its slide isn't blank
// while the video loads, or on a connection where it isn't played.
const VIDEO_STILLS = {
  "https://idunefhzkgfcpwqwefbr.supabase.co/storage/v1/object/public/uploads/1798093789234-65c2c61d4879.mp4": "/content/hero/poster-farm-video.jpg",
  "https://idunefhzkgfcpwqwefbr.supabase.co/storage/v1/object/public/uploads/1797863746280-8a04109d6c46.mp4": "/content/hero/poster-chicks-video.jpg",
};
// Banner videos since replaced by a file in the site. The lab clip is 7 seconds
// long; this copy plays it over 12, with in-between frames so it stays smooth.
const REPLACED_VIDEOS = {
  "https://idunefhzkgfcpwqwefbr.supabase.co/storage/v1/object/public/uploads/1798022459566-1bcc7df8630b.mp4": "/content/hero/lab-video-v3.mp4",
  // The chick video, with its opening shot re-cut from the original footage
  // (Pexels 29824543) so the two chicks' heads aren't cut off at the top.
  "https://idunefhzkgfcpwqwefbr.supabase.co/storage/v1/object/public/uploads/1797863746280-8a04109d6c46.mp4":
    "/content/hero/chicks-video.mp4",
};
async function getActiveBanners() {
  return (await cachedBanners()).map((b) => {
    const own = REPLACED_BANNER_PHOTOS[b.id]?.from === b.image ? REPLACED_BANNER_PHOTOS[b.id] : null;
    return {
      ...b,
      // A video saved in the admin wins over the one given here.
      video: REPLACED_VIDEOS[b.video] || b.video || own?.video || b.video,
      image: own?.to || REPLACED_BANNERS[b.image] || b.image || VIDEO_STILLS[b.video] || b.image,
    };
  });
}

module.exports = {
  getAddedSections: cachedRead("added-sections", getAddedSections),
  getCategories: categoriesCached,
  getCategoryTree: cachedRead("category-tree", getCategoryTree),
  getCategoryBySlug: cachedRead("category-by-slug", getCategoryBySlug),
  getProducts: (options = {}) =>
    isSearchableQuery(normalizeQuery(options.search)) ? getProducts(options) : cachedGetProducts(options),
  getProductBySlug: cachedRead("product-by-slug", getProductBySlug),
  getRelatedProducts: cachedRead("related-products", getRelatedProducts),
  getProductsByReference: cachedRead("products-by-reference", getProductsByReference),
  getActiveBanners,
  getPublicBrochureSettings: cachedRead("brochure", getPublicBrochureSettings),
  searchProducts,
  globalSearch,
  getManagedPage: cachedRead("managed-page", getManagedPage),
  // Admin only: always reads the database.
  getPageForAdmin,
  getActiveSocialLinks: cachedRead("social-links", getActiveSocialLinks),
  getFeedbackConfig: cachedRead("feedback-config", getFeedbackConfig),
  getFeedbackFieldRows: cachedRead("feedback-fields", getFeedbackFieldRows),
  getFeedbackForm: cachedRead("feedback-form", getFeedbackForm),
  getContentSections,
};
