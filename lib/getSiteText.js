// The site's wording for Server Components: `const t = await getSiteText()`.
// Client components use useSiteText (components/SiteTextProvider.js).
import { getContentSections } from "@/lib/data";
import { makeText } from "@/lib/siteText";

export async function getSiteTextValues() {
  const [row] = await getContentSections("site-text");
  try {
    return JSON.parse(row?.config || "{}");
  } catch {
    return {};
  }
}

export async function getSiteText() {
  return makeText(await getSiteTextValues());
}
