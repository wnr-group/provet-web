import CatalogueCard from "@/components/catalogue/CatalogueCard";

// The homepage's featured products use the same card as the catalogue
// (components/catalogue/CatalogueCard), stretched to fill its slot.
export default function ProductCard({ product }) {
  return (
    <div className="h-full w-full">
      <CatalogueCard product={product} />
    </div>
  );
}
