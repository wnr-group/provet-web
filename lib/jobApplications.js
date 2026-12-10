// A job application is stored as an Enquiry whose subject carries this prefix
// (written by app/api/applications, read by Admin > Job Applications).
const SUBJECT_PREFIX = "Job application: ";

const applicationSubject = (position) => `${SUBJECT_PREFIX}${position}`;

// Prisma `where` for the enquiries that are job applications.
const APPLICATION_WHERE = { subject: { startsWith: SUBJECT_PREFIX } };

// `resume` is { filename } when the file was saved, else null.
function serializeApplication(enquiry, resume = null) {
  const { id, name, email, phone, subject, message, status, createdAt } = enquiry;
  return {
    id,
    name,
    email,
    phone,
    position: subject.slice(SUBJECT_PREFIX.length),
    message,
    status,
    createdAt,
    resume: resume ? { filename: resume.filename } : null,
  };
}

module.exports = { APPLICATION_WHERE, applicationSubject, serializeApplication };
