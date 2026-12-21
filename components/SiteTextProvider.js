"use client";

import { createContext, useContext, useMemo } from "react";
import { makeText } from "@/lib/siteText";

// Outside the provider (the admin, the root 404) the defaults apply.
const SiteTextContext = createContext(makeText());

export function SiteTextProvider({ values, children }) {
  const t = useMemo(() => makeText(values), [values]);
  return <SiteTextContext.Provider value={t}>{children}</SiteTextContext.Provider>;
}

export const useSiteText = () => useContext(SiteTextContext);
