import { Fragment } from "react";
import { ProductText } from "@/components/ui/ChemText";
import { isMarked, parseBrochure, parseInline } from "@/lib/richText";

// Formatted product text, keeping a brochure's headings, lists, aligned
// composition rows and tables (see lib/richText.js). It is set in the
// page's own text font, with the brochure's bold, superscripts and subscripts;
// its italic is not carried over.

function inline(nodes) {
  return nodes.map((node, i) => {
    if (typeof node === "string") return <Fragment key={i}>{node}</Fragment>;
    const Tag = node.tag;
    const children = inline(node.children);
    if (Tag === "strong") return <Tag key={i} className="font-semibold text-ink">{children}</Tag>;
    if (Tag === "em") return <Fragment key={i}>{children}</Fragment>;
    return <Tag key={i} className="text-[0.7em] leading-none">{children}</Tag>;
  });
}

const line = (text) => inline(parseInline(text));

function Block({ block }) {
  if (block.type === "heading") {
    return (
      <h3 className="!mt-5 font-sans font-semibold text-ink first:!mt-0">
        {line(block.text)}
      </h3>
    );
  }
  if (block.type === "subheading") {
    return <h4 className="!mt-4 font-sans font-semibold text-ink first:!mt-0">{line(block.text)}</h4>;
  }
  if (block.type === "list") {
    return (
      <ul className="space-y-2">
        {block.items.map((item, i) => (
          <li key={i} className={`flex items-start gap-3 ${item.depth > 1 ? "ml-5" : ""}`}>
            <span
              aria-hidden="true"
              className={`mt-[0.62em] h-1.5 w-1.5 shrink-0 rounded-full ${item.depth > 1 ? "ring-1 ring-accent-500" : "bg-accent-500"}`}
            />
            <span className="min-w-0 flex-1">{line(item.text)}</span>
          </li>
        ))}
      </ul>
    );
  }
  if (block.type === "pairs") {
    return (
      <dl className="grid grid-cols-[minmax(0,max-content)_minmax(0,1fr)] gap-x-6 gap-y-1">
        {block.items.map((item, i) => (
          <Fragment key={i}>
            <dt>{line(item.label)}</dt>
            <dd>{line(item.value)}</dd>
          </Fragment>
        ))}
      </dl>
    );
  }
  if (block.type === "table") {
    const rows = (list, Cell, className) =>
      list.map((row, r) => (
        <tr key={r}>
          {row.map((cell, c) => (
            <Cell key={c} colSpan={cell.colSpan} rowSpan={cell.rowSpan} className={className}>
              {line(cell.text)}
            </Cell>
          ))}
        </tr>
      ));
    return (
      // Wide tables scroll inside their own box on a phone.
      <div className="overflow-x-auto" tabIndex={0}>
        <table className="w-full border-collapse text-sm">
          <thead>{rows(block.head, "th", "border border-brand-100 bg-mist-50 px-2.5 py-1.5 text-left align-middle font-semibold text-ink")}</thead>
          <tbody>{rows(block.body, "td", "border border-brand-100 px-2.5 py-1.5 align-top")}</tbody>
        </table>
      </div>
    );
  }
  return <p>{line(block.text)}</p>;
}

export default function BrochureText({ blocks }) {
  return (
    <div className="space-y-3">
      {blocks.map((block, i) => (
        <Block key={i} block={block} />
      ))}
    </div>
  );
}

/** A product field: laid out if it is formatted, otherwise as plain text. */
export function RichText({ text }) {
  return isMarked(text) ? <BrochureText blocks={parseBrochure(text)} /> : <ProductText text={text} />;
}
