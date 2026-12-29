const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");
const { parseInline, parseBrochure, brochureParts, namePattern, boldName, brochureFor } = require("./brochureText");

test("inline marks nest and leave other text alone", () => {
  assert.deepEqual(parseInline("**A 1^{st}** ClO_{2} 2 x 10^{9}"), [
    { tag: "strong", children: ["A 1", { tag: "sup", children: ["st"] }] },
    " ClO",
    { tag: "sub", children: ["2"] },
    " 2 x 10",
    { tag: "sup", children: ["9"] },
  ]);
});

test("tables fold merged cells into their neighbours", () => {
  const [table] = parseBrochure("| A | B | > |\n| ^ | c | d |\n|---|---|---|\n| e | f | g |\n| ^ | h | i |");
  assert.equal(table.head.length, 2);
  assert.deepEqual(table.head[0].map((c) => [c.text, c.colSpan, c.rowSpan]), [["A", 1, 2], ["B", 2, 1]]);
  assert.equal(table.body[0][0].rowSpan, 2);
  assert.equal(table.body[1].length, 2);
});

test("every brochure file parses, with balanced marks and even tables", () => {
  const dir = path.join(__dirname, "..", "content", "brochures", "avinova");
  for (const file of fs.readdirSync(dir)) {
    const source = fs.readFileSync(path.join(dir, file), "utf8");
    assert.ok(brochureFor(file.replace(/\.txt$/, "")).length, file);
    for (const line of source.split(/\r?\n/)) {
      const flat = (nodes) => nodes.map((n) => (typeof n === "string" ? n : flat(n.children))).join("");
      for (const part of line.split("|")) assert.doesNotMatch(flat(parseInline(part)), /\*\*|\^\{|_\{/, `${file}: ${line}`);
    }
    for (const block of parseBrochure(source).filter((b) => b.type === "table")) {
      const width = (row) => row.reduce((n, c) => n + c.colSpan, 0);
      const full = width([...block.head, ...block.body][0]);
      for (const row of [...block.head, ...block.body]) assert.ok(width(row) <= full, `${file}: ragged table`);
    }
  }
});

test("an unknown or unsafe slug has no brochure", () => {
  assert.equal(brochureFor("no-such-product"), null);
  assert.equal(brochureFor("../../package"), null);
});

test("each part of the page takes only the sections headed for it", () => {
  const intro = "X is a long enough opening sentence to be the description rather than one of the cover's taglines.";
  const parts = brochureParts(
    parseBrochure(
      `Tagline\n${intro}\n## COMPOSITION:\nX 10 %\n## Advantages of usage\nfaster\n## Indications\nfever\n## Recommended Usage\n5 ml\n## Withdrawal Period\n= **Meat** | : 1 day\n= **Eggs** | Nil\n## Pack\n- 1 kg\n## Mode of Action\nbinds`
    )
  );
  const texts = (list) => list.map((b) => b.text);
  assert.deepEqual(texts(parts.description), [intro]);
  assert.deepEqual(texts(parts.composition), ["X 10 %"]);
  assert.deepEqual(texts(parts.uses), ["Advantages of usage", "faster"]);
  assert.deepEqual(texts(parts.dosage), ["Recommended Usage", "5 ml"]);
  assert.equal(parts.withdrawal, "Meat : 1 day; Eggs: Nil");
  assert.equal(parts.pack, "1 kg");
});

test("indications stand in where there are no features or benefits", () => {
  const { uses, description } = brochureParts(parseBrochure("## Indications\nfever"));
  assert.equal(uses[1].text, "fever");
  assert.equal(description, undefined);
});

test("a description comes from the brochure even without a heading for it", () => {
  const first = (source) => brochureParts(parseBrochure(source)).description[0].text;
  assert.equal(first("**A Title Line**\n## Pack\n1 kg"), "**A Title Line**");
  assert.equal(first("## Composition\nX\n## Mode of Action\nbinds"), "binds");
  const dir = path.join(__dirname, "..", "content", "brochures", "avinova");
  for (const file of fs.readdirSync(dir)) assert.ok(brochureParts(brochureFor(file.slice(0, -4))).description, file);
});

test("bold italic is both", () => {
  assert.deepEqual(parseInline("***x***"), [{ tag: "strong", children: [{ tag: "em", children: ["x"] }] }]);
});

test("the product name is bold however the text writes it, beside the brochure's own bold", () => {
  const bold = (text, name) => boldName([{ type: "paragraph", text }], name)[0].text;
  assert.equal(bold("**BACTIPHAGE - EC** kills **APEC**", "BACTIPHAGE-EC"), "**BACTIPHAGE - EC** kills **APEC**");
  assert.equal(bold("TYLORATE^{®} FP10 is new", "TYLORATE-FP10"), "**TYLORATE^{®} FP10** is new");
  assert.equal(bold("BACTOMAX is fermented", "BACTOMAX 150"), "**BACTOMAX** is fermented");
  assert.equal(bold("AVIGRA DM and AVIGRAL", "AVIGRA"), "**AVIGRA** DM and AVIGRAL");
  assert.deepEqual("Use Ermisol FS 20 daily".split(namePattern("ERMISOL FS20")), ["Use ", "Ermisol FS 20", " daily"]);
});

test("a section saved as text reads back the same, and plain words can be taken from it", () => {
  const { toSource, isMarked, stripMarkup } = require("./richText");
  const dir = require("node:path").join(process.cwd(), "content", "brochures", "avinova");
  for (const file of require("node:fs").readdirSync(dir)) {
    const parts = brochureParts(brochureFor(file.replace(/\.txt$/, "")));
    for (const key of ["description", "composition", "uses", "dosage"]) {
      if (parts[key]) assert.deepEqual(parseBrochure(toSource(parts[key])), parts[key], `${file} ${key}`);
    }
  }
  assert.equal(isMarked("Plain text, 10% w/w"), false);
  assert.equal(stripMarkup("**AVIGRA** is 2x10^{7}\n\n- *E. coli*"), "AVIGRA is 2x107 E. coli");
});

test("the Blunova brochures parse, with no ragged table, and fill the page", () => {
  const { brochureSlugs } = require("./brochureText");
  for (const slug of brochureSlugs("blunova")) {
    const blocks = brochureFor(slug);
    const parts = brochureParts(blocks);
    for (const key of ["dosage", "pack"]) assert.ok(parts[key], `${slug} ${key}`);
    for (const table of blocks.filter((block) => block.type === "table")) {
      const width = (row) => row.reduce((n, cell) => n + cell.colSpan, 0);
      assert.equal(width(table.head[0]), width(table.body[0]), slug);
    }
  }
});
