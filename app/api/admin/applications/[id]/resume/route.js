const prisma = require("../../../../../../lib/prisma");
const { requireAdmin } = require("../../../../../../lib/requireAdmin");

// GET /api/admin/applications/:id/resume - downloads the applicant's resume.
export async function GET(request, { params }) {
  const session = await requireAdmin();
  if (!session) return Response.json({ error: "Not authenticated" }, { status: 401 });

  const { id } = await params;
  const resume = await prisma.jobResume.findUnique({ where: { enquiryId: id } });
  if (!resume) return Response.json({ error: "Resume not found" }, { status: 404 });

  // An uploaded file: always downloaded, never rendered or cached. The name was
  // reduced to plain characters when it came in (app/api/applications).
  return new Response(resume.data, {
    headers: {
      "Content-Type": resume.contentType,
      "Content-Disposition": `attachment; filename="${resume.filename}"`,
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "private, no-store",
    },
  });
}
