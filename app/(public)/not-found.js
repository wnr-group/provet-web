import Link from "next/link";
import { Compass } from "lucide-react";
import { getSiteText } from "@/lib/getSiteText";

export default async function NotFound() {
  const t = await getSiteText();
  return (
    <div className="container-page flex min-h-[60vh] flex-col items-center justify-center text-center">
      <Compass size={40} className="text-brand-300" />
      <h1 className="mt-4 font-display text-3xl font-extrabold text-ink">{t("notFound.title")}</h1>
      <p className="mt-2 max-w-sm text-ink-soft">{t("notFound.text")}</p>
      <Link href="/" className="btn-primary mt-6">
        {t("notFound.button")}
      </Link>
    </div>
  );
}
