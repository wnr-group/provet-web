const prisma = require("../../../../lib/prisma");
const { requireAdmin } = require("../../../../lib/requireAdmin");
const { APPLICATION_WHERE, serializeApplication } = require("../../../../lib/jobApplications");

// GET /api/admin/applications?search=&page=&limit= - job applications from the
// Careers page, newest first. `search` matches name, email, phone, position and
// the details.
export async function GET(request) {
  const session = await requireAdmin();
  if (!session) return Response.json({ error: "Not authenticated" }, { status: 401 });

  const searchParams = request.nextUrl.searchParams;
  const page = Math.max(parseInt(searchParams.get("page"), 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(searchParams.get("limit"), 10) || 20, 1), 100);
  const search = (searchParams.get("search") || "").trim().slice(0, 100);

  const where = {
    ...APPLICATION_WHERE,
    ...(search
      ? {
          OR: ["name", "email", "phone", "subject", "message"].map((field) => ({
            [field]: { contains: search, mode: "insensitive" },
          })),
        }
      : {}),
  };

  const [rows, total] = await Promise.all([
    prisma.enquiry.findMany({ where, orderBy: { createdAt: "desc" }, skip: (page - 1) * limit, take: limit }),
    prisma.enquiry.count({ where }),
  ]);

  // Read separately, so the list still works if the resume table's migration
  // has not been applied yet.
  const resumes = await prisma.jobResume
    .findMany({ where: { enquiryId: { in: rows.map((r) => r.id) } }, select: { enquiryId: true, filename: true } })
    .catch((error) => {
      console.error("Could not read resumes:", error?.message || error);
      return [];
    });
  const byEnquiry = new Map(resumes.map((r) => [r.enquiryId, r]));

  return Response.json({ items: rows.map((r) => serializeApplication(r, byEnquiry.get(r.id))), total, page, limit });
}
