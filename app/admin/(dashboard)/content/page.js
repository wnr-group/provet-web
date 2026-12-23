"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Save, ExternalLink, AlertCircle } from "lucide-react";
import Link from "next/link";
import clsx from "clsx";
import {
  adminGetContent,
  adminUpdateContent,
  adminGetPage,
  adminUpdatePage,
  adminGetCategories,
  adminGetProducts,
  adminGetSiteText,
  adminUpdateSiteText,
} from "@/components/admin/adminApi";
import { PageSpinner } from "@/components/ui/Spinner";
import { SectionFields } from "@/components/admin/SectionEditor";
import SectionsTable from "@/components/admin/SectionsTable";
import PageSettingsTable, { summarizePageSettings } from "@/components/admin/PageSettingsTable";

// The edit dialog's key for the page settings row (section keys are slugs,
// so this can't collide with one).
const SETTINGS_KEY = "__page-settings__";
import Modal from "@/components/admin/Modal";
import { SECTION_TYPES } from "@/lib/sectionTypes";
import { contentPages } from "@/lib/navigation";
import { DEFAULT_SECTION_TYPE, parseSectionConfig } from "@/lib/sectionTypes";
import { toSlug } from "@/lib/slug";
import { CONTACT_SECTIONS, withContactDefaults } from "@/lib/contactContent";
import { EXPORT_SECTIONS, withExportDefaults } from "@/lib/exportContent";
import { HOME_SECTIONS, withHomeDefaults } from "@/lib/homeContent";
import { ABOUT_SECTIONS, withAboutDefaults } from "@/lib/aboutContent";
import { isBuiltInSection, addedSections } from "@/lib/fixedPages";
import { eventPhotos } from "@/lib/newsPhotos";
import SiteTextFields from "@/components/admin/SiteTextFields";
import { fieldsAt } from "@/lib/siteTextPlacement";
import { productOriginals } from "@/lib/productOriginals";

// The Products page has no sections of its own (its products and ranges are
// under Products and Categories), only wording.
const PAGES = contentPages();
PAGES.splice(2, 0, { key: "products", label: "Products", href: "/products", fixed: true, textOnly: true });

// Fixed pages whose blocks have built-in defaults. For these the editor shows
// every block even before one has been saved, plus a per-block hint - the
// generic type hints ("One card per line") don't say what the contact
// page actually does with each block.
//
// `reorderable`: the page's built-in blocks can be moved, and their order is
// the order they appear on the page (the homepage). Elsewhere the layout fixes
// where each built-in block goes, so only added sections move.
const FIXED_PAGE_DEFAULTS = {
  contact: {
    merge: withContactDefaults,
    meta: Object.fromEntries(
      CONTACT_SECTIONS.map((s) => [s.key, { hint: s.hint, hideConfig: s.hideConfig, bodyFormat: s.bodyFormat }])
    ),
  },
  about: {
    merge: withAboutDefaults,
    meta: Object.fromEntries(
      ABOUT_SECTIONS.map((s) => [s.key, { hint: s.hint, hideConfig: s.hideConfig, bodyFormat: s.bodyFormat }])
    ),
  },
  export: {
    merge: withExportDefaults,
    meta: Object.fromEntries(
      EXPORT_SECTIONS.map((s) => [s.key, { hint: s.hint, hideConfig: s.hideConfig, bodyFormat: s.bodyFormat, photos: s.photos, rowPhotos: s.rowPhotos }])
    ),
  },
  home: {
    merge: withHomeDefaults,
    meta: Object.fromEntries(
      HOME_SECTIONS.map((s) => [s.key, { hint: s.hint, hideConfig: s.hideConfig, bodyFormat: s.bodyFormat }])
    ),
    reorderable: true,
  },
};

const emptySettings = { title: "", description: "", heroImage: "", seoTitle: "", seoDescription: "" };

// Both endpoints return sections in the same shape; this just guarantees the
// fields the editor binds to are present even on older rows.
function normalizeSection(section) {
  const type = section.type || DEFAULT_SECTION_TYPE;
  return {
    key: section.key,
    type,
    title: section.title || "",
    body: section.body || "",
    image: section.image || "",
    config: parseSectionConfig(type, section.config),
    isVisible: section.isVisible !== false,
  };
}

export default function ContentAdmin() {
  const [pageKey, setPageKey] = useState(PAGES[0].key);
  const [sections, setSections] = useState(null);
  const [settings, setSettings] = useState(emptySettings);
  // The small wording (lib/siteText.js), the changed values only. One record
  // for the whole site, reloaded with each page and saved with it.
  const [text, setText] = useState({});
  const [textDirty, setTextDirty] = useState(false);
  const [speciesRanges, setSpeciesRanges] = useState([]);
  // News only: the event photos its stories borrow, to show in the editor.
  const [borrowed, setBorrowed] = useState({});
  const [categories, setCategories] = useState([]);
  // The catalogue, for the homepage's Top Brands picker. Loaded with the
  // homepage, the only page that picks products.
  const [products, setProducts] = useState([]);
  // The page the loaded sections belong to. Tracking it lets the spinner be
  // derived instead of set from inside the effect, which would otherwise
  // cascade a render on every page switch.
  const [loadedKey, setLoadedKey] = useState(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");
  const errorRef = useRef(null);
  // The section open in the edit dialog, by key. A freshly added section
  // opens itself, since you added it to fill it in.
  const [editingKey, setEditingKey] = useState(null);
  // Edits are held here until Save Changes; this marks that there are some.
  const [dirty, setDirty] = useState(false);

  const current = PAGES.find((p) => p.key === pageKey);
  // The bespoke home/about/contact layouts render a fixed set of built-in
  // blocks (lib/fixedPages.js): those can be edited but not deleted, moved or
  // retyped. Sections added on top of them are fully editable, and every page
  // can take new ones.
  const editable = !current.fixed;
  const isFixedPage = Boolean(current.fixed);
  const isLocked = (section) => isFixedPage && isBuiltInSection(pageKey, section.key);
  const loading = loadedKey !== pageKey;
  const editingIndex = sections ? sections.findIndex((s) => s.key === editingKey) : -1;
  const editingSection = editingIndex >= 0 ? sections[editingIndex] : null;
  const pageMeta = FIXED_PAGE_DEFAULTS[pageKey]?.meta;

  useEffect(() => {
    adminGetCategories().then(setCategories).catch(() => setCategories([]));
  }, []);

  const needsProducts = pageKey === "home";
  useEffect(() => {
    if (!needsProducts) return;
    let cancelled = false;
    loadAllProducts()
      .then((items) => !cancelled && setProducts(items))
      .catch(() => !cancelled && setProducts([]));
    return () => {
      cancelled = true;
    };
  }, [needsProducts]);

  // Reads a page without touching state, so both the effect below and the
  // post-save refresh can share it.
  const fetchPage = useCallback(async () => {
    const { values: text } = await adminGetSiteText();
    if (current.textOnly) {
      // The range photos the Products page borrows from the homepage.
      const home = await adminGetContent("home");
      const species = withHomeDefaults(home.sections).find((s) => s.key === "species");
      const speciesRanges = parseSectionConfig(species?.type, species?.config)?.ranges || [];
      return { sections: [], settings: emptySettings, text, speciesRanges };
    }
    if (current.fixed) {
      const res = await adminGetContent(pageKey);
      const merge = FIXED_PAGE_DEFAULTS[pageKey]?.merge;
      const builtIn = (merge ? merge(res.sections) : res.sections).filter((s) => isBuiltInSection(pageKey, s.key));
      const added = addedSections(pageKey, res.sections);
      // A page whose layout follows the admin's order (the homepage) lists
      // built-in and added sections together, as they appear on the page;
      // elsewhere added sections always follow the page's own content.
      const listed = FIXED_PAGE_DEFAULTS[pageKey]?.reorderable
        ? [...builtIn, ...added]
            .map((s, seq) => ({ s, seq }))
            .sort((a, b) => (a.s.order ?? Number.MAX_SAFE_INTEGER) - (b.s.order ?? Number.MAX_SAFE_INTEGER) || a.seq - b.seq)
            .map(({ s }) => s)
        : [...builtIn, ...added];
      return { sections: listed.map(normalizeSection), settings: emptySettings, text };
    }
    const res = await adminGetPage(pageKey);
    let borrowed = {};
    if (pageKey === "media/news") {
      const events = await adminGetPage("media/events");
      const cards = events.sections.filter((s) => s.isVisible !== false);
      borrowed = eventPhotos(cards.flatMap((s) => parseSectionConfig(s.type, s.config)?.items || []));
    }
    // Why Provet's range circles start from the homepage's range photos.
    let speciesRanges = [];
    if (pageKey === "about/why-provet") {
      const home = await adminGetContent("home");
      const species = withHomeDefaults(home.sections).find((s) => s.key === "species");
      speciesRanges = parseSectionConfig(species?.type, species?.config)?.ranges || [];
    }
    return {
      speciesRanges,
      borrowed,
      text,
      sections: res.sections.map(normalizeSection),
      settings: {
        title: res.page?.title || current.label,
        description: res.page?.description || "",
        heroImage: res.page?.heroImage || "",
        seoTitle: res.page?.seoTitle || "",
        seoDescription: res.page?.seoDescription || "",
      },
    };
  }, [pageKey, current]);

  useEffect(() => {
    // `cancelled` guards against a slow response for the page the admin has
    // already navigated away from overwriting the newer one.
    let cancelled = false;
    fetchPage()
      .then((data) => {
        if (cancelled) return;
        setSections(data.sections);
        setSettings(data.settings);
        setText(data.text);
        setTextDirty(false);
        setSpeciesRanges(data.speciesRanges || []);
        setBorrowed(data.borrowed || {});
        setError("");
        setDirty(false);
        setLoadedKey(pageKey);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(err.data?.error || "Failed to load this page.");
        setSections([]);
        setLoadedKey(pageKey);
      });
    return () => {
      cancelled = true;
    };
  }, [fetchPage, pageKey]);

  const updateSection = (index, next) => {
    setSections((secs) => secs.map((s, i) => (i === index ? next : s)));
    setSaved(false);
    setDirty(true);
  };

  const moveSection = (index, delta) => {
    setSections((secs) => {
      const next = [...secs];
      const target = index + delta;
      if (target < 0 || target >= next.length) return secs;
      // On a page whose layout follows the admin's order (the homepage) any
      // section moves past any other. Elsewhere the layout fixes where the
      // built-in blocks go, so they don't move and added sections move only
      // among themselves.
      if (!FIXED_PAGE_DEFAULTS[pageKey]?.reorderable) {
        if (isLocked(next[index]) || isLocked(next[target])) return secs;
      }
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
    setSaved(false);
    setDirty(true);
  };

  const markSettings = (updater) => {
    setSettings(updater);
    setSaved(false);
    setDirty(true);
  };

  const changeText = (next) => {
    setText(next);
    setTextDirty(true);
    setSaved(false);
    setDirty(true);
  };

  const removeSection = (index) => {
    setSections((secs) => secs.filter((_, i) => i !== index));
    setSaved(false);
    setDirty(true);
  };

  const addSection = () => {
    // Keys identify a row within its page, so a new one must not collide with
    // an existing or previously-deleted-and-re-added section. Worked out here
    // rather than inside the updater: updaters have to stay pure, and this
    // one also has to hand the key to setOpenKey.
    const used = new Set(sections.map((s) => s.key));
    let n = sections.length + 1;
    let key = `section-${n}`;
    while (used.has(key)) key = `section-${++n}`;

    setSections((secs) => [...secs, normalizeSection({ key, type: DEFAULT_SECTION_TYPE, isVisible: true })]);
    setEditingKey(key);
    setSaved(false);
    setDirty(true);
  };

  const onSave = async () => {
    let ok = false;
    setSaving(true);
    setError("");
    try {
      if (current.textOnly) {
        // Nothing but wording to save, below.
      } else if (current.fixed) {
        await adminUpdateContent(
          pageKey,
          sections.map((s, i) => ({ ...s, order: i })),
          { replaceAdded: true }
        );
      } else {
        if (!settings.title.trim()) {
          setError("Page title is required.");
          return;
        }
        await adminUpdatePage(pageKey, {
          page: settings,
          sections: sections.map((s, i) => ({ ...s, key: toSlug(s.key), order: i })),
        });
      }
      if (textDirty) {
        await adminUpdateSiteText(text);
        setTextDirty(false);
      }
      ok = true;
      setSaved(true);
      setDirty(false);
      const refreshed = await fetchPage();
      setSections(refreshed.sections);
      setSettings(refreshed.settings);
      setText(refreshed.text);
    } catch (err) {
      setError(err.data?.error || "Failed to save.");
    } finally {
      setSaving(false);
    }
    return ok;
  };

  // A failed save is usually noticed from far down the page (the section
  // being edited), and the reason is shown up here - bring it into view.
  useEffect(() => {
    if (error) errorRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [error]);

  const pageText = fieldsAt(pageKey);
  const sectionText = editingSection ? fieldsAt(pageKey, editingSection.key) : [];
  const textCount = pageText.reduce((n, g) => n + g.fields.length, 0);
  // Managed pages always have the row (banner and SEO); the others only when
  // they have page-wide wording.
  const settingsRow =
    editable || pageText.length
      ? {
          summary: editable ? summarizePageSettings(settings) : `${textCount} labels, buttons and messages`,
          badge: editable ? null : "Small text",
          onEdit: () => setEditingKey(SETTINGS_KEY),
        }
      : null;

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-ink">Website Content</h1>
          <p className="mt-1 text-sm text-ink-soft">
            Edit what appears on each page of the public site. Menu structure is fixed in code.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {dirty && <span className="badge bg-amber-50 text-amber-700 ring-1 ring-amber-200">Unsaved changes</span>}
          <Link href={current.href} target="_blank" className="btn-outline text-sm">
            <ExternalLink size={15} /> View
          </Link>
          <button onClick={onSave} disabled={saving || !sections} className="btn-primary">
            <Save size={16} /> {saving ? "Saving..." : saved ? "Saved!" : "Save Changes"}
          </button>
        </div>
      </div>

      <div className="mt-5 flex flex-wrap gap-2">
        {PAGES.map((p) => (
          <button
            key={p.key}
            onClick={() => {
              setPageKey(p.key);
              setSaved(false);
              setEditingKey(null);
            }}
            className={clsx(
              "rounded-full px-4 py-1.5 text-sm font-medium transition",
              pageKey === p.key ? "bg-brand-600 text-white" : "bg-white text-ink-soft hover:bg-brand-50"
            )}
          >
            {p.label}
          </button>
        ))}
      </div>

      {error && (
        <p
          ref={errorRef}
          role="alert"
          className="mt-4 flex items-start gap-2 rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700 ring-1 ring-red-200"
        >
          <AlertCircle size={16} className="mt-0.5 shrink-0" />
          <span>{error}</span>
        </p>
      )}

      {loading || !sections ? (
        <PageSpinner />
      ) : (
        <div className="mt-5 space-y-4">

          {current.textOnly ? (
            <div className="card p-5">
              <SiteTextFields
                groups={pageText}
                values={text}
                onChange={changeText}
                originals={productOriginals(categories, speciesRanges)}
              />
            </div>
          ) : (
          <SectionsTable
            sections={sections}
            editable={editable}
            isFixedPage={isFixedPage}
            isLocked={isLocked}
            reorderable={!isFixedPage || Boolean(FIXED_PAGE_DEFAULTS[pageKey]?.reorderable)}
            meta={pageMeta}
            onEdit={setEditingKey}
            onMove={moveSection}
            onToggle={(i) => updateSection(i, { ...sections[i], isVisible: !sections[i].isVisible })}
            onRemove={removeSection}
            onAdd={addSection}
            pageSettings={settingsRow}
          />
          )}
          {current.fixed && !current.textOnly && (
            <p className="text-center text-xs text-ink-soft">
              New sections - videos, cards, product grids and more - appear on the page after its built-in content.
            </p>
          )}

          {editingKey === SETTINGS_KEY && (
            <Modal
              open
              size="xl"
              onClose={() => setEditingKey(null)}
              title="Page settings"
              subtitle={`${current.label} page`}
              footer={
                <>
                  <p className="mr-auto text-xs text-ink-soft">Changes go live on the website when you save.</p>
                  <button type="button" onClick={() => setEditingKey(null)} className="btn-outline">
                    Done
                  </button>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={async () => {
                      if (await onSave()) setEditingKey(null);
                    }}
                    className="btn-primary"
                  >
                    <Save size={16} /> {saving ? "Saving..." : "Save changes"}
                  </button>
                </>
              }
            >
              {error && (
                <p
                  role="alert"
                  className="mb-4 flex items-start gap-2 rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700 ring-1 ring-red-200"
                >
                  <AlertCircle size={16} className="mt-0.5 shrink-0" />
                  <span>{error}</span>
                </p>
              )}
              {editable && <PageSettingsTable bare settings={settings} onChange={markSettings} />}
              {pageText.length > 0 && (
                <div className={editable ? "mt-6" : undefined}>
                  <SiteTextFields groups={pageText} values={text} onChange={changeText} />
                </div>
              )}
            </Modal>
          )}

          {editingSection && (
            <Modal
              open
              size="xl"
              onClose={() => setEditingKey(null)}
              title={editingSection.title || SECTION_TYPES[editingSection.type]?.label || "Section"}
              subtitle={[
                SECTION_TYPES[editingSection.type]?.label,
                `${current.label} page`,
                isLocked(editingSection) ? "built-in section" : null,
              ]
                .filter(Boolean)
                .join(" · ")}
              footer={
                <>
                  <p className="mr-auto text-xs text-ink-soft">Changes go live on the website when you save.</p>
                  <button type="button" onClick={() => setEditingKey(null)} className="btn-outline">
                    Done
                  </button>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={async () => {
                      if (await onSave()) setEditingKey(null);
                    }}
                    className="btn-primary"
                  >
                    <Save size={16} /> {saving ? "Saving..." : "Save changes"}
                  </button>
                </>
              }
            >
              {error && (
                <p
                  role="alert"
                  className="mb-4 flex items-start gap-2 rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700 ring-1 ring-red-200"
                >
                  <AlertCircle size={16} className="mt-0.5 shrink-0" />
                  <span>{error}</span>
                </p>
              )}
              <SectionFields
                section={editingSection}
                categories={categories}
                products={products}
                editable={editable || !isLocked(editingSection)}
                hint={pageMeta?.[editingSection.key]?.hint}
                hideConfig={pageMeta?.[editingSection.key]?.hideConfig}
                bodyFormat={pageMeta?.[editingSection.key]?.bodyFormat}
                photos={pageMeta?.[editingSection.key]?.photos}
                borrowed={borrowed}
                rangePhotos={pageKey === "about/why-provet" ? speciesRanges : undefined}
                gallery={
                  pageMeta?.[editingSection.key]?.rowPhotos ? "rows" :
                  pageKey === "media/events" && editingSection.type === "imageCards"
                    ? "events"
                    : pageKey === "media/news" && editingSection.key === "items"
                      ? "news"
                      : undefined
                }
                onCategoriesChange={() => adminGetCategories().then(setCategories).catch(() => {})}
                onChange={(next) => updateSection(editingIndex, next)}
              />
              {sectionText.length > 0 && (
                <div className="mt-6 border-t border-brand-100 pt-5">
                  <SiteTextFields groups={sectionText} values={text} onChange={changeText} />
                </div>
              )}
            </Modal>
          )}
        </div>
      )}
    </div>
  );
}

// Every product, by name: the admin list API pages at 100 at most.
async function loadAllProducts() {
  const items = [];
  for (let page = 1; ; page += 1) {
    const res = await adminGetProducts({ page, limit: 100 });
    items.push(...res.items);
    if (items.length >= res.total || res.items.length === 0) break;
  }
  return items
    .map(({ name, slug, isActive }) => ({ name, slug, isActive }))
    .sort((a, b) => a.name.localeCompare(b.name));
}
