// What the Products pages show for each range before Admin > Website Content >
// Products changes anything - so the boxes there are filled in, not empty.
// The same order of preference as app/(public)/products/page.js: the homepage's
// Solutions by Species photo, else the category's.
export function productOriginals(categories = [], speciesRanges = []) {
  const originals = {};
  const photos = [];
  for (const range of categories.filter((c) => !c.parentId)) {
    const photo = speciesRanges.find((r) => r.slug === range.slug)?.image || range.image || "";
    if (photo) photos.push(photo);
    originals[`images.tile.${range.slug}`] = photo;
    originals[`images.banner.${range.slug}`] = photo;
    originals[`range.${range.slug}.title`] = range.name;
    originals[`range.${range.slug}.description`] = range.description || "";
  }
  originals["images.productsBanner"] = photos[0] || "";
  originals["images.productsBanner2"] = photos[1] || "";
  return originals;
}
