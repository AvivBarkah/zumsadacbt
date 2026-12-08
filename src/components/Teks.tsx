import React from "react";
import DOMPurify from "isomorphic-dompurify";
import katex from "katex";

const ARAB = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/g;
const ARAB_RUN =
  /([\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF][\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF\s\u200c\u200d.,،؛؟()«»"'\-:]*)/g;

function decodeHtmlEntities(str: string) {
  return str
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
}

function renderLatexToHtml(raw: string, displayMode = false) {
  const cleaned = decodeHtmlEntities(raw.replace(/<[^>]*>/g, "")).trim();
  const stripped = cleaned
    .replace(/^\\\(([\s\S]*)\\\)$/, "$1")
    .replace(/^\\\[([\s\S]*)\\\]$/, "$1")
    .replace(/^\$\$([\s\S]*)\$\$$/, "$1")
    .trim();
  return katex.renderToString(stripped || cleaned, {
    displayMode,
    throwOnError: false,
  });
}

function injectMathHtml(html: string) {
  let out = html.replace(/<span[^>]*data-math="latex"[^>]*>([\s\S]*?)<\/span>/g, (_, inner) => {
    const isDisplay = /^\s*(\\\[|\$\$)/.test(inner);
    return renderLatexToHtml(inner, isDisplay);
  });
  out = out.replace(/\$\$([\s\S]+?)\$\$/g, (_, tex) => renderLatexToHtml(tex, true));
  out = out.replace(/\\\(([\s\S]+?)\\\)/g, (_, tex) => renderLatexToHtml(tex, false));
  out = out.replace(/\\\[([\s\S]+?)\\\]/g, (_, tex) => renderLatexToHtml(tex, true));
  return out;
}

function arabRatio(line: string) {
  const letters = line.replace(/[\s\d.,;:!?()\-"'،؛؟]/g, "");
  if (!letters) return 0;
  return (line.match(ARAB)?.length || 0) / letters.length;
}

function renderUnderlineAndMath(text: string) {
  const segs = text.split(/(__[^_]+__|\\\([\s\S]+?\\\)|\$\$[\s\S]+?\$\$)/g);
  return segs.map((s, k) => {
    if (s.startsWith("__") && s.endsWith("__") && s.length > 4) {
      return (
        <u key={k} className="decoration-2 underline-offset-8">
          {s.slice(2, -2)}
        </u>
      );
    }
    if ((s.startsWith("\\(") && s.endsWith("\\)")) || (s.startsWith("$$") && s.endsWith("$$"))) {
      const isDisplay = s.startsWith("$$");
      return (
        <span
          key={k}
          dangerouslySetInnerHTML={{ __html: renderLatexToHtml(s, isDisplay) }}
        />
      );
    }
    return <React.Fragment key={k}>{s}</React.Fragment>;
  });
}

/** Render teks soal: baris Arab → blok RTL (font mushaf); campuran → inline. Mendukung __garis bawah__ & LaTeX. */
export function Teks({
  children,
  className = "",
  align = "justify",
}: {
  children: string;
  className?: string;
  align?: "justify" | "left";
}) {
  const value = children || "";
  const alignClass = align === "left" ? "text-left" : "text-justify";
  const htmlAlignClass = align === "left" ? "[&_p]:text-left" : "[&_p]:text-justify";
  if (/^\s*</.test(value)) {
    const clean = injectMathHtml(
      DOMPurify.sanitize(value, {
        ALLOWED_TAGS: ["p", "br", "strong", "b", "em", "i", "u", "ul", "ol", "li", "blockquote", "span", "div"],
        ALLOWED_ATTR: ["dir", "lang", "class", "style", "data-math"],
      })
    );
    return (
      <div
        className={`${className} [&_p]:whitespace-pre-wrap [&_p]:break-words ${htmlAlignClass} [&_p]:leading-relaxed [&_[dir=rtl]]:font-quran [&_[dir=rtl]]:text-right [&_[dir=rtl]]:text-[1.55em] [&_[dir=rtl]]:leading-[2.5] [&_[lang=ar]]:font-quran [&_[lang=ar]]:text-right [&_[lang=ar]]:text-[1.55em] [&_[lang=ar]]:leading-[2.5]`}
        dangerouslySetInnerHTML={{ __html: clean }}
      />
    );
  }

  const lines = value.split("\n");
  return (
    <div className={className}>
      {lines.map((line, i) => {
        if (!line.trim()) return <div key={i} className="h-3" />;
        if (arabRatio(line) > 0.7)
          return (
            <div key={i} dir="rtl" lang="ar" className="arab-block break-words">
              {renderUnderlineAndMath(line)}
            </div>
          );
        const parts = line.split(ARAB_RUN);
        return (
          <p key={i} className={`whitespace-pre-wrap break-words ${alignClass} leading-relaxed`} style={{ overflowWrap: "anywhere" }}>
            {parts.map((p, j) =>
              j % 2 === 1 ? (
                <span key={j} dir="rtl" lang="ar" className="arab-inline">
                  {renderUnderlineAndMath(p)}
                </span>
              ) : (
                <React.Fragment key={j}>{renderUnderlineAndMath(p)}</React.Fragment>
              )
            )}
          </p>
        );
      })}
    </div>
  );
}
