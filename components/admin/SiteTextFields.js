"use client";

import { RotateCcw } from "lucide-react";
import { ImagePicker } from "@/components/admin/ImagePicker";
import { SITE_TEXT_DEFAULTS } from "@/lib/siteText";

// The small wording and fixed photos edited at one spot in Website Content
// (lib/siteTextPlacement.js). Each box holds what the site shows now; `values`
// keeps only what has been changed. A box left empty goes back to the original
// on saving.
// `originals` is for boxes whose unchanged value comes from elsewhere (a
// range's name and photo).
export default function SiteTextFields({ groups, values, onChange, originals = {} }) {
  const original = (key) => originals[key] || SITE_TEXT_DEFAULTS[key];
  const reset = (key) => onChange(Object.fromEntries(Object.entries(values).filter(([k]) => k !== key)));
  // An emptied box stays empty while it is being retyped; text put back to the
  // original counts as unchanged.
  const set = (key, value) => (value === original(key) ? reset(key) : onChange({ ...values, [key]: value }));

  return (
    <div className="space-y-6">
      {groups.map((group) => (
        <fieldset key={group.key}>
          <legend className="font-display text-sm font-semibold text-ink">{group.label}</legend>
          <div className="mt-3 grid gap-4 md:grid-cols-2">
            {group.fields.map(([key, label, fallback, type]) => {
              const value = values[key] ?? original(key) ?? fallback;
              const id = `text-${key}`;
              return (
                <div key={key} className={type === "long" ? "md:col-span-2" : undefined}>
                  <div className="flex items-center justify-between gap-2">
                    <label className="label" htmlFor={id}>
                      {label}
                    </label>
                    {key in values && (
                      <button type="button" onClick={() => reset(key)} className="inline-flex items-center gap-1 text-xs font-medium text-brand-700 hover:underline">
                        <RotateCcw size={12} /> Original
                      </button>
                    )}
                  </div>
                  {type === "image" ? (
                    <ImagePicker value={value} onChange={(url) => (url ? set(key, url) : reset(key))} />
                  ) : type === "long" ? (
                    <textarea id={id} rows={3} maxLength={2000} className="input" value={value} placeholder={fallback} onChange={(e) => set(key, e.target.value)} />
                  ) : (
                    <input id={id} maxLength={2000} className="input" value={value} placeholder={fallback} onChange={(e) => set(key, e.target.value)} />
                  )}
                </div>
              );
            })}
          </div>
        </fieldset>
      ))}
    </div>
  );
}
