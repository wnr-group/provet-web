import PageBanner from "@/components/ui/PageBanner";
import ExportReach from "@/components/home/ExportReach";
import ExportIntro from "@/components/home/ExportIntro";
import CtaBanner from "@/components/home/CtaBanner";
import { getContentSections } from "@/lib/data";
import { withHomeDefaults } from "@/lib/homeContent";
import { withExportDefaults } from "@/lib/exportContent";
import { parseHeadedItems } from "@/lib/contentFormat";
import { getSiteText } from "@/lib/getSiteText";

// Rendered per request: everything here comes from Admin > Website Content >
// Export (the banner and the regions), so edits show without a rebuild. The
// closing call to action is the homepage's.
export const dynamic = "force-dynamic";

export async function generateMetadata() {
  const t = await getSiteText();
  return { title: t("seo.exportTitle"), description: t("seo.exportDescription") };
}

export default async function ExportPage() {
  const t = await getSiteText();
  const [exportContent, homeContent] = await Promise.all([getContentSections("export"), getContentSections("home")]);
  const blocks = withExportDefaults(exportContent);
  const hero = blocks.find((b) => b.key === "hero");
  const regions = blocks.find((b) => b.key === "regions");
  const intro = blocks.find((b) => b.key === "intro");
  const highlights = blocks.find((b) => b.key === "highlights");
  const countryCount = new Set(
    parseHeadedItems(regions.body).flatMap((r) => r.text.split(/[,;]/).map((c) => c.trim().toLowerCase()).filter(Boolean))
  ).size;
  const cta = withHomeDefaults(homeContent).find((b) => b.key === "cta");

  return (
    <>
      <PageBanner
        variant="immersive"
        eyebrow={t("export.eyebrow")}
        title={hero.title || t("export.title")}
        description={hero.body || undefined}
        image={hero.image || undefined}
        chip={countryCount ? { value: String(countryCount), label: countryCount === 1 ? t("export.country") : t("export.countries") } : undefined}
      />
      <ExportIntro
        {...(intro.isVisible === false ? {} : { title: intro.title, body: intro.body, image: intro.image })}
        highlights={highlights.isVisible === false ? [] : parseHeadedItems(highlights.body)}
      />
      {regions.isVisible !== false && (
        <ExportReach
          regions={parseHeadedItems(regions.body)}
          title={regions.title || undefined}
        />
      )}
      {cta && cta.isVisible !== false && <CtaBanner title={cta.title || undefined} body={cta.body} />}
    </>
  );
}
