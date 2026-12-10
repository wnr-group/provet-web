-- Resumes sent with job applications, so the admin can download them. The
-- application itself stays an Enquiry row; this holds only its file.
CREATE TABLE "JobResume" (
    "id" TEXT NOT NULL,
    "enquiryId" TEXT NOT NULL,
    "filename" TEXT NOT NULL,
    "contentType" TEXT NOT NULL,
    "data" BYTEA NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "JobResume_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "JobResume_enquiryId_key" ON "JobResume"("enquiryId");

ALTER TABLE "JobResume" ADD CONSTRAINT "JobResume_enquiryId_fkey"
  FOREIGN KEY ("enquiryId") REFERENCES "Enquiry"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- A CV is personal data: closed to Supabase's public API, like every other
-- table (see 20261119100000_admin_auth_and_rls).
ALTER TABLE "JobResume" ENABLE ROW LEVEL SECURITY;
