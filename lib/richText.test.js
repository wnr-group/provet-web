const test = require("node:test");
const assert = require("node:assert");
const { parseInline, parseBrochure, toSource, isMarked, stripMarkup, namePattern, boldName } = require("./richText");

test("inline marks nest and leave other text alone", () => {
  assert.deepEqual(parseInline("**A 1^{st}** ClO_{2} 2 x 10^{9}"), [
    { tag: "strong", children: ["A 1", { tag: "sup", children: ["st"] }] },
    " ClO",
    { tag: "sub", children: ["2"] },
    " 2 x 10",
    { tag: "sup", children: ["9"] },
  ]);
});

test("bold italic is both", () => {
  assert.deepEqual(parseInline("***x***"), [{ tag: "strong", children: [{ tag: "em", children: ["x"] }] }]);
});

test("tables fold merged cells into their neighbours", () => {
  const [table] = parseBrochure("| A | B | > |\n| ^ | c | d |\n|---|---|---|\n| e | f | g |\n| ^ | h | i |");
  assert.equal(table.head.length, 2);
  assert.deepEqual(table.head[0].map((c) => [c.text, c.colSpan, c.rowSpan]), [["A", 1, 2], ["B", 2, 1]]);
  assert.equal(table.body[0][0].rowSpan, 2);
  assert.equal(table.body[1].length, 2);
});

test("the product name is bold however the text writes it, beside the text's own bold", () => {
  const bold = (text, name) => boldName([{ type: "paragraph", text }], name)[0].text;
  assert.equal(bold("**BACTIPHAGE - EC** kills **APEC**", "BACTIPHAGE-EC"), "**BACTIPHAGE - EC** kills **APEC**");
  assert.equal(bold("TYLORATE^{®} FP10 is new", "TYLORATE-FP10"), "**TYLORATE^{®} FP10** is new");
  assert.equal(bold("BACTOMAX is fermented", "BACTOMAX 150"), "**BACTOMAX** is fermented");
  assert.equal(bold("AVIGRA DM and AVIGRAL", "AVIGRA"), "**AVIGRA** DM and AVIGRAL");
  assert.deepEqual("Use Ermisol FS 20 daily".split(namePattern("ERMISOL FS20")), ["Use ", "Ermisol FS 20", " daily"]);
});

test("marked text reads back the same, and plain words can be taken from it", () => {
  const blocks = parseBrochure("## Usage\n\nIntro\n\n- one\n-- two\n\n= **Meat** | : 1 day\n\n| a | b |\n|---|---|\n| c | d |");
  assert.deepEqual(parseBrochure(toSource(blocks)), blocks);
  assert.equal(isMarked("Plain text, 10% w/w"), false);
  assert.equal(stripMarkup("**AVIGRA** is 2x10^{7}\n\n- *E. coli*"), "AVIGRA is 2x107 E. coli");
});
