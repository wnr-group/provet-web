import SectionHeading from "@/components/ui/SectionHeading";
import Reveal from "@/components/motion/Reveal";
import ExportMap from "@/components/home/ExportMap";
import { buildExportMap } from "@/lib/worldMap";
import { countryKey } from "@/lib/countries";
import { getSiteText } from "@/lib/getSiteText";

// The "export" Website Content block: the regions and countries Provet
// distributes to, drawn as a world map. Each row of the block is "Region:
// Country, Country, ..." (see lib/homeContent.js). The headline figures are
// counted from the rows, so the admin never has to keep a total in step with
// the lists.
function countries(text) {
  return String(text || "")
    .split(/[,;]/)
    .map((c) => c.trim())
    .filter(Boolean);
}

export default async function ExportReach({ regions, title }) {
  const t = await getSiteText();
  const rows = (regions || [])
    .map((r) => ({ name: r.heading, countries: countries(r.text) }))
    .filter((r) => r.name && r.countries.length);
  if (!rows.length) return null;

  const total = new Set(rows.flatMap((r) => r.countries.map((c) => c.toLowerCase()))).size;
  const { outlines, dots } = buildExportMap(rows);

  const view = rows.map((r) => ({
    name: r.name,
    countries: r.countries.map((name) => ({ name, key: countryKey(name) })),
  }));

  return (
    <section className="relative isolate overflow-hidden bg-brand-100 py-12 sm:py-16">
      <div className="container-page">
        <Reveal>
          <SectionHeading
            animated
            align="center"
            eyebrow={t("export.mapEyebrow")}
            title={title || t("export.mapTitle")}
            description={t(total === 1 ? "export.trustOne" : "export.trustMany", { count: total })}
          />
        </Reveal>

        <Reveal delay={0.1} className="mx-auto mt-8 max-w-7xl">
          <ExportMap outlines={outlines} dots={dots} regions={view} />
        </Reveal>
      </div>
    </section>
  );
}
