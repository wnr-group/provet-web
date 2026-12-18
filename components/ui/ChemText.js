import { Fragment } from "react";

// Product copy is plain text from the admin, so chemical formulas arrive as
// "Fe2O3" or "H2S". This sets the digits of the formulas the catalogue uses as
// subscripts (Fe₂O₃, H₂S) and the charges on ions as superscripts (SO₃²⁻).
//
// It matches a fixed list of formulas, not a pattern: a pattern for "capital
// letters followed by digits" would also catch product names such as SP10 and
// SP50. A formula is only matched as a whole word (not inside another word),
// longest first, so CaCO3 is not read as CO3. Text already written with
// subscript characters (ClO₂) passes through untouched. Add a formula here when
// the catalogue gains one.
const FORMULAS = [
  "Al2O3", "Fe2O3", "SiO2", "P2O5", "K2O", "MgO", "CaO", "CaCO3", "CuSO4", "ZnSO4", "FeSO4", "MnSO4",
  "H2O2", "H2O", "H2S", "H2SO4", "HCl", "HCO3", "NH3", "NH4", "NO2", "NO3", "CO2", "CO3", "SO4", "SO3", "PO4", "ClO2", "O2", "N2",
];

// Ions written without their charge marks: "S2-", "S2O32-", "SO32". The digits
// after the last element are the subscript and the final digit and sign the
// charge, so each is spelled out.
const IONS = [
  { text: "S2O32-", parts: [["S"], ["2", "sub"], ["O"], ["3", "sub"], ["2-", "sup"]] },
  { text: "SO32-", parts: [["SO"], ["3", "sub"], ["2-", "sup"]] },
  { text: "SO32", parts: [["SO"], ["3", "sub"], ["2-", "sup"]] },
  { text: "S2-", parts: [["S"], ["2-", "sup"]] },
];

const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const TOKENS = [...IONS.map((i) => i.text), ...FORMULAS].sort((a, b) => b.length - a.length);
// Not preceded by a letter or digit, and not followed by one (so "SP10" and
// "H2Os" are left alone); a minus sign may follow an ion.
// (No lookbehind: older Safari cannot parse one, which would break the page.)
const MATCHER = new RegExp(`(^|[^A-Za-z0-9])(${TOKENS.map(escape).join("|")})(?![A-Za-z0-9])`, "g");

function partsOf(token) {
  const ion = IONS.find((i) => i.text === token);
  if (ion) return ion.parts;
  // Letters stay, each run of digits is a subscript.
  return token.match(/[A-Za-z]+|\d+/g).map((p) => (/\d/.test(p) ? [p, "sub"] : [p]));
}

/** The text as React nodes, with chemical formulas set properly. */
export function chem(text) {
  const value = String(text ?? "");
  const out = [];
  let last = 0;
  let key = 0;
  for (const m of value.matchAll(MATCHER)) {
    const token = m[2];
    const start = m.index + m[1].length;
    // A formula with no digit (HCl, MgO, CaO) needs no change.
    if (!/\d/.test(token)) continue;
    if (start > last) out.push(value.slice(last, start));
    out.push(
      <Fragment key={key++}>
        {partsOf(token).map(([s, kind], i) =>
          kind === "sub" ? <sub key={i} className="text-[0.7em] leading-none">{s}</sub>
          : kind === "sup" ? <sup key={i} className="text-[0.7em] leading-none">{s.replace("-", "\u207B")}</sup>
          : <Fragment key={i}>{s}</Fragment>
        )}
      </Fragment>
    );
    last = start + token.length;
  }
  if (last < value.length) out.push(value.slice(last));
  return out;
}

const BULLET = /^\s*[•●▪·]\s*/;

/**
 * Long product copy as paragraphs and bullet lists. Blank lines separate
 * blocks; a run of "•" lines becomes one list whose bullets hang, so a wrapped
 * line lines up under the text rather than under the dot; other lines keep
 * their line breaks. Chemical formulas are set properly in all of it.
 */
export function ProductText({ text, className = "" }) {
  const blocks = String(text ?? "")
    .split(/\n\s*\n/)
    .map((b) => b.split("\n").filter((l) => l.trim()))
    .filter((b) => b.length);

  return (
    <div className={`space-y-3 text-left ${className}`}>
      {blocks.map((lines, bi) => {
        const groups = [];
        for (const line of lines) {
          const bullet = BULLET.test(line);
          const prev = groups[groups.length - 1];
          if (prev && prev.bullet === bullet) prev.lines.push(line);
          else groups.push({ bullet, lines: [line] });
        }
        return groups.map((g, gi) =>
          g.bullet ? (
            <ul key={`${bi}-${gi}`} className="space-y-2">
              {g.lines.map((line, li) => (
                <li key={li} className="flex items-start gap-3">
                  <span aria-hidden="true" className="mt-[0.62em] h-1.5 w-1.5 shrink-0 rounded-full bg-accent-500" />
                  <span className="min-w-0 flex-1">{chem(line.replace(BULLET, "").trim())}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p key={`${bi}-${gi}`} className="whitespace-pre-line">{chem(g.lines.map((l) => l.trim()).join("\n"))}</p>
          )
        );
      })}
    </div>
  );
}
