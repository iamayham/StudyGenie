// Renders the small Markdown subset the AI uses (headings, lists, bold,
// italic, inline code and code blocks) as React elements. No HTML from the
// model is ever injected, so this is safe to use on AI output.

const INLINE_PATTERN = /(\*\*[^*\n]+\*\*|__[^_\n]+__|`[^`\n]+`|\*[^*\s][^*\n]*\*)/g;

function renderInline(text, keyPrefix) {
  const parts = text.split(INLINE_PATTERN).filter((part) => part !== "");
  return parts.map((part, idx) => {
    const key = `${keyPrefix}-${idx}`;
    if ((part.startsWith("**") && part.endsWith("**")) || (part.startsWith("__") && part.endsWith("__"))) {
      return (
        <strong key={key} className="font-semibold text-slate-900">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith("`") && part.endsWith("`")) {
      return (
        <code key={key} className="rounded bg-slate-100 px-1 py-0.5 font-mono text-[0.9em] text-violet-700" dir="ltr">
          {part.slice(1, -1)}
        </code>
      );
    }
    if (part.length > 2 && part.startsWith("*") && part.endsWith("*")) {
      return <em key={key}>{part.slice(1, -1)}</em>;
    }
    return <span key={key}>{part}</span>;
  });
}

function parseBlocks(text) {
  const lines = String(text || "").replace(/\r\n/g, "\n").split("\n");
  const blocks = [];
  let paragraph = [];
  let list = null;
  let code = null;

  const flushParagraph = () => {
    if (paragraph.length) {
      blocks.push({ type: "paragraph", text: paragraph.join("\n") });
      paragraph = [];
    }
  };
  const flushList = () => {
    if (list) {
      blocks.push(list);
      list = null;
    }
  };

  lines.forEach((rawLine) => {
    if (code) {
      if (/^\s*```/.test(rawLine)) {
        blocks.push(code);
        code = null;
      } else {
        code.lines.push(rawLine);
      }
      return;
    }

    const line = rawLine.trim();
    const fence = line.match(/^```\s*([\w+-]*)/);
    if (fence) {
      flushParagraph();
      flushList();
      code = { type: "code", language: fence[1] || "", lines: [] };
      return;
    }

    if (!line) {
      flushParagraph();
      flushList();
      return;
    }

    if (/^([-*_])\1{2,}$/.test(line)) {
      flushParagraph();
      flushList();
      blocks.push({ type: "rule" });
      return;
    }

    const heading = line.match(/^(#{1,6})\s+(.*)$/);
    if (heading) {
      flushParagraph();
      flushList();
      blocks.push({ type: "heading", level: heading[1].length, text: heading[2].replace(/#+$/, "").trim() });
      return;
    }

    const bullet = line.match(/^[-*•+]\s+(.*)$/);
    const numbered = line.match(/^(\d+)[.)]\s+(.*)$/);
    if (bullet || numbered) {
      flushParagraph();
      const ordered = Boolean(numbered);
      if (!list || list.ordered !== ordered) {
        flushList();
        list = { type: "list", ordered, start: ordered ? Number(numbered[1]) : 1, items: [] };
      }
      list.items.push(ordered ? numbered[2] : bullet[1]);
      return;
    }

    // A continuation line that belongs to the previous list item.
    if (list && /^\s{2,}\S/.test(rawLine)) {
      list.items[list.items.length - 1] += ` ${line}`;
      return;
    }

    flushList();
    paragraph.push(line);
  });

  if (code) blocks.push(code);
  flushParagraph();
  flushList();
  return blocks;
}

export default function FormattedText({ text, className = "", tone = "default" }) {
  const blocks = parseBlocks(text);
  const headingColor = tone === "bubble" ? "text-slate-900" : "text-slate-900";

  return (
    <div className={`space-y-3 ${className}`} dir="auto">
      {blocks.map((block, idx) => {
        const key = `block-${idx}`;
        if (block.type === "heading") {
          const size = block.level <= 2 ? "text-base" : "text-[15px]";
          return (
            <h3 key={key} className={`pt-1 font-semibold ${size} ${headingColor}`} dir="auto">
              {renderInline(block.text, key)}
            </h3>
          );
        }
        if (block.type === "list") {
          const ListTag = block.ordered ? "ol" : "ul";
          return (
            <ListTag
              key={key}
              start={block.ordered ? block.start : undefined}
              className={`space-y-1 ps-5 ${block.ordered ? "list-decimal" : "list-disc"}`}
              dir="auto"
            >
              {block.items.map((item, itemIdx) => (
                <li key={`${key}-item-${itemIdx}`}>{renderInline(item, `${key}-${itemIdx}`)}</li>
              ))}
            </ListTag>
          );
        }
        if (block.type === "code") {
          return (
            <pre
              key={key}
              dir="ltr"
              className="overflow-x-auto rounded-xl bg-slate-900 p-3 text-left font-mono text-xs leading-relaxed text-slate-100"
            >
              <code>{block.lines.join("\n")}</code>
            </pre>
          );
        }
        if (block.type === "rule") {
          return <hr key={key} className="border-slate-200" />;
        }
        return (
          <p key={key} dir="auto" className="whitespace-pre-line">
            {renderInline(block.text, key)}
          </p>
        );
      })}
    </div>
  );
}
