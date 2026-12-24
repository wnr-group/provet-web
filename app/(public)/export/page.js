import PageBanner from "@/components/ui/PageBanner";
import ExportReach from "@/components/home/ExportReach";
import { ExportOverview, ExportPartner, ExportSpecies, ExportWhy } from "@/components/home/ExportSections";
import CtaBanner from "@/components/home/CtaBanner";
import { getContentSections } from "@/lib/data";
import { withExportDefaults } from "@/lib/exportContent";
import { parseHeadedItems } from "@/lib/contentFormat";
import { getSiteText } from "@/lib/getSiteText";

const paragraphs = (body) => String(body || "").split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);

function introduction(block) {
  const [lead, ...rest] = paragraphs(block.body);
  // With three or more paragraphs, the last is the sign-off shown on the photo.
  const closing = rest.length > 1 ? rest.pop() : "";
  return { title: block.title, photo: block.image, lead, rest, closing };
}

function partnership(block) {
  const parts = paragraphs(block.body);
  const isList = (p) => p.startsWith("- ");
  const names = parts.filter(isList).flatMap((p) => p.split("\n")).map((l) => l.replace(/^-\s*/, "").trim()).filter(Boolean);
  const listAt = parts.findIndex(isList);
  const before = listAt < 0 ? parts : parts.slice(0, listAt);
  const after = listAt < 0 ? [] : parts.slice(listAt).filter((p) => !isList(p));
  // A short line ending in a colon introduces the list.
  const label = before.at(-1)?.endsWith(":") ? before.pop().replace(/:$/, "") : "";
  return { title: block.title, before, label, names, after };
}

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

  const intro = shown("intro");
  const presence = shown("presence");
  const strengths = shown("highlights");
  const segments = shown("segments");
  const partners = shown("partners");
  const stats = shown("reach") ? parseHeadedItems(reach.body) : [];

  return (
    <>
      <PageBanner
        variant="immersive"
        clearPhoto
        eyebrow={t("export.eyebrow")}
        title={hero.title || t("export.title")}
        description={hero.body || undefined}
        image={hero.image || undefined}
        chip={{ value: countryFigure, label: t("export.countries") }}
      />
      <ExportOverview eyebrow={t("export.eyebrow")} moreLabel={t("export.readStory")} stats={stats} {...(intro ? introduction(intro) : { rest: [] })} />
      {regions.isVisible !== false && (
        <ExportReach
          regions={parseHeadedItems(regions.body)}
          title={regions.title || undefined}
          countryFigure={countryFigure}
        />
      )}
      {segments && (
        <ExportSpecies
          eyebrow={t("export.segmentsEyebrow")}
          title={segments.title}
          items={parseHeadedItems(segments.body).map((i) => ({ ...i, photo: segments.config?.gallery?.[i.heading]?.[0] || "" }))}
        />
      )}
      <ExportWhy
        moreLabel={t("export.readMore")}
        presence={presence && { eyebrow: t("export.presenceEyebrow"), title: presence.title, photo: presence.image, paragraphs: paragraphs(presence.body) }}
        strengths={strengths && { eyebrow: t("export.strengthsEyebrow"), title: strengths.title, items: parseHeadedItems(strengths.body) }}
      />
      <ExportPartner partners={partners && { eyebrow: t("export.partnersEyebrow"), ...partnership(partners) }} />
      {connect && (
        <CtaBanner
          eyebrow={t("export.connectEyebrow")}
          title={connect.title}
          body={connect.body}
          buttonLabel={t("export.connectButton")}
          email="info@provet.in"
        />
      )}
    </>
  );
}
