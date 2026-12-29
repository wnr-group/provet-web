// Copies the brochure wording in content/brochures into the products, so
// it can be edited in Admin > Products. Run once, after this code is deployed:
// an older site shows the formatting marks as they are.
//
//   node scripts/import-brochures.js                    show what would change
//   node scripts/import-brochures.js --apply            back up, then write
//   node scripts/import-brochures.js blunova [--apply]  one range only
//   node scripts/import-brochures.js --restore <file>   put a backup back
//
// Only the fields a brochure says something about are written. Because a second
// run would replace edits made in the admin, --apply refuses a range that was
// imported before (it has a backup), unless --force is given.
require("dotenv").config();
const fs = require("node:fs");
const prisma = require("../lib/prisma");
const { brochureFor, brochureParts, brochureSlugs } = require("../lib/brochureText");
const { toSource } = require("../lib/richText");

const COLUMNS = ["shortDescription", "composition", "uses", "dosage", "packSize", "specifications"];
const BACKUP = /^brochure-import-backup-.*\.json$/;
const RANGES = ["avinova", "blunova"];

function changesFor(product) {
  const blocks = brochureFor(product.slug);
  if (!blocks) return null;
  const parts = brochureParts(blocks);
  const next = {};
  if (parts.description) next.shortDescription = toSource(parts.description);
  for (const key of ["composition", "uses", "dosage"]) if (parts[key]) next[key] = toSource(parts[key]);
  if (parts.pack) next.packSize = parts.pack;
  if (parts.withdrawal) {
    const specs = JSON.parse(product.specifications || "{}");
    next.specifications = JSON.stringify({ ...specs, withdrawalPeriod: parts.withdrawal });
  }
  return Object.fromEntries(Object.entries(next).filter(([key, value]) => value !== product[key]));
}

const select = Object.fromEntries(["id", "slug", ...COLUMNS].map((key) => [key, true]));

// All or nothing. A remote database takes longer than Prisma's 5 seconds.
const writeAll = (rows) =>
  prisma.$transaction(
    async (tx) => {
      for (const { id, data } of rows) await tx.product.update({ where: { id }, data });
    },
    { timeout: 120000 }
  );

async function main() {
  const args = process.argv.slice(2);
  const restore = args[args.indexOf("--restore") + 1];
  if (args.includes("--restore")) {
    const saved = JSON.parse(fs.readFileSync(restore, "utf8"));
    await writeAll(saved.map(({ id, slug, ...data }) => ({ id, data })));
    console.log(`Restored ${saved.length} products from ${restore}.`);
    return;
  }

  const range = RANGES.find((name) => args.includes(name));
  const wanted = new Set(brochureSlugs(range));
  const products = await prisma.product.findMany({ select, orderBy: { slug: "asc" } });
  const updates = products
    .filter((product) => wanted.has(product.slug))
    .map((product) => ({ product, data: changesFor(product) }))
    .filter(({ data }) => data && Object.keys(data).length);
  for (const { product, data } of updates) console.log(`${product.slug}: ${Object.keys(data).join(", ")}`);
  console.log(`${updates.length} of ${products.length} products would change.`);
  if (!args.includes("--apply")) return;

  const imported = fs
    .readdirSync(".")
    .filter((file) => BACKUP.test(file))
    .flatMap((file) => JSON.parse(fs.readFileSync(file, "utf8")));
  if (!args.includes("--force") && imported.some(({ slug }) => wanted.has(slug))) {
    throw new Error("Already imported (a backup exists). Running again would replace admin edits; add --force to do it anyway.");
  }
  if (!updates.length) return;
  const file = `brochure-import-backup-${new Date().toISOString().replace(/[:.]/g, "-")}.json`;
  fs.writeFileSync(file, JSON.stringify(updates.map(({ product }) => product), null, 2));
  try {
    await writeAll(updates.map(({ product, data }) => ({ id: product.id, data })));
  } catch (err) {
    fs.unlinkSync(file); // nothing was written, so this is not a past import
    throw err;
  }
  console.log(`Updated ${updates.length} products. The old values are in ${file}.`);
}

main()
  .catch((err) => {
    console.error(err.message);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
