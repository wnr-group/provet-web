// The catalogue's Category -> Subcategory -> Child category hierarchy, as pure
// functions.
//
// Every level lives in the one Category table (see prisma/schema.prisma): a
// row with no parentId is a top-level category (a range), a row under one is a
// subcategory, and a row under a subcategory is a child category. The third
// level is optional: products are filed under a subcategory or one of its
// child categories. Everything that has to agree on what that means - the admin API's validation, the public
// catalogue's filters, the product serializers - reads it from here.
//
// Deliberately free of Prisma imports, like lib/search.js, so it stays
// unit-testable.

const { toSlug } = require("./slug");

const MAX_DEPTH = 3;

// Siblings sort by their admin-set position, then by name so rows that share
// a position (a fresh import, say) still come out in a stable, readable order.
function compareCategories(a, b) {
  const byOrder = (a.sortOrder ?? 0) - (b.sortOrder ?? 0);
  return byOrder || String(a.name).localeCompare(String(b.name));
}

// Flat rows (each with parentId and an optional productCount of its own
// products) -> top-level categories, each carrying its sorted `children`,
// and each subcategory carrying its own. A node's productCount is its own
// products plus everything under it, which is what a visitor browsing it will
// actually see.
//
// A row whose parent is missing from the list is surfaced at the top level
// rather than silently dropped, so nothing goes invisible.
function buildCategoryTree(rows) {
  const ids = new Set(rows.map((r) => r.id));
  const childrenOf = new Map();
  const roots = [];

  for (const row of rows) {
    if (row.parentId && ids.has(row.parentId)) {
      if (!childrenOf.has(row.parentId)) childrenOf.set(row.parentId, []);
      childrenOf.get(row.parentId).push(row);
    } else {
      roots.push(row);
    }
  }

  const build = (row) => {
    const children = (childrenOf.get(row.id) || []).sort(compareCategories).map(build);
    const own = row.productCount ?? 0;
    return { ...row, productCount: own + children.reduce((sum, c) => sum + c.productCount, 0), children };
  };

  return roots.sort(compareCategories).map(build);
}

// Every node of a tree, parents before their children.
function flattenCategoryTree(tree) {
  return tree.flatMap((c) => [c, ...flattenCategoryTree(c.children || [])]);
}

// The tree as the browser needs it for menus and filters: names, slugs and
// counts. Descriptions and images stay on the server - every client component
// prop is serialized into the page, and the full tree (each range's and
// product group's banner description) was being sent twice per page.
function navCategoryTree(tree) {
  const node = ({ id, name, slug, productCount, children }) => ({
    id,
    name,
    slug,
    productCount,
    ...(children?.length ? { children: children.map(node) } : {}),
  });
  return tree.map((c) => ({ ...node(c), children: (c.children || []).map(node) }));
}

// Which node a `?category=<slug>` names, at any level. A deeper slug resolves
// to its ancestors too, so the page can show "Poultry > Anticoccidials".
function resolveCategorySlug(tree, slug) {
  if (!slug) return null;
  for (const category of tree) {
    if (category.slug === slug) return { category, subcategory: null, childCategory: null };
    for (const subcategory of category.children) {
      if (subcategory.slug === slug) return { category, subcategory, childCategory: null };
      const childCategory = (subcategory.children || []).find((c) => c.slug === slug);
      if (childCategory) return { category, subcategory, childCategory };
    }
  }
  return null;
}

// Prisma `where` on Product for "everything under this slug": the node's own
// products plus those of everything beneath it. One filter for every level
// means every existing /products?category=<slug> link keeps working unchanged.
function productCategoryWhere(slug) {
  return { category: { OR: [{ slug }, { parent: { slug } }, { parent: { parent: { slug } } }] } };
}

// The same, by id - for the admin product list's category filter.
function productCategoryIdWhere(id) {
  return { OR: [{ categoryId: id }, { category: { parentId: id } }, { category: { parent: { parentId: id } } }] };
}

// A product row (with `category` and, when loaded, `category.parent` and
// `category.parent.parent`) -> the public { category, subcategory,
// childCategory } set. A product still filed directly on a top-level category
// (from before the hierarchy) reports that category alone rather than failing.
const categoryRef = (c) => (c ? { id: c.id, name: c.name, slug: c.slug } : null);

function productTaxonomy(product) {
  const path = [];
  for (let node = product?.category; node && path.length < MAX_DEPTH; node = node.parent) path.unshift(categoryRef(node));
  const [category = null, subcategory = null, childCategory = null] = path;
  return { category, subcategory, childCategory };
}

// A category's URL name. Slugs are unique across the whole table, but child
// categories repeat ("Farm Products" under both Probiotics and Mineral
// Mixtures), so theirs start with the subcategory's: "probiotics-farm-products".
// `parent` is the row it sits under; only a subcategory has a parentId.
function categorySlug(name, parent) {
  return toSlug(parent?.parentId ? `${parent.slug} ${name}` : name);
}

// ---- admin rules --------------------------------------------------------
//
// Each returns an error message for the admin, or null when the change is
// allowed. They take plain facts rather than querying, so the routes gather
// the facts once and the rules stay testable.

// Where a category may sit. Three levels exist, so the parent must be a
// top-level category or a subcategory, and a category being moved takes
// whatever is under it along: `childHeight` is how many levels that is
// (0 none, 1 children, 2 grandchildren). `parent.parent` must be loaded when
// the parent is not top-level.
function parentChangeError({ id, parent, childHeight = 0, productCount = 0, becomingTopLevel = false }) {
  if (parent) {
    if (id && parent.id === id) return "A category cannot be its own parent.";
    if (id && parent.parentId === id) return "A category cannot be moved under one of its own subcategories.";
    if (parent.parent?.parentId) return "Nothing can be placed under a child category.";
    const parentDepth = parent.parentId ? 2 : 1;
    if (parentDepth + 1 + childHeight > MAX_DEPTH) {
      return "This category has subcategories of its own, so it cannot be moved that deep. Move or delete them first.";
    }
  }
  if (becomingTopLevel && productCount > 0) {
    return "Products are filed under subcategories. Move this subcategory's products elsewhere before making it a top-level category.";
  }
  return null;
}

function deleteCategoryError({ childCount = 0, productCount = 0 }) {
  if (childCount > 0) {
    return `This category still has ${childCount} ${childCount === 1 ? "subcategory" : "subcategories"}. Move or delete ${childCount === 1 ? "it" : "them"} first.`;
  }
  if (productCount > 0) {
    return `This category still has ${productCount} ${productCount === 1 ? "product" : "products"}. Move ${productCount === 1 ? "it" : "them"} to another subcategory first.`;
  }
  return null;
}

// Products are filed under a subcategory or a child category, never directly
// on a top-level category.
function productPlacementError(category) {
  if (!category) return "Choose a subcategory for this product.";
  if (!category.parentId) return "Choose a subcategory - products are filed under a subcategory, not directly under a category.";
  return null;
}

// A reorder must name every sibling exactly once; a partial list would leave
// stale positions behind and scramble the order.
function reorderError(ids, siblingIds) {
  const known = new Set(siblingIds);
  if (new Set(ids).size !== ids.length) return "The reorder list contains duplicates.";
  if (ids.length !== siblingIds.length || ids.some((id) => !known.has(id))) {
    return "The reorder list must name every category at that level exactly once.";
  }
  return null;
}

module.exports = {
  MAX_DEPTH,
  compareCategories,
  buildCategoryTree,
  flattenCategoryTree,
  navCategoryTree,
  resolveCategorySlug,
  productCategoryWhere,
  productCategoryIdWhere,
  productTaxonomy,
  categorySlug,
  parentChangeError,
  deleteCategoryError,
  productPlacementError,
  reorderError,
};
