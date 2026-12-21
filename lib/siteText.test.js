const test = require("node:test");
const assert = require("node:assert/strict");
const { SITE_TEXT_GROUPS, SITE_TEXT_DEFAULTS, cleanSiteText, makeText, NAV_KEYS, THEME_KEYS } = require("./siteText");
const { placeOf } = require("./siteTextPlacement");
const { contentPages } = require("./navigation");
const { builtInSectionKeys } = require("./fixedPages");

test("every key is used once and has a default", () => {
  const keys = SITE_TEXT_GROUPS.flatMap((g) => g.fields.map((f) => f[0]));
  assert.equal(new Set(keys).size, keys.length);
  for (const key of keys) assert.equal(typeof SITE_TEXT_DEFAULTS[key], "string", key);
  for (const key of [...Object.values(NAV_KEYS), ...Object.values(THEME_KEYS)]) assert.ok(SITE_TEXT_DEFAULTS[key], key);
});

test("every key can be edited somewhere in Website Content", () => {
  const pages = new Set([...contentPages().map((p) => p.key), "products"]);
  for (const key of Object.keys(SITE_TEXT_DEFAULTS)) {
    const place = placeOf(key);
    assert.ok(place && pages.has(place.page), key);
    // A section must be one the page's editor always lists.
    if (place.block) assert.ok(builtInSectionKeys(place.page).includes(place.block), key);
  }
});

test("only changed, known values are kept", () => {
  assert.deepEqual(
    cleanSiteText({ "header.enquire": " Ask us ", "nav.home": "Home", "nav.about": "  ", nonsense: "x", "nav.media": 4 }),
    { "header.enquire": "Ask us" }
  );
});

test("the admin's wording wins, and placeholders are filled", () => {
  const t = makeText({ "nav.allRange": "Every {name} item" });
  assert.equal(t("nav.allRange", { name: "Avinova" }), "Every Avinova item");
  assert.equal(t("nav.home"), "Home");
});
