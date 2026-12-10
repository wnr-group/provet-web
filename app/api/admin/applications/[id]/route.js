const prisma = require("../../../../../lib/prisma");
const { requireAdmin } = require("../../../../../lib/requireAdmin");
const { APPLICATION_WHERE } = require("../../../../../lib/jobApplications");

// DELETE /api/admin/applications/:id - removes the application and, through the
// cascade, its resume. Only job applications: ordinary enquiries are not
// deletable from here.
export async function DELETE(request, { params }) {
  const session = await requireAdmin();
  if (!session) return Response.json({ error: "Not authenticated" }, { status: 401 });

  const { id } = await params;
  const { count } = await prisma.enquiry.deleteMany({ where: { id, ...APPLICATION_WHERE } });
  if (!count) return Response.json({ error: "Application not found" }, { status: 404 });
  return Response.json({ success: true });
}
