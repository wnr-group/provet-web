const { z } = require("zod");
const prisma = require("../../../../lib/prisma");
const { requireAdmin } = require("../../../../lib/requireAdmin");
const { cleanSiteText } = require("../../../../lib/siteText");

// The changed wording is one ContentBlock row, its values in `config`. It has
// no title or body, so site search never lists it.
const WHERE = { page_key: { page: "site-text", key: "values" } };
const putSchema = z.object({ values: z.record(z.string(), z.string()) });

export async function GET() {
  if (!(await requireAdmin())) return Response.json({ error: "Not authenticated" }, { status: 401 });
  const row = await prisma.contentBlock.findUnique({ where: WHERE });
  return Response.json({ values: JSON.parse(row?.config || "{}") });
}

export async function PUT(request) {
  if (!(await requireAdmin())) return Response.json({ error: "Not authenticated" }, { status: 401 });
  const parsed = putSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Invalid input" }, { status: 400 });

  const values = cleanSiteText(parsed.data.values);
  const config = JSON.stringify(values);
  await prisma.contentBlock.upsert({
    where: WHERE,
    create: { page: "site-text", key: "values", config },
    update: { config },
  });
  return Response.json({ values });
}
