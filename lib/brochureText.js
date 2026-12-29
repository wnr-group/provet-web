// The product brochures' wording, typed out in content/brochures/<range>/<slug>.txt
// in the markup of lib/richText.js. scripts/import-brochures.js copies it into
// the products; the website reads it from the database.

const fs = require("node:fs");
const path = require("node:path");
const { parseInline, parseBrochure, namePattern, boldName } = require("./richText");

const DIR = path.join(process.cwd(), "content", "brochures");
const RANGES = ["avinova", "blunova"];

// Which part of the product page a brochure section fills, by its heading.
// A section that matches none of these is not shown.
const PARTS = [
  ["description", /^(description|product description|what is)/i],
  ["composition", /^(composition|chemical composition|active ingredients|typical analysis|functions of)/i],
  [
    "dosage",
    /^(recommend(?!ed for)|usage|dosage|mode of administration|method of|application|directions|mixing|water medication|precaution|caution|note\b|special recommend|contraindication|indications & recommended)/i,
  ],
  ["withdrawal", /^withdrawal/i],
  ["pack", /^(pack|presentation)/i],
  ["uses", /features|benefits|advantages/i],
  ["indications", /^indications/i],
];

// The brochure's opening sentences, for one with no "Description" heading.
// Shorter lines above the first heading are cover taglines.
const isSentence = ({ type, text }) =>
  type === "paragraph" && text.length >= 90 && /[.a-z)]\*{0,3}$/.test(text) && !/•| \| /.test(text) && !/^\*\*[^*]+\*\*$/.test(text);

const plain = (text) =>
  parseInline(text)
    .map(function flat(node) {
      return typeof node === "string" ? node : node.children.map(flat).join("");
    })
    .join("");

// A section as one line of text, for the key details tiles.
function asLine(blocks) {
  const lines = blocks.flatMap((block) => {
    if (block.type === "paragraph") return [block.text];
    if (block.type === "list") return block.items.map((item) => item.text);
    if (block.type === "pairs") {
      return block.items.map(({ label, value }) => `${label}${/^[:-]/.test(value) ? " " : ": "}${value}`);
    }
    return [];
  });
  return lines.map(plain).join("; ");
}

/**
 * The brochure shared out over the product page: { description, composition,
 * uses, dosage } as blocks and { pack, withdrawal } as text. A part the
 * brochure says nothing about is left out.
 */
function brochureParts(blocks) {
  const found = {};
  const opening = [];
  let key = null;
  for (const block of blocks) {
    if (block.type === "heading") key = PARTS.find(([, pattern]) => pattern.test(block.text))?.[0] || "other";
    if (!key) opening.push(block);
    else (found[key] ||= []).push(block);
  }
  const body = (list = []) => list.filter((block) => block.type !== "heading");

  const parts = {};
  // The description is always the brochure's own wording: its "Description",
  // else its opening sentences, else its title lines, else (a brochure with
  // none of these) its mode of action.
  const sentences = opening.filter(isSentence);
  const titles = opening.filter((block) => block.type === "paragraph" && !block.text.replace(/\*+$/, "").endsWith(":"));
  const action = blocks.findIndex((block) => block.type === "heading" && /^mode of action/i.test(block.text));
  const description = [body(found.description), sentences, titles, action < 0 ? [] : blocks.slice(action + 1, action + 2)].find(
    (list) => list.length
  );
  if (description) parts.description = description;

  // A lone "Composition" heading would only repeat the tab's own name.
  const composition = found.composition || [];
  const lone = composition.filter((block) => block.type === "heading").length === 1;
  if (composition.length) parts.composition = lone && /^composition\W*$/i.test(composition[0].text) ? body(composition) : composition;

  // Indications stand in only where there are no features or benefits.
  const uses = found.uses || found.indications;
  if (uses) parts.uses = uses;
  if (found.dosage) parts.dosage = found.dosage;
  for (const name of ["pack", "withdrawal"]) {
    const text = asLine(body(found[name]));
    if (text) parts[name] = text;
  }
  return parts;
}

/** A product's brochure blocks, or null when it has no brochure. */
function brochureFor(slug) {
  if (!/^[a-z0-9-]+$/.test(slug)) return null;
  for (const range of RANGES) {
    try {
      return parseBrochure(fs.readFileSync(path.join(DIR, range, `${slug}.txt`), "utf8"));
    } catch (err) {
      if (err.code !== "ENOENT") throw err;
    }
  }
  return null;
}

/** The product slugs that have a brochure, in one range or in all of them. */
function brochureSlugs(range) {
  return (range ? [range] : RANGES).flatMap((name) => fs.readdirSync(path.join(DIR, name))).map((file) => file.replace(/\.txt$/, ""));
}

module.exports = { parseInline, parseBrochure, brochureParts, namePattern, boldName, brochureFor, brochureSlugs };
