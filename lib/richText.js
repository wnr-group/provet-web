// Formatted product text: the small markup a product's description, composition,
// uses and dosage may be written in (Admin > Products), keeping the structure
// of the printed brochures.
//
//   ## HEADING          ### Subheading
//   - bullet            -- nested bullet
//   = label | value     an aligned list such as a composition
//   | cell | cell |     a table; the first row is its header, as are rows before
//                       a "|---|" line. A cell of just ">" joins the cell to its
//                       left, "^" the cell above.
//   **bold**  *italic*  ^{superscript}  _{subscript}
//
// Any other line is a paragraph of its own; blank lines are ignored.

const INLINE = /\*\*(.+?)\*\*(?!\*)|\*(?![\s*])((?:\*\*[^*]+\*\*|[^*])+?)(?<!\s)\*|\^\{(.+?)\}|_\{(.+?)\}/;

/** A line as strings and { tag, children } nodes. */
function parseInline(text) {
  const out = [];
  let rest = String(text);
  let match;
  while ((match = INLINE.exec(rest))) {
    if (match.index) out.push(rest.slice(0, match.index));
    const i = match.slice(1).findIndex((group) => group !== undefined);
    out.push({ tag: ["strong", "em", "sup", "sub"][i], children: parseInline(match[i + 1]) });
    rest = rest.slice(match.index + match[0].length);
  }
  if (rest) out.push(rest);
  return out;
}

const cells = (line) => line.replace(/^\||\|$/g, "").split("|").map((c) => c.trim());

// Rows of { text, colSpan, rowSpan }, with the ">" and "^" cells folded into
// the cell they extend.
function buildTable(lines) {
  const rule = lines.findIndex((l) => /^\|[\s|:-]+\|$/.test(l));
  const headRows = rule === -1 ? 1 : rule;
  const grid = [];
  const rows = lines
    .filter((_, i) => i !== rule)
    .map((line, r) => {
      grid[r] = [];
      const row = [];
      cells(line).forEach((text, c) => {
        if (text === ">" && c > 0) {
          const cell = grid[r][c - 1];
          // Only the row that owns the cell widens it.
          if (row.includes(cell)) cell.colSpan += 1;
          grid[r][c] = cell;
        } else if (text === "^" && r > 0) {
          const cell = grid[r - 1][c];
          if (grid[r][c - 1] !== cell) cell.rowSpan += 1;
          grid[r][c] = cell;
        } else {
          const cell = { text, colSpan: 1, rowSpan: 1 };
          grid[r][c] = cell;
          row.push(cell);
        }
      });
      return row;
    });
  return { type: "table", head: rows.slice(0, headRows), body: rows.slice(headRows), source: lines };
}

/** The markup as a list of blocks. */
function parseBrochure(source) {
  const blocks = [];
  let table = [];
  const flush = () => {
    if (table.length) blocks.push(buildTable(table));
    table = [];
  };
  const group = (type, item, line) => {
    const last = blocks[blocks.length - 1];
    if (last?.type === type) {
      last.items.push(item);
      last.source.push(line);
    } else blocks.push({ type, items: [item], source: [line] });
  };

  for (const raw of String(source).split(/\r?\n/)) {
    const line = raw.trim();
    if (line.startsWith("|")) {
      table.push(line);
      continue;
    }
    flush();
    if (!line) continue;
    let m;
    if ((m = line.match(/^(##|###)\s+(.*)$/))) blocks.push({ type: m[1] === "##" ? "heading" : "subheading", text: m[2], source: [line] });
    else if ((m = line.match(/^(-{1,2})\s+(.*)$/))) group("list", { depth: m[1].length, text: m[2] }, line);
    else if ((m = line.match(/^=\s+(.*)$/))) {
      const [label, ...value] = m[1].split("|").map((s) => s.trim());
      group("pairs", { label, value: value.join(" | ") }, line);
    } else blocks.push({ type: "paragraph", text: line, source: [line] });
  }
  flush();
  return blocks;
}

/** Blocks back as the text they were read from. */
const toSource = (blocks) => blocks.map((block) => block.source.join("\n")).join("\n\n");

const MARKUP = /^(#{2,3}\s|-{1,2}\s|=\s|\|)|\*\*.+?\*\*|\*(?![\s*])[^*]*[^\s*]\*|\^\{|_\{/m;

/** Whether the text uses the markup; plain text is shown as it is typed. */
const isMarked = (text) => MARKUP.test(String(text ?? ""));

/** The words alone, on one line each, for cards, search results and previews. */
function stripMarkup(text) {
  if (!isMarked(text)) return text;
  const flat = (node) => (typeof node === "string" ? node : node.children.map(flat).join(""));
  return String(text)
    .split(/\r?\n/)
    .map((line) => line.trim().replace(/^(#{2,3}|-{1,2}|=)\s+/, "").replace(/^\||\|$/g, "").replace(/\s*\|\s*/g, " "))
    .map((line) => parseInline(line).map(flat).join(""))
    .filter((line) => line && !/^[\s:-]+$/.test(line))
    .join(" ");
}

// Finds a product's name however the text spaces or marks it: "BACTIPHAGE-EC"
// also matches "BACTIPHAGE - EC", "TYLORATE FP10" matches "TYLORATE^{®} FP10".
// A numbered name also matches without its number ("BACTOMAX 150", "BACTOMAX").
// One capture group, so String.split keeps the names at the odd places.
function namePattern(name) {
  const forms = [String(name), String(name).replace(/[\s-]+\d+$/, "")];
  const letters = forms.map((form) => form.match(/[\p{L}\p{N}]/gu)).filter(Boolean);
  if (!letters.length) return null;
  const gap = "(?:[\\s\\-™®]|\\^\\{[^}]*\\})*";
  return new RegExp(`(?<![\\p{L}\\p{N}])((?:${letters.map((form) => form.join(gap)).join("|")})(?:™|®|\\^\\{[^}]*\\})?)(?![\\p{L}\\p{N}])`, "giu");
}

/** The blocks with the product's name bold too, beside the brochure's own bold. */
function boldName(blocks, name) {
  const pattern = namePattern(name);
  // Split on what is already bold (the odd places), so it is not marked twice.
  const mark = (text) =>
    pattern
      ? text
          .split(/(\*\*.+?\*\*(?!\*))/)
          .map((part, i) => (i % 2 ? part : part.replace(pattern, "**$1**")))
          .join("")
      : text;
  return blocks.map((block) => {
    if (block.type === "paragraph") return { ...block, text: mark(block.text) };
    if (block.type === "list") return { ...block, items: block.items.map((item) => ({ ...item, text: mark(item.text) })) };
    return block;
  });
}

module.exports = { parseInline, parseBrochure, toSource, isMarked, stripMarkup, namePattern, boldName };
