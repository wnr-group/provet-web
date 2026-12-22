import PageBanner from "@/components/ui/PageBanner";
import ExportReach from "@/components/home/ExportReach";
import { ExportIntro, ExportPartners, ExportPresence, ExportSegments, ExportStrengths } from "@/components/home/ExportSections";
import CtaBanner from "@/components/home/CtaBanner";
import { getContentSections } from "@/lib/data";
import { withExportDefaults } from "@/lib/exportContent";
import { parseHeadedItems } from "@/lib/contentFormat";
import { getSiteText } from "@/lib/getSiteText";

// Rendered per request: everything here comes from Admin > Website Content >
// Export, so edits show without a rebuild.
export const dynamic = "force-dynamic";

export async function generateMetadata() {
  const t = await getSiteText();
  return { title: t("seo.exportTitle"), description: t("seo.exportDescription") };
}

export default async function ExportPage() {
  const t = await getSiteText();
  const blocks = withExportDefaults(await getContentSections("export"));
  // A block switched off in the admin is left out.
  const shown = (key) => blocks.find((b) => b.key === key && b.isVisible !== false);
  const hero = blocks.find((b) => b.key === "hero");
  const regions = blocks.find((b) => b.key === "regions");
  const connect = shown("connect");
  // The one country figure the page shows: the "Countries" row under Our Global
  // Reach in the admin, not a count of the names on the map.
  const reach = blocks.find((b) => b.key === "reach");
  const countryFigure = parseHeadedItems(reach.body).find((s) => /countr/i.test(s.text))?.heading || "12+";

  return (
    <>
      <PageBanner
        variant="immersive"
        eyebrow={t("export.eyebrow")}
        title={hero.title || t("export.title")}
        description={hero.body || undefined}
        image={hero.image || undefined}
        chip={{ value: countryFigure, label: t("export.countries") }}
      />
      <ExportIntro eyebrow={t("export.eyebrow")} block={shown("intro")} />
      <ExportPresence eyebrow={t("export.presenceEyebrow")} presence={shown("presence")} reach={shown("reach")} />
      {regions.isVisible !== false && (
        <ExportReach
          regions={parseHeadedItems(regions.body)}
          title={regions.title || undefined}
          countryFigure={countryFigure}
        />
      )}
      <ExportStrengths eyebrow={t("export.strengthsEyebrow")} block={shown("highlights")} />
      <ExportSegments eyebrow={t("export.segmentsEyebrow")} block={shown("segments")} />
      <ExportPartners eyebrow={t("export.partnersEyebrow")} block={shown("partners")} />
      {connect && (
        <CtaBanner
          eyebrow={t("export.connectEyebrow")}
          title={connect.title}
          body={connect.body}
          buttonLabel={t("export.connectButton")}
        />
      )}
    </>
  );
}
