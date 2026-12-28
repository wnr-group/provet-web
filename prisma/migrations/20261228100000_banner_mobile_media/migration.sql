-- Phone versions of a banner's photo and video (portrait). Empty means phones
-- are shown the wide ones.
-- AddColumn
ALTER TABLE "Banner" ADD COLUMN IF NOT EXISTS "imageMobile" TEXT,
ADD COLUMN IF NOT EXISTS "videoMobile" TEXT;
