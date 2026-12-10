// Run with `npm test` (node --test). Pure unit tests - no DB, no server.
const test = require("node:test");
const assert = require("node:assert/strict");

const {
  buildCategoryTree,
  resolveCategorySlug,
  productCategoryWhere,
  productCategoryIdWhere,
  productTaxonomy,
  categorySlug,
  parentChangeError,
  deleteCategoryError,
  productPlacementError,
  reorderError,
} = require("./categoryTree");

const rows = [
  { id: "aqua", name: "Aquaculture", slug: "aquaculture", parentId: null, sortOrder: 1, productCount: 0 },
  { id: "poultry", name: "Poultry", slug: "poultry", parentId: null, sortOrder: 0, productCount: 0 },
  { id: "amr", name: "Ammonia Reducers", slug: "ammonia-reducers", parentId: "aqua", sortOrder: 0, productCount: 3 },
  { id: "cox", name: "Anticoccidials", slug: "anticoccidials", parentId: "poultry", sortOrder: 1, productCount: 8 },
  { id: "agp", name: "AGPs", slug: "agps", parentId: "poultry", sortOrder: 0, productCount: 8 },
];

// ---- tree ----

test("buildCategoryTree nests subcategories under their category, in order", () => {
  const tree = buildCategoryTree(rows);
  assert.deepEqual(
    tree.map((c) => c.slug),
    ["poultry", "aquaculture"]
  );
  assert.deepEqual(
    tree[0].children.map((c) => c.slug),
    ["agps", "anticoccidials"]
  );
});

test("a category's product count includes its subcategories'", () => {
  const [poultry, aqua] = buildCategoryTree(rows);
  assert.equal(poultry.productCount, 16);
  assert.equal(aqua.productCount, 3);
});

test("siblings sharing a position fall back to name order", () => {
  const tree = buildCategoryTree([
    { id: "p", name: "P", slug: "p", parentId: null },
    { id: "b", name: "Beta", slug: "b", parentId: "p", sortOrder: 0 },
    { id: "a", name: "Alpha", slug: "a", parentId: "p", sortOrder: 0 },
  ]);
  assert.deepEqual(
    tree[0].children.map((c) => c.name),
    ["Alpha", "Beta"]
  );
});

test("a row whose parent is missing surfaces at the top level instead of vanishing", () => {
  const tree = buildCategoryTree([{ id: "x", name: "Orphan", slug: "x", parentId: "gone" }]);
  assert.equal(tree.length, 1);
  assert.equal(tree[0].slug, "x");
});

// ---- slugs ----

test("resolveCategorySlug finds both levels", () => {
  const tree = buildCategoryTree(rows);
  assert.equal(resolveCategorySlug(tree, "poultry").category.slug, "poultry");
  assert.equal(resolveCategorySlug(tree, "poultry").subcategory, null);

  const sub = resolveCategorySlug(tree, "anticoccidials");
  assert.equal(sub.category.slug, "poultry");
  assert.equal(sub.subcategory.slug, "anticoccidials");

  assert.equal(resolveCategorySlug(tree, "nope"), null);
  assert.equal(resolveCategorySlug(tree, ""), null);
});

test("the product filter matches a slug at either level", () => {
  assert.deepEqual(productCategoryWhere("poultry"), {
    category: { OR: [{ slug: "poultry" }, { parent: { slug: "poultry" } }, { parent: { parent: { slug: "poultry" } } }] },
  });
  assert.deepEqual(productCategoryIdWhere("poultry"), {
    OR: [{ categoryId: "poultry" }, { category: { parentId: "poultry" } }, { category: { parent: { parentId: "poultry" } } }],
  });
});

// ---- products ----

test("productTaxonomy reports category and subcategory for a filed product", () => {
  const product = {
    category: { id: "cox", name: "Anticoccidials", slug: "anticoccidials", parent: { id: "poultry", name: "Poultry", slug: "poultry" } },
  };
  assert.deepEqual(productTaxonomy(product), {
    category: { id: "poultry", name: "Poultry", slug: "poultry" },
    subcategory: { id: "cox", name: "Anticoccidials", slug: "anticoccidials" },
    childCategory: null,
  });
});

test("productTaxonomy reports all three levels for a product in a child category", () => {
  const poultry = { id: "poultry", name: "Poultry", slug: "poultry" };
  const cox = { id: "cox", name: "Anticoccidials", slug: "anticoccidials" };
  const ion = { id: "ion", name: "Ionophores", slug: "ionophores" };
  assert.deepEqual(productTaxonomy({ category: { ...ion, parent: { ...cox, parent: poultry } } }), {
    category: poultry,
    subcategory: cox,
    childCategory: ion,
  });
});

test("productTaxonomy tolerates a product filed on a top-level category or on none", () => {
  const legacy = { category: { id: "p", name: "Poultry", slug: "poultry", parent: null } };
  assert.deepEqual(productTaxonomy(legacy), {
    category: { id: "p", name: "Poultry", slug: "poultry" },
    subcategory: null,
    childCategory: null,
  });
  assert.deepEqual(productTaxonomy({}), { category: null, subcategory: null, childCategory: null });
});

test("products must be filed under a subcategory", () => {
  assert.ok(productPlacementError(null));
  assert.ok(productPlacementError({ id: "poultry", parentId: null }));
  assert.equal(productPlacementError({ id: "cox", parentId: "poultry" }), null);
});

// ---- admin rules ----

const range = { id: "poultry", parentId: null };
const group = { id: "cox", parentId: "poultry", parent: range };
const child = { id: "ion", parentId: "cox", parent: group };

test("a category can sit under a range or a subcategory, but no deeper", () => {
  assert.equal(parentChangeError({ id: "x", parent: range }), null);
  assert.equal(parentChangeError({ id: "x", parent: group }), null);
  assert.ok(parentChangeError({ id: "x", parent: child }));
});

test("a category cannot be placed under itself or its own subcategory", () => {
  assert.ok(parentChangeError({ id: "poultry", parent: range }));
  assert.ok(parentChangeError({ id: "poultry", parent: group, childHeight: 1 }));
});

test("moving a category cannot push what is under it past the third level", () => {
  const aqua = { id: "aqua", parentId: null };
  assert.equal(parentChangeError({ id: "poultry2", parent: aqua, childHeight: 1 }), null);
  assert.ok(parentChangeError({ id: "poultry2", parent: aqua, childHeight: 2 }));
  assert.ok(parentChangeError({ id: "poultry2", parent: group, childHeight: 1 }));
});

test("a subcategory holding products cannot be promoted to the top level", () => {
  assert.ok(parentChangeError({ id: "cox", parent: null, becomingTopLevel: true, productCount: 8 }));
  assert.equal(parentChangeError({ id: "cox", parent: null, becomingTopLevel: true, productCount: 0 }), null);
});

test("delete is blocked while a category still holds subcategories or products", () => {
  assert.match(deleteCategoryError({ childCount: 1 }), /1 subcategory/);
  assert.match(deleteCategoryError({ childCount: 3 }), /3 subcategories/);
  assert.match(deleteCategoryError({ productCount: 2 }), /2 products/);
  assert.equal(deleteCategoryError({}), null);
});

test("a reorder must name every sibling exactly once", () => {
  assert.equal(reorderError(["b", "a"], ["a", "b"]), null);
  assert.ok(reorderError(["a"], ["a", "b"]));
  assert.ok(reorderError(["a", "a"], ["a", "b"]));
  assert.ok(reorderError(["a", "c"], ["a", "b"]));
});

test("child categories nest under their subcategory and count towards it", () => {
  const tree = buildCategoryTree([
    ...rows,
    { id: "ion", name: "Ionophores", slug: "ionophores", parentId: "cox", sortOrder: 0, productCount: 2 },
  ]);
  const [poultry] = tree;
  const cox = poultry.children.find((c) => c.id === "cox");
  assert.deepEqual(cox.children.map((c) => c.slug), ["ionophores"]);
  assert.equal(cox.productCount, 10);
  assert.equal(poultry.productCount, 18);

  const found = resolveCategorySlug(tree, "ionophores");
  assert.equal(found.category.slug, "poultry");
  assert.equal(found.subcategory.slug, "anticoccidials");
  assert.equal(found.childCategory.slug, "ionophores");
});

test("the same child category name gets its own URL under each subcategory", () => {
  const probiotics = { slug: "probiotics", parentId: "avinova" };
  const minerals = { slug: "mineral-mixtures", parentId: "avinova" };
  assert.equal(categorySlug("Farm Products", probiotics), "probiotics-farm-products");
  assert.equal(categorySlug("Farm Products", minerals), "mineral-mixtures-farm-products");
  // Ranges and subcategories keep their plain names.
  assert.equal(categorySlug("Probiotics", { slug: "avinova", parentId: null }), "probiotics");
  assert.equal(categorySlug("Avinova", null), "avinova");
});

test("the nav tree keeps names, slugs and counts, and drops descriptions and images", () => {
  const { navCategoryTree } = require("./categoryTree");
  const nav = navCategoryTree([
    { id: "r", name: "Avinova", slug: "avinova", productCount: 3, description: "long", image: "x.jpg", children: [
      { id: "s", name: "AGPs", slug: "agps", productCount: 3, description: "long", image: "y.jpg", parentId: "r" },
    ] },
  ]);
  assert.deepEqual(nav, [
    { id: "r", name: "Avinova", slug: "avinova", productCount: 3, children: [{ id: "s", name: "AGPs", slug: "agps", productCount: 3 }] },
  ]);
});
