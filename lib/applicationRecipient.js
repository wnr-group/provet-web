const { parseSectionConfig } = require("./sectionTypes");

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Every job application goes here, whether or not an HR address is set.
const APPLICATIONS_EMAIL = "info@provet.in";

// The HR address job applications are also emailed to, as the admin set it: the "Send
// applications to" box on the Careers page's job-posters section (Admin >
// Website Content > Careers). Read from the database on the server for every
// application - never taken from the form - so a visitor cannot redirect it.
// Null when none is set (or it is not a valid address), which leaves HR_EMAIL.
async function getApplicationRecipient(prisma) {
  const blocks = await prisma.contentBlock.findMany({
    where: { page: "careers", type: "imageCards" },
    orderBy: { order: "asc" },
    select: { config: true },
  });
  for (const block of blocks) {
    const config = parseSectionConfig("imageCards", block.config);
    const email = typeof config.applyEmail === "string" ? config.applyEmail.trim() : "";
    if (config.imageStyle === "poster" && EMAIL_RE.test(email)) return email;
  }
  return null;
}

// Everyone an application is emailed to: info@provet.in, and HR - the admin's
// address, else HR_EMAIL. Just the first while neither is set, and never the
// same mailbox twice.
function applicationRecipients(adminEmail) {
  const hr = String(adminEmail || process.env.HR_EMAIL || "").trim();
  if (!EMAIL_RE.test(hr) || hr.toLowerCase() === APPLICATIONS_EMAIL) return [APPLICATIONS_EMAIL];
  return [APPLICATIONS_EMAIL, hr];
}

module.exports = { getApplicationRecipient, applicationRecipients };
