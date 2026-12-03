import CatalogueCard from "@/components/catalogue/CatalogueCard";
import { categoryTheme, rangeThemeVars } from "@/lib/categoryTheme";

// The homepage's featured products use the same card as the catalogue
// (components/catalogue/CatalogueCard). The catalogue page sets the range's
// colours once for its whole grid; here the cards come from different ranges,
// so each sets its own.
export default function ProductCard({ product }) {
  return (
    <div className="h-full w-full" style={rangeThemeVars(categoryTheme(product.category))}>
      <CatalogueCard product={product} />
    </div>
  );
}
