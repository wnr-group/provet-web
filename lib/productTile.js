// The picture for a product with no label artwork or packshot: its name, and its
// group beneath, set like the other label wordmarks (a square white tile). It is
// an inline SVG, so it works anywhere an image address does.
const escapeXml = (s) =>
  String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

// The group name on at most two lines, broken between words.
function twoLines(text, max = 30) {
  if (text.length <= max) return [text];
  const words = text.split(" ");
  let first = words.shift();
  while (words.length && `${first} ${words[0]}`.length <= max) first += ` ${words.shift()}`;
  return [first, words.join(" ")].filter(Boolean);
}

export function productTile(product) {
  const name = String(product?.name || "").toUpperCase();
  const group = product?.subcategory?.name || product?.category?.name || "";
  // Long names are squeezed to stay inside the tile.
  const fit = name.length > 11 ? ' textLength="680" lengthAdjust="spacingAndGlyphs"' : "";
  const lines = group
    ? twoLines(group).map((line, i) => `<text x="400" y="${486 + i * 52}" font-size="42" fill="#111">${escapeXml(line)}</text>`)
    : [];
  const svg =
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 800" width="800" height="800">' +
    '<rect width="800" height="800" fill="#fff"/>' +
    '<g font-family="\'Arial Narrow\', \'Roboto Condensed\', Arial, sans-serif" font-weight="700" text-anchor="middle">' +
    `<text x="400" y="400" font-size="96" fill="#0b5a85"${fit}>${escapeXml(name)}</text>` +
    lines.join("") +
    "</g></svg>";
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}
