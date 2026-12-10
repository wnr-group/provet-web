const prisma = require("../../../../lib/prisma");
const { requireAdmin } = require("../../../../lib/requireAdmin");
const { toSlug } = require("../../../../lib/slug");
const { serializeProductDetail } = require("../../../../lib/serializers");
const { productSchema, toDbData, uniqueConflictMessage } = require("../../../../lib/productSchema");
const { productCategoryIdWhere, productPlacementError } = require("../../../../lib/categoryTree");

// GET /api/admin/products?page=&limit=&search=&category= - all products, active
// + inactive. `category` is an id at any level, and lists everything under it
// as well.
export async function GET(request) {
  const session = await requireAdmin();
  if (!session) return Response.json({ error: "Not authenticated" }, { status: 401 });

  const searchParams = request.nextUrl.searchParams;
  const page = Math.max(parseInt(searchParams.get("page"), 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(searchParams.get("limit"), 10) || 20, 1), 100);
  const search = searchParams.get("search");
  const category = searchParams.get("category");

  const where = {};
  if (search) {
    // Case-insensitive: on Postgres a bare `contains` is case-sensitive, and
    // product names are stored in capitals (see lib/search.js).
    where.OR = [
      { name: { contains: search, mode: "insensitive" } },
      { sku: { contains: search, mode: "insensitive" } },
    ];
  }
  if (category) {
    if (where.OR) {
      where.AND = [{ OR: where.OR }, productCategoryIdWhere(category)];
      delete where.OR;
    } else {
      Object.assign(where, productCategoryIdWhere(category));
    }
  }

  const [items, total] = await Promise.all([
    prisma.product.findMany({
      where,
      include: { category: { include: { parent: { include: { parent: true } } } } },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.product.count({ where }),
  ]);

  return Response.json({ items: items.map(serializeProductDetail), total, page, limit });
}

// POST /api/admin/products
export async function POST(request) {
  const session = await requireAdmin();
  if (!session) return Response.json({ error: "Not authenticated" }, { status: 401 });

  const body = await request.json().catch(() => null);
  const parsed = productSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: parsed.error.issues[0]?.message || "Invalid input" }, { status: 400 });
  }

  const category = await prisma.category.findUnique({ where: { id: parsed.data.categoryId } });
  const placementError = productPlacementError(category);
  if (placementError) return Response.json({ error: placementError }, { status: 400 });

  const slug = parsed.data.slug ? toSlug(parsed.data.slug) : toSlug(parsed.data.name);
  const data = toDbData({ ...parsed.data, slug });

  try {
    const product = await prisma.product.create({ data, include: { category: { include: { parent: { include: { parent: true } } } } } });
    return Response.json(serializeProductDetail(product), { status: 201 });
  } catch (err) {
    // A duplicate SKU or name reads as a message the admin can act on
    // rather than a bare 500.
    const conflict = uniqueConflictMessage(err);
    if (conflict) return Response.json({ error: conflict }, { status: 409 });
    throw err;
  }
}
