import Link from "next/link";
import { ArrowUpRight, LayoutGrid, FileText, Search as SearchIcon } from "lucide-react";
import { globalSearch } from "@/lib/data";
import { MIN_QUERY_LENGTH, normalizeQuery, isSearchableQuery } from "@/lib/search";
import CatalogueCard from "@/components/catalogue/CatalogueCard";
import EmptyState from "@/components/ui/EmptyState";
import ProductsPagination from "@/components/products/ProductsPagination";
import SearchInput from "@/components/search/SearchInput";
import Highlight from "@/components/search/Highlight";
import PageBanner from "@/components/ui/PageBanner";
import { getSiteText } from "@/lib/getSiteText";

const LIMIT = 12;

// Categories and pages are shown in full - there are only ever a handful of
// each - so the page limit only ever paginates the product results.
const AUXILIARY_LIMIT = 24;

export async function generateMetadata() {
  const t = await getSiteText();
  return { title: t("search.title"), description: t("search.intro") };
}

function SectionTitle({ icon: Icon, label, count }) {
  return (
    <div className="mb-4 flex items-center gap-2">
      <Icon size={16} className="text-brand-500" />
      <h2 className="font-display text-lg font-semibold text-ink">{label}</h2>
      <span className="badge bg-brand-50 text-brand-700">{count}</span>
    </div>
  );
}

export default async function SearchPage({ searchParams }) {
  const t = await getSiteText();
  const params = await searchParams;
  const query = normalizeQuery(typeof params.q === "string" ? params.q : "");
  const page = Math.max(Number(params.page) || 1, 1);
  const searchable = isSearchableQuery(query);

  const result = searchable
    ? await globalSearch({ query, page, limit: LIMIT, auxiliaryLimit: AUXILIARY_LIMIT })
    : null;

  const totalPages = result ? Math.max(1, Math.ceil(result.products.total / LIMIT)) : 1;

  return (
    <div className="bg-white">
      <PageBanner
        variant="editorial"
        eyebrow={t("search.title")}
        title={query ? t("search.resultsFor", { query }) : t("search.title")}
        description={
          result
            ? t("search.count", { count: result.total })
            : t("search.intro")
        }
      >
        <SearchInput query={query} />
      </PageBanner>

      <div className="container-page space-y-10 py-10 sm:py-12">
        {!searchable ? (
          <EmptyState
            icon={SearchIcon}
            title={t("search.start")}
            description={t("search.startText", { count: MIN_QUERY_LENGTH })}
          />
        ) : !result.total ? (
          <EmptyState
            title={t("search.none", { query })}
            description={t("search.noneText")}
          />
        ) : (
          <>
            {result.pages.items.length > 0 && (
              <section>
                <SectionTitle icon={FileText} label={t("search.pages")} count={result.pages.total} />
                <ul className="grid gap-3 sm:grid-cols-2">
                  {result.pages.items.map((item) => (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        className="card group flex h-full items-start gap-3 p-4 transition hover:-translate-y-0.5 hover:shadow-card"
                      >
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-mist-100 text-brand-500">
                          <FileText size={16} />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="flex items-center gap-1 font-display text-sm font-semibold text-ink group-hover:text-brand-700">
                            <span><Highlight text={item.title} query={query} /></span>
                            <ArrowUpRight size={14} className="opacity-0 transition group-hover:opacity-100" />
                          </span>
                          {item.excerpt && (
                            <span className="mt-1 line-clamp-2 block text-sm text-ink-soft">
                              <Highlight text={item.excerpt} query={query} />
                            </span>
                          )}
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {result.categories.items.length > 0 && (
              <section>
                <SectionTitle icon={LayoutGrid} label={t("search.categories")} count={result.categories.total} />
                <ul className="flex flex-wrap gap-2.5">
                  {result.categories.items.map((category) => (
                    <li key={category.id}>
                      <Link
                        href={`/products?category=${category.slug}`}
                        className="inline-flex items-center gap-2 rounded-full border border-brand-200 bg-white px-4 py-2 text-sm font-medium text-ink transition hover:border-brand-300 hover:text-brand-700"
                      >
                        {category.parent && <span className="text-ink-soft">{category.parent.name} ›</span>}
                        <Highlight text={category.name} query={query} />
                        {typeof category.productCount === "number" && (
                          <span className="text-xs text-ink-soft">{category.productCount}</span>
                        )}
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {/* Keyed off the total rather than the current page's items, so a
                `?page=` past the end still renders the pager the visitor
                needs to get back instead of dropping the section. */}
            {result.products.total > 0 && (
              <section>
                <SectionTitle icon={SearchIcon} label={t("search.products")} count={result.products.total} />
                {result.products.items.length ? (
                  <div className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 xl:grid-cols-4">
                    {/* Two across on phones too, like the catalogue - one
                        full-width card per row made each result a screen tall. */}
                    {result.products.items.map((product) => (
                      <CatalogueCard key={product.id} product={product} />
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-ink-soft">
                    {t("search.pastEnd")}
                  </p>
                )}
                <ProductsPagination page={page} totalPages={totalPages} />
              </section>
            )}
          </>
        )}
      </div>
    </div>
  );
}
