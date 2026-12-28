import { getCategoryTree, getProducts, getPublicBrochureSettings, getContentSections } from "@/lib/data";
import { withHomeDefaults } from "@/lib/homeContent";
import { resolveCategorySlug, navCategoryTree } from "@/lib/categoryTree";
import { RevealGroup, RevealItem } from "@/components/motion/Reveal";
import CatalogueCard from "@/components/catalogue/CatalogueCard";
import CatalogueHeader from "@/components/catalogue/CatalogueHeader";
import RangeTabs from "@/components/catalogue/RangeTabs";
import ProductRow, { ProductListHeader } from "@/components/catalogue/ProductRow";
import EmptyState from "@/components/ui/EmptyState";
import ProductsFilters from "@/components/products/ProductsFilters";
import ProductsPagination from "@/components/products/ProductsPagination";
import ProductsToolbar from "@/components/products/ProductsToolbar";
import BrochureDownload from "@/components/products/BrochureDownload";
import { brochureAvailable } from "@/lib/brochureSettings";
import { CatalogueNavigationProvider, PendingResults } from "@/components/catalogue/CatalogueNavigation";
import { categoryTheme, rangeThemeVars } from "@/lib/categoryTheme";
import BookletRequest from "@/components/products/BookletRequest";
import { themeLabel } from "@/lib/siteText";
import { getSiteText } from "@/lib/getSiteText";

// Product groups that list no products online: visitors are sent to the
// booklets page to request one instead.
const BOOKLET_GROUPS = ["injectables"];

const LIMIT = 12;
const SORTS = ["name", "newest"];

// " across three specialist ranges: Avinova for poultry, Blunova for aquaculture
// and Bovinova for cattle", from the ranges as they are now, so a new range
// is named without anyone editing this sentence. A range with no species
// label is named on its own.
const COUNT_WORDS = ["", "one", "two", "three", "four", "five", "six"];
function rangesSentence(ranges) {
  if (!ranges.length) return "";
  const parts = ranges.map((r) => {
    const label = categoryTheme(r).label;
    return label ? `${r.name} for ${label.toLowerCase()}` : r.name;
  });
  const list = parts.length > 1 ? `${parts.slice(0, -1).join(", ")} and ${parts[parts.length - 1]}` : parts[0];
  const count = COUNT_WORDS[ranges.length] || String(ranges.length);
  return ` across ${count} specialist range${ranges.length === 1 ? "" : "s"}: ${list}`;
}

export async function generateMetadata() {
  const t = await getSiteText();
  return { title: t("seo.productsTitle"), description: t("seo.productsDescription") };
}

// The catalogue, laid out the way the animal-health companies' catalogues
// are: a short header, the ranges as tiles to pick the sector first, then the
// product groups and search on the left and the products on the right - as a
// grid of cards or a scannable list (`?view=list`).
//
// One page of products (LIMIT) is fetched per request, plus the cached
// category tree and the brochure settings.
export default async function Products({ searchParams }) {
  const t = await getSiteText();
  const params = await searchParams;
  const category = params.category || "";
  const search = params.search || "";
  const page = Math.max(1, Number(params.page) || 1);
  const sort = SORTS.includes(params.sort) ? params.sort : "name";
  const view = params.view === "list" ? "list" : "grid";

  const [baseTree, result, brochure, homeContent] = await Promise.all([
    getCategoryTree(),
    getProducts({ category, search, page, limit: LIMIT, sort, prefixFirst: true }),
    getPublicBrochureSettings(),
    getContentSections("home"),
  ]);

  // The range photos set in Admin > Website Content > Homepage > Solutions by
  // Species also lead the catalogue (the range tiles and the header banner),
  // so a range looks the same on the homepage and here.
  const speciesRanges = withHomeDefaults(homeContent).find((b) => b.key === "species")?.config?.ranges || [];
  const tree = baseTree.map((r) => {
    const image = speciesRanges.find((o) => o.slug === r.slug)?.image;
    return image ? { ...r, image } : r;
  });

  const totalPages = Math.max(1, Math.ceil(result.total / LIMIT));
  // `?category=` names any level: a category, a subcategory or a child
  // category, each showing everything under it.
  const active = resolveCategorySlug(tree, category);
  const activeCategory = active?.category || null;
  const activeSubcategory = active?.subcategory || null;
  const activeChild = active?.childCategory || null;
  const activeNode = activeChild || activeSubcategory || activeCategory;
  const theme = categoryTheme(activeCategory);
  // A booklet-only group with nothing listed gets the request panel in place
  // of the product count, toolbar and empty list.
  const bookletOnly = !search && !result.total && BOOKLET_GROUPS.includes(activeSubcategory?.slug);

  // The filters in force, as chips above the products. Removing a product
  // group steps back up to its range; removing the range shows every range.
  const chips = [
    ...(activeCategory ? [{ key: "range", label: activeCategory.name, clear: { category: "" } }] : []),
    ...(activeSubcategory
      ? [{ key: "group", label: activeSubcategory.name, clear: { category: activeCategory?.slug || "" } }]
      : []),
    ...(activeChild ? [{ key: "child", label: activeChild.name, clear: { category: activeSubcategory.slug } }] : []),
    ...(search ? [{ key: "search", label: t("products.searchChip", { query: search }), clear: { search: "" } }] : []),
  ];

  // Admin > Website Content > Products can give the overview and each range
  // page its own banner, title and description; empty keeps what follows from
  // Categories.
  const rangeText = (key) => (activeCategory ? t(`range.${activeCategory.slug}.${key}`) : "");
  const onRangePage = activeNode === activeCategory;
  const ownTitle = onRangePage ? rangeText("title") : "";
  const rangePhotos = tree.map((r) => r.image).filter(Boolean);
  const banner = activeCategory
    ? [{ src: t(`images.banner.${activeCategory.slug}`) || activeCategory.image, alt: activeCategory.name }]
    : [
        { src: t("images.productsBanner") || rangePhotos[0], alt: "" },
        { src: t("images.productsBanner2") || rangePhotos[1], alt: "" },
      ];

  return (
    <div className="range-theme bg-white" style={rangeThemeVars(theme)}>
      <CatalogueHeader
        tint={theme.base}
        eyebrow={activeCategory ? themeLabel(t, theme.label) || activeCategory.name : t("products.eyebrow")}
        title={activeNode ? ownTitle || activeNode.name : t("products.title")}
        description={
          (onRangePage && rangeText("description")) ||
          activeNode?.description ||
          activeSubcategory?.description ||
          activeCategory?.description ||
          t("products.intro", { ranges: rangesSentence(tree) })
        }
        logo={activeCategory ? { logo: theme.logo, alt: activeCategory.name, asTitle: !activeSubcategory && !ownTitle } : null}
        // The range's own photo from the admin; for the whole catalogue, the
        // ranges' photos (the header shows the first two that are set).
        images={banner}
        crumbs={[
          { label: t("nav.home"), href: "/" },
          { label: t("nav.products"), href: activeCategory ? "/products" : undefined },
          ...(activeCategory
            ? [{ label: activeCategory.name, href: activeSubcategory ? `/products?category=${activeCategory.slug}` : undefined }]
            : []),
          ...(activeSubcategory
            ? [{ label: activeSubcategory.name, href: activeChild ? `/products?category=${activeSubcategory.slug}` : undefined }]
            : []),
          ...(activeChild ? [{ label: activeChild.name }] : []),
        ]}
      >
        {/* Admin > Brochure: hidden when switched off or no PDF is set. The
            file link is only put in the page when no details are asked for -
            otherwise it comes back from /api/brochure after the form. */}
        {brochureAvailable(brochure) && (
          <BrochureDownload
            label={brochure.buttonLabel}
            fileUrl={brochure.requireDetails ? null : brochure.fileUrl}
          />
        )}
      </CatalogueHeader>

      <RangeTabs ranges={tree} activeId={activeCategory?.id} />

      <CatalogueNavigationProvider>
        <div className="container-wide grid gap-5 pb-12 pt-6 sm:pb-14 sm:pt-8 lg:grid-cols-[280px_minmax(0,1fr)] lg:gap-10">
          <ProductsFilters
            tree={navCategoryTree(tree)}
            activeCategoryId={activeCategory?.id}
            activeSubcategoryId={activeSubcategory?.id}
            activeChildId={activeChild?.id}
            category={category}
            search={search}
          />

          <PendingResults>
            {bookletOnly ? (
              <BookletRequest group={activeSubcategory.name} />
            ) : (
              <>
                <ProductsToolbar
                  sort={sort}
                  view={view}
                  chips={chips}
                />
                {result.items.length ? (
                  <>
                    {/* Keyed on the query, so the products fade in afresh whenever
                        the filter, search, sort, view or page changes - a visible
                        answer to the click. mode="mount" because they are above
                        the fold. */}
                    {view === "list" ? (
                      <div className="overflow-hidden rounded-xl border border-brand-100">
                        <ProductListHeader />
                        <RevealGroup
                          key={`${category}|${search}|${sort}|${page}|list`}
                          mode="mount"
                          stagger={0.025}
                          className="divide-y divide-brand-100"
                        >
                          {result.items.map((p) => (
                            <RevealItem key={p.id} distance={8} duration={0.3}>
                              <ProductRow product={p} />
                            </RevealItem>
                          ))}
                        </RevealGroup>
                      </div>
                    ) : (
                      <RevealGroup
                        key={`${category}|${search}|${sort}|${page}|grid`}
                        mode="mount"
                        stagger={0.03}
                        className="grid grid-cols-1 gap-x-4 gap-y-6 min-[480px]:grid-cols-2 md:grid-cols-3 lg:gap-x-5 lg:gap-y-8 xl:grid-cols-4"
                      >
                        {result.items.map((p, i) => (
                          <RevealItem key={p.id} className="h-full" distance={10} duration={0.35}>
                            <CatalogueCard product={p} eager={i < 4} />
                          </RevealItem>
                        ))}
                      </RevealGroup>
                    )}
                    <ProductsPagination page={page} totalPages={totalPages} />
                  </>
                ) : (
                  // A search with no matches, or a range or product group just
                  // added in the admin that has no products yet.
                  <EmptyState
                    title={search || !activeNode ? t("products.noneFound") : t("products.noneIn", { name: activeNode.name })}
                    description={
                      search || !activeNode
                        ? t("products.noneFoundText")
                        : t("products.noneInText")
                    }
                  />
                )}
              </>
            )}
          </PendingResults>
        </div>
      </CatalogueNavigationProvider>
    </div>
  );
}
