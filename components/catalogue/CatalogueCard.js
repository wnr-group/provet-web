"use client";

import Link from "next/link";
import { ArrowRight, Package } from "lucide-react";
import SiteImage from "@/components/ui/SiteImage";
import { groupLabel } from "@/lib/groupLabel";
import { chem } from "@/components/ui/ChemText";
import { CATEGORY_THEMES, rangeThemeVars } from "@/lib/categoryTheme";
import { useSiteText } from "@/components/SiteTextProvider";
import { productTile } from "@/lib/productTile";

// Every product card wears the aquaculture blue, whatever range the product or
// the page around it belongs to.
const CARD_COLOURS = rangeThemeVars(CATEGORY_THEMES.blunova);


// The product card for the catalogue, search results and the product page's
// related rail, and (through components/ui/ProductCard) the homepage's featured row.
//
// A tinted tray holding a white label tile, the group with a dot, a two-line
// description, a white pack-size chip and a full-width dark "View product"
// button with a round arrow chip at its end. A second tray edge peeks out under
// the card, as if another card sat behind it. The tint, the dot, the chip's icon
// and the button use the --range-* variables, which the card sets itself
// (CARD_COLOURS).
//
// The label artwork already carries the product's name as a wordmark, so the
// card shows no name of its own (the heading is screen-reader only).
//
// The label artwork is a wordmark across the middle of a square with a thin
// grey frame line about 1.7% in from each edge; the tile is 4:3, cropping only
// white space off the top and bottom, and zoomed 5% past the frame, while the
// widest wordmark (7% in) keeps a clear margin. The button is pinned to the
// bottom, so the cards of a row line up.
// `eager`: a card in view when the page opens, so its picture isn't lazy-loaded.
export default function CatalogueCard({ product, eager = false }) {
  const t = useSiteText();
  const image = product.images?.[0] || productTile(product);
  const group = groupLabel(product.subcategory?.name || product.category?.name);

  return (
    <Link
      href={`/products/${product.slug}`}
      style={CARD_COLOURS}
      className="group relative block h-full pb-2.5 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-(--range-accent)"
    >
      {/* The tray edge behind the card. */}
      <span
        aria-hidden="true"
        className="absolute inset-x-5 bottom-0 h-8 rounded-b-[26px] border border-t-0 border-(--range-ring) bg-(--range-soft)/80 transition-transform duration-500 ease-out group-hover:translate-y-0.5"
      />

      <div className="relative flex h-full flex-col rounded-[28px] border border-(--range-ring) bg-(--range-soft) p-2.5 shadow-[0_1px_2px_rgba(32,27,75,0.06),0_16px_30px_-18px_rgba(32,27,75,0.4)] transition-[transform,box-shadow] duration-500 ease-out group-hover:-translate-y-1 group-hover:shadow-[0_1px_2px_rgba(32,27,75,0.08),0_26px_40px_-20px_rgba(32,27,75,0.5)]">
        {/* The label tile. */}
        <div className="relative aspect-[4/3] shrink-0 overflow-hidden rounded-[20px] bg-white shadow-[0_1px_2px_rgba(32,27,75,0.06)]">
          <SiteImage
            src={image}
            alt={product.name}
            eager={eager}
            sizes="(min-width: 1280px) 250px, (min-width: 768px) 28vw, 44vw"
            className="h-full w-full scale-[1.05] object-cover transition-transform duration-700 ease-out group-hover:scale-[1.09]"
          />
          {product.isFeatured && (
            <span className="absolute left-3 top-3 inline-flex items-center rounded-full bg-(--range-accent) px-3 py-1.5 text-[10px] font-extrabold uppercase tracking-[0.12em] text-white shadow-md">
              {t("products.featured")}
            </span>
          )}
        </div>

        <div className="flex flex-1 flex-col px-2 pb-0.5 pt-3.5">
          {/* The label artwork carries the name; a screen reader gets it from
              the image's alt text, so the heading is for them only. */}
          <h3 className="sr-only">{product.name}</h3>
          {group && (
            <p className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.18em] text-(--range-text)">
              <span aria-hidden="true" className="h-1.5 w-1.5 shrink-0 rounded-full bg-(--range-accent)" />
              <span className="line-clamp-1">{group}</span>
            </p>
          )}
          {product.shortDescription && (
            <p className="mt-2 line-clamp-2 text-[13.5px] leading-[22px] text-ink/70">{chem(product.shortDescription)}</p>
          )}

          {/* The wrapper's mt-auto pins the chip and button to the bottom. */}
          <div className="mt-auto pt-3.5">
            <p
              className="inline-flex max-w-full items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-xs font-bold text-ink shadow-[0_1px_2px_rgba(32,27,75,0.08)]"
              title={product.packSize}
            >
              <Package size={13} aria-hidden="true" className="shrink-0 text-(--range-accent)" />
              <span className="truncate">{product.packSize}</span>
            </p>
            <span className="mt-3 flex items-center justify-between rounded-full bg-(--range-accent) py-1.5 pl-5 pr-1.5 text-sm font-bold text-white shadow-[0_10px_18px_-8px_var(--range-accent)]">
              {t("products.view")}
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white/20 transition-transform duration-300 group-hover:translate-x-0.5">
                <ArrowRight size={15} aria-hidden="true" />
              </span>
            </span>
          </div>
        </div>
      </div>
    </Link>
  );
}
