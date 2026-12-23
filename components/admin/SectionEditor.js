"use client";

import { useState } from "react";
import { ChevronUp, ChevronDown, Trash2, Plus, CheckCircle2, AlertCircle, PlayCircle, Upload, Copy } from "lucide-react";
import clsx from "clsx";
import { ImagePicker } from "@/components/admin/ImagePicker";
import { RANGE_PHOTOS } from "@/lib/rangePhotos";
import { borrowedPhotos } from "@/lib/newsPhotos";
import RowsTable from "@/components/admin/RowsTable";
import { adminUploadFile, adminCreateCategory } from "@/components/admin/adminApi";
import { bodyToRows, rowsToBody } from "@/lib/contentFormat";
import { SECTION_TYPES, SECTION_TYPE_KEYS } from "@/lib/sectionTypes";
import { buildCategoryTree } from "@/lib/categoryTree";
import { CATEGORY_THEMES } from "@/lib/categoryTheme";
import { parseYouTubeUrl, youTubeThumbnailUrl } from "@/lib/youtube";

// The fields for one configurable section, shown in the Website Content
// admin's edit dialog (see SectionFields below).

const BODY_HINT = {
  richText: "Leave a blank line between paragraphs.",
  imageCards: "Optional intro shown under the heading.",
  carousel: "Optional intro shown above the slider.",
  locations: "Optional intro shown above the address cards.",
  imageText: "Leave a blank line between paragraphs.",
  productGrid: "Optional intro shown above the grid.",
  categoryGrid: "Optional intro shown above the grid.",
  videos: "Optional intro shown above the videos.",
  cta: "Optional supporting line under the heading.",
};

// The range circles on Why Provet: one photo per range, filled with the one on
// the site now. Only a changed photo is saved (config.ranges); removing it goes
// back to that one.
function RangePhotosEditor({ config, categories = [], homeRanges, onConfig }) {
  const chosen = config.ranges || [];
  const tops = categories
    .filter((c) => !c.parentId)
    .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0))
    .slice(0, config.limit ?? 6);
  return (
    <div>
      <label className="label">Range photos</label>
      <p className="mb-3 text-xs text-ink-soft">The photo in each range&apos;s circle. Add or reorder ranges in Categories.</p>
      {tops.length === 0 && <p className="text-sm text-ink-soft">No ranges yet - add a top-level category first.</p>}
      <div className="grid gap-4 sm:grid-cols-2">
        {tops.map((c) => {
          const builtIn = RANGE_PHOTOS[c.slug] || homeRanges.find((r) => r.slug === c.slug)?.image || c.image || "";
          const set = (image) => {
            const rest = chosen.filter((r) => r.slug !== c.slug);
            onConfig({ ranges: image && image !== builtIn ? [...rest, { slug: c.slug, image }] : rest });
          };
          return (
            <div key={c.id}>
              <label className="label">{c.name}</label>
              <ImagePicker value={chosen.find((r) => r.slug === c.slug)?.image || builtIn} onChange={set} />
            </div>
          );
        })}
      </div>
    </div>
  );
}

// The details that open under each point of the homepage trust strip (the
// "feature-strip" block): one row per point, matched to the strip's own rows
// by heading. Links are one "Label | address" per line; a PDF can be uploaded
// here to get an address for it.
// The homepage "Solutions by Species" block: the tag and button text, and one
// card per top-level category (Admin > Categories) with its own photo, label,
// name and wordmark. Overrides are saved in config.ranges by category slug; an
// empty field keeps the range's own value.
function SpeciesEditor({ config, categories = [], onConfig, onCategoriesChange }) {
  const ranges = config.ranges || [];
  // The "Add category" form: a new range (top-level category), created right
  // away; its label and logo are saved with the rest of the block.
  const [adding, setAdding] = useState(null);
  const [creating, setCreating] = useState(false);
  const [addError, setAddError] = useState("");
  const create = async () => {
    const name = adding.name.trim();
    if (!name) return setAddError("Give the category a name.");
    setCreating(true);
    setAddError("");
    try {
      const made = await adminCreateCategory({ name, image: adding.image || null, parentId: null });
      const override = { slug: made.slug };
      if (adding.label.trim()) override.label = adding.label.trim();
      if (adding.logo) override.logo = adding.logo;
      if (Object.keys(override).length > 1) onConfig({ ranges: [...ranges.filter((r) => r.slug !== made.slug), override] });
      await onCategoriesChange?.();
      setAdding(null);
    } catch (err) {
      setAddError(err.message || "Could not create the category.");
    } finally {
      setCreating(false);
    }
  };
  const tops = categories.filter((c) => !c.parentId).sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
  const get = (slug) => ranges.find((r) => r.slug === slug) || { slug };
  // What the card shows when nothing is overridden: the range's own name and
  // photo, and its built-in label and wordmark. The form is filled with these,
  // so it shows what is live; a value left equal to its built-in is not saved
  // as an override.
  const defaultsOf = (c) => {
    const theme = CATEGORY_THEMES[c.slug];
    return { name: c.name, label: theme?.label || "", logo: theme?.logo?.src || "", image: c.image || "" };
  };
  const setRange = (c, patch) => {
    const base = defaultsOf(c);
    const next = { ...get(c.slug), ...patch };
    for (const key of ["name", "label", "logo", "image"]) {
      // Logo and photo can't be blank (clearing them returns to the built-in).
      if (next[key] === base[key] || (next[key] === "" && (key === "logo" || key === "image"))) delete next[key];
    }
    const rest = ranges.filter((r) => r.slug !== c.slug);
    onConfig({ ranges: Object.keys(next).length > 1 ? [...rest, next] : rest });
  };

  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label">Small tag over the heading</label>
          <input className="input" maxLength={60} value={config.eyebrow ?? "Our Portfolio"} onChange={(e) => onConfig({ eyebrow: e.target.value })} />
        </div>
        <div>
          <label className="label">Button text</label>
          <input className="input" maxLength={40} value={config.buttonLabel ?? "View Full Portfolio"} onChange={(e) => onConfig({ buttonLabel: e.target.value })} />
        </div>
      </div>

      <div>
        <label className="label">Range cards</label>
        <p className="mb-3 text-xs text-ink-soft">
          One card per range, showing what is on the site now. Change a field to override it; clearing a label goes back to the built-in one. Add or reorder ranges in Categories.
        </p>
        {tops.length === 0 && <p className="text-sm text-ink-soft">No ranges yet - add a top-level category first.</p>}
        <div className="space-y-4">
          {tops.map((c) => {
            const r = get(c.slug);
            const base = defaultsOf(c);
            return (
              <div key={c.id} className="rounded-xl border border-brand-100 p-4">
                <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-ink-soft">{c.name}</p>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="label">Label</label>
                    <input className="input" placeholder="e.g. Poultry" maxLength={40} value={r.label ?? base.label} onChange={(e) => setRange(c, { label: e.target.value })} />
                  </div>
                  <div>
                    <label className="label">Name (shown when there is no logo)</label>
                    <input className="input" maxLength={60} value={r.name ?? base.name} onChange={(e) => setRange(c, { name: e.target.value })} />
                  </div>
                  <div>
                    <label className="label">Logo</label>
                    <ImagePicker value={r.logo || base.logo} onChange={(logo) => setRange(c, { logo })} />
                  </div>
                  <div>
                    <label className="label">Photo</label>
                    <ImagePicker value={r.image || base.image} onChange={(image) => setRange(c, { image })} />
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {adding ? (
          <div className="mt-4 rounded-xl border border-dashed border-brand-300 bg-brand-50/30 p-4">
            <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-ink-soft">New category</p>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="label">Name</label>
                <input className="input" maxLength={60} placeholder="e.g. Swine" value={adding.name} onChange={(e) => setAdding({ ...adding, name: e.target.value })} />
              </div>
              <div>
                <label className="label">Label <span className="font-normal text-ink-soft">(optional)</span></label>
                <input className="input" maxLength={40} placeholder="e.g. Swine" value={adding.label} onChange={(e) => setAdding({ ...adding, label: e.target.value })} />
              </div>
              <div>
                <label className="label">Logo <span className="font-normal text-ink-soft">(optional)</span></label>
                <ImagePicker value={adding.logo} onChange={(logo) => setAdding({ ...adding, logo })} />
              </div>
              <div>
                <label className="label">Photo <span className="font-normal text-ink-soft">(optional)</span></label>
                <ImagePicker value={adding.image} onChange={(image) => setAdding({ ...adding, image })} />
              </div>
            </div>
            {addError && (
              <p role="alert" className="mt-3 flex items-center gap-2 text-sm text-red-700">
                <AlertCircle size={14} className="shrink-0" /> {addError}
              </p>
            )}
            <div className="mt-4 flex items-center justify-end gap-2">
              <button type="button" className="btn-ghost text-sm" onClick={() => { setAdding(null); setAddError(""); }}>
                Cancel
              </button>
              <button type="button" className="btn-primary text-sm" disabled={creating} onClick={create}>
                {creating ? "Creating..." : "Create category"}
              </button>
            </div>
            <p className="mt-2 text-xs text-ink-soft">The category is created straight away; its label and logo go live with Save changes.</p>
          </div>
        ) : (
          <button type="button" className="btn-outline mt-4 text-sm" onClick={() => setAdding({ name: "", label: "", logo: "", image: "" })}>
            <Plus size={15} /> Add category
          </button>
        )}
      </div>
    </div>
  );
}

function FeatureDetailsEditor({ config, onConfig }) {
  const details = config.details || [];
  return (
    <div className="space-y-4">
      <div>
        <label className="label">Details under each point</label>
        <p className="mb-2 text-xs text-ink-soft">
          The Point must match a point&apos;s heading above. In the details, leave a blank line between paragraphs and
          start a line with &quot;- &quot; for a bullet. Write each link as <code>Label | address</code>, one per line - an
          address is a page like <code>/contact</code> or a full <code>https://</code> link.
        </p>
        <RowsTable
          columns={[
            { key: "heading", label: "Point", placeholder: "e.g. Certified Quality", width: "18%" },
            { key: "text", label: "Details", type: "textarea", placeholder: "What opens under this point" },
            { key: "links", label: "Links", type: "textarea", placeholder: "View certificate | /uploads/...pdf", width: "30%" },
          ]}
          rows={details}
          onChange={(next) => onConfig({ details: next })}
          newRow={{ heading: "", text: "", links: "" }}
          addLabel="Add details"
          itemLabel="details"
          max={8}
          emptyText="No details yet - the points stay plain text."
        />
      </div>
      <PdfLinkHelper />
    </div>
  );
}

// Uploads a PDF (a certificate, say) and shows the address to paste into a
// link above. Nothing is attached to the content until it is pasted there.
function PdfLinkHelper() {
  const [url, setUrl] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);

  const onPick = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setBusy(true);
    setError("");
    setCopied(false);
    try {
      const { url: uploaded } = await adminUploadFile(file);
      setUrl(uploaded);
    } catch (err) {
      setError(err.data?.error || err.message || "Upload failed.");
    } finally {
      setBusy(false);
    }
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="rounded-xl border border-brand-100 p-4">
      <p className="text-sm font-semibold text-ink">Need a link for a certificate PDF?</p>
      <p className="mt-0.5 text-xs text-ink-soft">Upload it here, then paste the address into a link above, e.g. View certificate | the address.</p>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <label className={clsx("btn-outline cursor-pointer text-sm", busy && "pointer-events-none opacity-60")}>
          <Upload size={14} /> {busy ? "Uploading..." : "Upload a PDF"}
          <input type="file" accept="application/pdf,.pdf" hidden onChange={onPick} />
        </label>
        {url && (
          <>
            <input readOnly className="input min-w-0 flex-1 py-2 text-sm" value={url} aria-label="Uploaded PDF address" onFocus={(e) => e.target.select()} />
            <button type="button" onClick={copy} className="btn-ghost text-sm">
              <Copy size={14} /> {copied ? "Copied" : "Copy"}
            </button>
          </>
        )}
      </div>
      {error && <p className="mt-2 text-xs text-red-600">{error}</p>}
    </div>
  );
}

function ConfigFields({ section, categories, onConfig, gallery = false }) {
  const { type, config } = section;

  if (type === "imageText") {
    return (
      <div>
        <label className="label">Image position</label>
        <select
          className="input"
          value={config.imagePosition || "right"}
          onChange={(e) => onConfig({ imagePosition: e.target.value })}
        >
          <option value="right">Image on the right</option>
          <option value="left">Image on the left</option>
        </select>
      </div>
    );
  }

  // The homepage trust strip: no column count, but the details under each point.
  if (type === "cards" && section.key === "feature-strip") {
    return <FeatureDetailsEditor config={config} onConfig={onConfig} />;
  }

  if (type === "cards") {
    return (
      <div>
        <label className="label">Columns</label>
        <select
          className="input"
          value={config.columns || 3}
          onChange={(e) => onConfig({ columns: Number(e.target.value) })}
        >
          {[2, 3, 4].map((n) => (
            <option key={n} value={n}>
              {n} per row
            </option>
          ))}
        </select>
      </div>
    );
  }

  if (type === "imageCards" || type === "carousel") {
    const items = config.items || [];
    const setItem = (i, patch) =>
      onConfig({ items: items.map((it, idx) => (idx === i ? { ...it, ...patch } : it)) });

    return (
      <div className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          {type === "carousel" ? (
            <>
              <div>
                <label className="label">Image shape</label>
                <select
                  className="input"
                  value={config.aspect || "square"}
                  onChange={(e) => onConfig({ aspect: e.target.value })}
                >
                  <option value="square">Square</option>
                  <option value="portrait">Portrait</option>
                  <option value="landscape">Landscape</option>
                  <option value="wide">Wide (16:9)</option>
                </select>
              </div>
              <div>
                <label className="label">Advance every</label>
                <select
                  className="input"
                  value={config.autoplay === false ? "off" : String(config.interval || 6000)}
                  onChange={(e) =>
                    e.target.value === "off"
                      ? onConfig({ autoplay: false })
                      : onConfig({ autoplay: true, interval: Number(e.target.value) })
                  }
                >
                  <option value="off">Do not advance on its own</option>
                  <option value="4000">4 seconds</option>
                  <option value="6000">6 seconds</option>
                  <option value="9000">9 seconds</option>
                </select>
              </div>
            </>
          ) : (
          <>
          <div>
            {/* What "Columns" means depends on the style: cards per row for
                photo and portrait cards, covers visible across the shelf. */}
            <label className="label">
              {(config.imageStyle || "cover") === "cover"
                ? "Covers visible across the shelf"
                : config.imageStyle === "magazine"
                  ? "Back issues per row on the rack"
                  : config.imageStyle === "booklet"
                    ? "Booklets per row"
                    : config.imageStyle === "poster"
                      ? "Posters per row"
                      : "Cards per row"}
            </label>
            <select
              className="input"
              value={config.columns || (config.imageStyle === "poster" ? 4 : 3)}
              onChange={(e) => onConfig({ columns: Number(e.target.value) })}
            >
              {[2, 3, 4].map((n) => (
                <option key={n} value={n}>
                  {n} per row
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="label">Image style</label>
            <select
              className="input"
              value={config.imageStyle || "cover"}
              onChange={(e) => onConfig({ imageStyle: e.target.value })}
            >
              <option value="cover">Covers on a 3D shelf (booklets, magazines)</option>
              <option value="magazine">Magazine issues (latest featured, rest on a rack)</option>
              <option value="booklet">Technical booklets (numbered volumes that open)</option>
              <option value="card">Photo cards in a grid (events, news)</option>
              <option value="avatar">Portrait cards (people)</option>
              <option value="accordion">Expanding image panels (open on hover)</option>
              <option value="poster">Job posters (Careers: one poster image per opening)</option>
            </select>
          </div>
          </>
          )}
        </div>

        {/* The crop only applies to the large image-card style - an avatar is
            always a circle, and a carousel sets its shape above. */}
        {type === "imageCards" && config.imageStyle !== "avatar" && config.imageStyle !== "poster" && (
          <div className="sm:w-1/2">
            <label className="label">Image shape</label>
            <select
              className="input"
              value={config.aspect || "square"}
              onChange={(e) => onConfig({ aspect: e.target.value })}
            >
              <option value="square">Square</option>
              <option value="portrait">Portrait (covers, posters)</option>
              <option value="landscape">Landscape (photos)</option>
            </select>
          </div>
        )}

        <div>
          {config.imageStyle !== "magazine" && <label className="label">{type === "carousel" ? "Slides" : config.imageStyle === "poster" ? "Job posters" : "Cards"}</label>}
          {config.imageStyle === "magazine" && (
            <p className="mb-2 rounded-lg bg-brand-50 px-3 py-2 text-xs text-ink-soft">
              The issues, their dates and PDFs, publishing and the page&rsquo;s settings are all managed in{" "}
              <a href="/admin/magazines" className="font-semibold text-brand-700 hover:underline">Admin &gt; Magazine</a>. This section is
              the frame the library sits in: its heading and the covers per row are set here.
            </p>
          )}
          {config.imageStyle === "poster" && (
            <p className="mb-2 rounded-lg bg-brand-50 px-3 py-2 text-xs text-ink-soft">
              Upload each opening as a poster image (portrait works best). It appears on the Careers page whole, and opens full size
              when clicked. The job title (also the position on the application) and a line of details are optional. &ldquo;Apply
              now&rdquo; opens an application form, and what the applicant fills in is emailed to info@provet.in and HR. Delete a row to take a job down;
              with no posters the section is hidden.
            </p>
          )}
          {config.imageStyle === "poster" && (
            <div className="mb-3 sm:w-2/3">
              <label className="label">HR email for applications</label>
              <input
                type="email"
                className="input"
                value={config.applyEmail || ""}
                onChange={(e) => onConfig({ applyEmail: e.target.value })}
                placeholder="hr@provet.in"
              />
              <p className="mt-1 text-xs text-ink-soft">
                Every application from the &ldquo;Apply now&rdquo; form, with the resume attached, is emailed to info@provet.in and to
                this address. Leave it blank to send to info@provet.in only.
              </p>
            </div>
          )}
          {config.imageStyle !== "magazine" && (
            <RowsTable
              columns={
                config.imageStyle === "poster"
                  ? [
                      { key: "image", label: "Poster", type: "image", width: "6.5rem" },
                      { key: "title", label: "Job title", placeholder: "Sales Executive", width: "24%" },
                      { key: "text", label: "Details", type: "textarea", placeholder: "Location, last date to apply (optional)" },
                    ]
                  : [
                      { key: "image", label: "Image", type: "image", width: "5.5rem" },
                      { key: "title", label: "Heading", placeholder: "Heading", width: "24%" },
                      { key: "text", label: "Text", type: "textarea", placeholder: "Text (optional)" },
                      { key: "href", label: "Link", placeholder: "/products or https://...", width: "22%" },
                      ...(gallery ? [{ key: "images", label: "More photos", type: "images", width: "11rem" }] : []),
                    ]
              }
              rows={items}
              onChange={(next) => onConfig({ items: next })}
              newRow={{ image: "", title: "", text: "", href: "" }}
              addLabel={type === "carousel" ? "Add slide" : config.imageStyle === "poster" ? "Post a job" : "Add card"}
              itemLabel={type === "carousel" ? "slide" : config.imageStyle === "poster" ? "job poster" : "card"}
              max={12}
              emptyText={type === "carousel" ? "No slides yet." : config.imageStyle === "poster" ? "No jobs posted yet." : "No cards yet."}
            />
          )}
        </div>
      </div>
    );
  }

  if (type === "locations") {
    const items = config.items || [];
    const setItem = (i, patch) =>
      onConfig({ items: items.map((it, idx) => (idx === i ? { ...it, ...patch } : it)) });
    const move = (i, delta) => {
      const next = [...items];
      [next[i], next[i + delta]] = [next[i + delta], next[i]];
      onConfig({ items: next });
    };

    return (
      <div className="space-y-4">
        <div className="sm:w-1/2">
          <label className="label">Columns</label>
          <select
            className="input"
            value={config.columns || 3}
            onChange={(e) => onConfig({ columns: Number(e.target.value) })}
          >
            {[2, 3, 4].map((n) => (
              <option key={n} value={n}>
                {n} per row
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="label">Locations</label>
          <RowsTable
            columns={[
              { key: "title", label: "Name", placeholder: "Kolkata (Branch)", width: "18%" },
              { key: "subtitle", label: "Company", placeholder: "Optional", width: "16%" },
              { key: "address", label: "Address", type: "textarea", placeholder: "One line per row" },
              { key: "contact", label: "Contact person", placeholder: "Optional", width: "15%" },
              { key: "phone", label: "Phone", placeholder: "Optional", width: "14%" },
            ]}
            rows={items}
            onChange={(next) => onConfig({ items: next })}
            newRow={{ title: "", subtitle: "", address: "", contact: "", phone: "" }}
            addLabel="Add location"
            itemLabel="location"
            max={24}
            emptyText="No locations yet."
          />
        </div>
      </div>
    );
  }

  if (type === "videos") {
    return <VideoItemsEditor config={config} onConfig={onConfig} />;
  }

  if (type === "productGrid") {
    return (
      <div className="grid gap-4 sm:grid-cols-3">
        <div>
          <label className="label">Category</label>
          <select
            className="input"
            value={config.categorySlug || ""}
            onChange={(e) => onConfig({ categorySlug: e.target.value || null })}
          >
            <option value="">All categories</option>
            {/* A category shows the products of everything under it too. */}
            {buildCategoryTree(categories).map((c) => (
              <optgroup key={c.id} label={c.name}>
                <option value={c.slug}>All {c.name}</option>
                {c.children.flatMap((sub) => [
                  <option key={sub.id} value={sub.slug}>
                    {sub.name}
                  </option>,
                  ...sub.children.map((child) => (
                    <option key={child.id} value={child.slug}>
                      {"\u00a0\u00a0\u00a0— "}
                      {child.name}
                    </option>
                  )),
                ])}
              </optgroup>
            ))}
          </select>
        </div>
        <div>
          <label className="label">How many</label>
          <input
            type="number"
            min={1}
            max={12}
            className="input"
            value={config.limit ?? 3}
            onChange={(e) => onConfig({ limit: Number(e.target.value) })}
          />
        </div>
        <label className="flex items-end gap-2 pb-2.5 text-sm text-ink">
          <input
            type="checkbox"
            checked={Boolean(config.featuredOnly)}
            onChange={(e) => onConfig({ featuredOnly: e.target.checked })}
          />
          Featured only
        </label>
      </div>
    );
  }

  if (type === "categoryGrid") {
    return (
      <div className="sm:w-40">
        <label className="label">How many</label>
        <input
          type="number"
          min={1}
          max={12}
          className="input"
          value={config.limit ?? 6}
          onChange={(e) => onConfig({ limit: Number(e.target.value) })}
        />
      </div>
    );
  }

  if (type === "cta") {
    return (
      <div>
        <label className="label">Buttons</label>
        <RowsTable
          columns={[
            { key: "label", label: "Label", placeholder: "Contact Us", width: "26%" },
            { key: "href", label: "Link", placeholder: "/contact or https://..." },
            {
              key: "style",
              label: "Style",
              type: "select",
              width: "8.5rem",
              options: [
                { value: "accent", label: "Accent" },
                { value: "primary", label: "Primary" },
                { value: "outline", label: "Outline" },
              ],
            },
            { key: "newTab", label: "New tab", type: "checkbox", width: "5rem" },
          ]}
          rows={config.buttons || []}
          onChange={(next) => onConfig({ buttons: next })}
          newRow={{ label: "", href: "", style: "accent", newTab: false }}
          addLabel="Add button"
          itemLabel="button"
          max={3}
          emptyText="No buttons."
        />
      </div>
    );
  }

  return null;
}

// List-shaped bodies are edited as a table (components/admin/RowsTable),
// one row per item. A fixed block can name its own format (the homepage's
// figures are "stats"); otherwise the section type decides.
const BODY_FORMAT_BY_TYPE = { list: "lines", cards: "headed", numberedRows: "headed" };

const BODY_COLUMNS = {
  lines: [{ key: "text", label: "Item", placeholder: "One point" }],
  headed: [
    { key: "heading", label: "Heading", placeholder: "Heading", width: "32%" },
    { key: "text", label: "Text", type: "textarea", placeholder: "Text" },
  ],
  distributors: [
    { key: "heading", label: "Country", placeholder: "India", width: "14%" },
    { key: "name", label: "Name", placeholder: "Distributor name", width: "20%" },
    { key: "address", label: "Address", type: "textarea", placeholder: "Street, city, postcode" },
    { key: "phone", label: "Phone", placeholder: "+00 000 000 0000", width: "15%" },
    { key: "email", label: "Email", placeholder: "name@example.com", width: "18%" },
  ],
  regions: [
    { key: "heading", label: "Region", placeholder: "South Asia", width: "32%" },
    { key: "text", label: "Countries", type: "textarea", placeholder: "India, Sri Lanka, Nepal - separated by commas" },
  ],
  stats: [
    { key: "value", label: "Figure", placeholder: "250+", width: "8rem" },
    { key: "label", label: "Caption", placeholder: "Products - or a note, with the figure left empty" },
  ],
};

const NEW_ROW = {
  lines: { text: "" },
  headed: { heading: "", text: "" },
  stats: { value: "", label: "" },
  brands: { heading: "", text: "" },
  regions: { heading: "", text: "" },
  distributors: { heading: "", name: "", address: "", phone: "", email: "" },
};

// The homepage's Top Brands: the most it shows (as in app/(public)/page.js).
const MAX_BRANDS = 6;

// Top Brands rows pick a product from the catalogue (saved by slug) rather
// than typing its name. A row whose product has since been deleted keeps its
// value, flagged, so opening the dialog doesn't silently change it.
function brandColumns(products, rows) {
  const known = new Set(products.map((p) => p.slug));
  const missing = [...new Set(rows.map((r) => r.heading).filter((h) => h && !known.has(h)))];
  return [
    {
      key: "heading",
      label: "Product",
      type: "select",
      width: "40%",
      options: [
        { value: "", label: "Choose a product..." },
        ...products.map((p) => ({ value: p.slug, label: `${p.name}${p.isActive === false ? " (inactive)" : ""}` })),
        ...missing.map((slug) => ({ value: slug, label: `${slug} (not in the catalogue)` })),
      ],
    },
    { key: "text", label: "Tagline", type: "textarea", placeholder: "Optional - the product's short description otherwise" },
  ];
}

// The rows live in their own state while the dialog is open, and the body
// text is written from them on every change. Deriving the rows back from the
// body on each keystroke would trim a space typed at the end of a cell and
// drop a just-added empty row, since the saved text keeps neither.
// `gallery` (News) adds a Photos column, saved apart from the text under each
// row's heading. A row with none shows the event photos the site borrows for it
// (`borrowed`); those are only saved once changed.
function BodyRows({ format, body, onBody, products = [], gallery, borrowed, onGallery }) {
  const [rows, setRows] = useState(() =>
    bodyToRows(format, body).map((row) => (gallery ? { ...row, images: gallery[row.heading?.trim()] || borrowedPhotos(row.heading, borrowed) } : row))
  );
  const brands = format === "brands";
  return (
    <RowsTable
      columns={
        brands
          ? brandColumns(products, rows)
          : gallery
            ? [...BODY_COLUMNS[format], { key: "images", label: "Photos", type: "images", width: "11rem" }]
            : BODY_COLUMNS[format]
      }
      rows={rows}
      onChange={(next) => {
        setRows(next);
        const nextBody = rowsToBody(format, next);
        if (!gallery) return onBody(nextBody);
        const photos = next
          .filter((r) => r.heading?.trim() && r.images?.length && String(r.images) !== String(borrowedPhotos(r.heading, borrowed)))
          .map((r) => [r.heading.trim(), r.images]);
        onGallery(nextBody, Object.fromEntries(photos));
      }}
      newRow={NEW_ROW[format]}
      addLabel={format === "stats" ? "Add figure" : brands ? "Add brand" : format === "regions" ? "Add region" : format === "distributors" ? "Add country" : "Add row"}
      itemLabel={format === "stats" ? "figure" : brands ? "brand" : format === "regions" ? "region" : format === "distributors" ? "country" : "row"}
      max={brands ? MAX_BRANDS : undefined}
      emptyText={brands ? "No brands yet - add the first one." : "No rows yet - add the first one."}
    />
  );
}

export function bodyFormatFor(section, override) {
  return override || BODY_FORMAT_BY_TYPE[section.type] || null;
}

// The fields of one section, laid out for the edit dialog: type, title, body,
// image and the type's own settings. Which appear is driven by the type's
// `fields` in lib/sectionTypes.js, so adding a type there is enough.
//
// `hint` / `hideConfig` / `bodyFormat` are per-block overrides from a fixed
// page (FIXED_PAGE_DEFAULTS in the content admin): what the block does on its
// page, type settings its layout ignores, and how its body is structured.
export function SectionFields({ section, categories, products, editable, hint, hideConfig = false, bodyFormat, photos, gallery, borrowed, rangePhotos, onCategoriesChange, onChange }) {
  const definition = SECTION_TYPES[section.type] || SECTION_TYPES.richText;
  const fields = definition.fields;
  const set = (patch) => onChange({ ...section, ...patch });
  const onConfig = (patch) => set({ config: { ...section.config, ...patch } });
  const format = bodyFormatFor(section, bodyFormat);

  return (
    <div className="space-y-5">
      {hint && <p className="rounded-xl bg-brand-50/70 px-4 py-3 text-sm leading-relaxed text-brand-800">{hint}</p>}

      {editable && (
        <div>
          <label className="label">Section type</label>
          <select className="input" value={section.type} onChange={(e) => set({ type: e.target.value })}>
            {SECTION_TYPE_KEYS.map((key) => (
              <option key={key} value={key}>
                {SECTION_TYPES[key].label}
              </option>
            ))}
          </select>
          <p className="mt-1 text-xs text-ink-soft">{definition.description}</p>
        </div>
      )}

      {fields.includes("title") && (
        <div>
          <label className="label">Title</label>
          <input className="input" value={section.title || ""} onChange={(e) => set({ title: e.target.value })} />
        </div>
      )}

      {fields.includes("body") &&
        (format === "species" ? (
          <div>
            <label className="label">Line under the heading</label>
            <textarea rows={2} className="input resize-y" placeholder="Optional" value={section.body || ""} onChange={(e) => set({ body: e.target.value })} />
          </div>
        ) : format ? (
          <div>
            <label className="label">
              {format === "stats" ? "Figures" : format === "lines" ? "Items" : format === "brands" ? "Brands" : format === "regions" ? "Regions" : format === "distributors" ? "Countries" : "Rows"}
            </label>
            <BodyRows
              key={`${section.key}-${format}`}
              format={format}
              body={section.body}
              products={products}
              onBody={(body) => set({ body })}
              gallery={gallery === "news" || gallery === "rows" ? section.config?.gallery || {} : undefined}
              borrowed={borrowed}
              onGallery={(body, photos) => set({ body, config: { ...section.config, gallery: photos } })}
            />
          </div>
        ) : (
          <div>
            <label className="label">Body</label>
            <textarea
              rows={5}
              className="input resize-y"
              value={section.body || ""}
              onChange={(e) => set({ body: e.target.value })}
            />
            {!hint && BODY_HINT[section.type] && <p className="mt-1 text-xs text-ink-soft">{BODY_HINT[section.type]}</p>}
          </div>
        ))}

      {fields.includes("image") && (
        <div>
          <label className="label">Image</label>
          <ImagePicker value={section.image || ""} onChange={(image) => set({ image })} />
        </div>
      )}

      {photos?.map((photo) => (
        <div key={photo.key}>
          <label className="label">{photo.label}</label>
          <ImagePicker
            value={section.config?.photos?.[photo.key] || ""}
            onChange={(url) => onConfig({ photos: { ...section.config?.photos, [photo.key]: url || "" } })}
          />
        </div>
      ))}

      {format === "species" && <SpeciesEditor config={section.config || {}} categories={categories} onConfig={onConfig} onCategoriesChange={onCategoriesChange} />}

      {rangePhotos && section.type === "categoryGrid" && <RangePhotosEditor config={section.config || {}} categories={categories} homeRanges={rangePhotos} onConfig={onConfig} />}

      {!hideConfig && <ConfigFields section={section} categories={categories} onConfig={onConfig} gallery={gallery === "events"} />}
    </div>
  );
}

const MAX_VIDEOS = 12;

// The Videos section's list. Each link is checked as it is typed with the same
// parser the server validates with (lib/youtube.js), so a bad link is flagged
// here - with the reason - before Save refuses it.
function VideoItemsEditor({ config, onConfig }) {
  const items = config.items || [];
  const setItem = (i, patch) => onConfig({ items: items.map((it, idx) => (idx === i ? { ...it, ...patch } : it)) });
  const move = (from, to) => {
    const next = [...items];
    [next[from], next[to]] = [next[to], next[from]];
    onConfig({ items: next });
  };
  const addVideo = () => onConfig({ items: [...items, { url: "", title: "", text: "" }] });

  return (
    <div className="space-y-4">
      <div className="sm:w-64">
        <label className="label">Layout</label>
        <select className="input" value={config.layout || "grid"} onChange={(e) => onConfig({ layout: e.target.value })}>
          <option value="grid">Grid of equal videos</option>
          <option value="featured">First video large, the rest below</option>
        </select>
      </div>

      <div>
        <div className="flex items-center justify-between">
          <label className="label mb-0">
            Videos <span className="font-normal text-ink-soft">({items.length}/{MAX_VIDEOS})</span>
          </label>
          {items.length > 0 && items.length < MAX_VIDEOS && (
            <button type="button" className="btn-ghost text-xs" onClick={addVideo}>
              <Plus size={14} /> Add video
            </button>
          )}
        </div>
        <p className="mt-1 text-xs text-ink-soft">
          Paste the link from YouTube&apos;s Share button or the address bar. Videos play from YouTube; nothing is uploaded here.
        </p>

        {items.length === 0 && (
          <button
            type="button"
            onClick={addVideo}
            className="mt-3 flex w-full flex-col items-center gap-1.5 rounded-xl border-2 border-dashed border-brand-200 px-4 py-6 text-sm text-ink-soft transition hover:border-brand-300 hover:bg-brand-50/50"
          >
            <PlayCircle size={22} className="text-brand-400" />
            Add the first video
          </button>
        )}

        <div className="mt-3 space-y-3">
          {items.map((item, i) => {
            const video = parseYouTubeUrl(item.url);
            const typed = Boolean(item.url?.trim());
            return (
              <div key={i} className="rounded-xl border border-brand-100 p-4">
                <div className="mb-3 flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wide text-ink-soft">Video {i + 1}</span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      aria-label={`Move video ${i + 1} up`}
                      disabled={i === 0}
                      onClick={() => move(i, i - 1)}
                      className="rounded-lg p-1.5 text-ink-soft hover:bg-brand-50 disabled:opacity-30"
                    >
                      <ChevronUp size={14} />
                    </button>
                    <button
                      type="button"
                      aria-label={`Move video ${i + 1} down`}
                      disabled={i === items.length - 1}
                      onClick={() => move(i, i + 1)}
                      className="rounded-lg p-1.5 text-ink-soft hover:bg-brand-50 disabled:opacity-30"
                    >
                      <ChevronDown size={14} />
                    </button>
                    <button
                      type="button"
                      aria-label={`Remove video ${i + 1}`}
                      onClick={() => onConfig({ items: items.filter((_, idx) => idx !== i) })}
                      className="rounded-lg p-1.5 text-ink-soft hover:bg-red-50 hover:text-red-600"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-[160px_minmax(0,1fr)]">
                  {/* The thumbnail confirms it is the right video. */}
                  <div className="relative aspect-video overflow-hidden rounded-lg bg-mist-100">
                    {video ? (
                      // eslint-disable-next-line @next/next/no-img-element -- YouTube's thumbnail CDN
                      <img src={youTubeThumbnailUrl(video.id)} alt="" className="h-full w-full object-cover" />
                    ) : (
                      <span className="flex h-full w-full items-center justify-center text-brand-300">
                        <PlayCircle size={24} />
                      </span>
                    )}
                  </div>
                  <div className="space-y-2.5">
                    <div>
                      <input
                        className={clsx(
                          "input",
                          typed && !video && "border-red-300 ring-2 ring-red-100",
                          video && "border-accent-300"
                        )}
                        placeholder="https://www.youtube.com/watch?v=..."
                        value={item.url || ""}
                        onChange={(e) => setItem(i, { url: e.target.value })}
                        aria-label={`Video ${i + 1} YouTube link`}
                        aria-invalid={typed && !video}
                        inputMode="url"
                      />
                      {typed &&
                        (video ? (
                          <p className="mt-1 flex items-center gap-1 text-xs font-medium text-accent-700">
                            <CheckCircle2 size={12} /> YouTube video found
                            {video.start ? `, starts at ${formatStart(video.start)}` : ""}
                          </p>
                        ) : (
                          <p className="mt-1 flex items-center gap-1 text-xs font-medium text-red-600">
                            <AlertCircle size={12} className="shrink-0" /> This isn&apos;t a link to one video. Open the
                            video on YouTube and copy its link (Share → Copy), e.g. youtube.com/watch?v=… or youtu.be/….
                          </p>
                        ))}
                    </div>
                    <input
                      className="input"
                      placeholder="Title (optional)"
                      value={item.title || ""}
                      onChange={(e) => setItem(i, { title: e.target.value })}
                      aria-label={`Video ${i + 1} title`}
                    />
                    <textarea
                      rows={2}
                      className="input resize-none"
                      placeholder="Caption (optional)"
                      value={item.text || ""}
                      onChange={(e) => setItem(i, { text: e.target.value })}
                      aria-label={`Video ${i + 1} caption`}
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function formatStart(seconds) {
  const m = Math.floor(seconds / 60);
  const s = String(seconds % 60).padStart(2, "0");
  return `${m}:${s}`;
}
