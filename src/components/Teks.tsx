import React from "react";
import DOMPurify from "isomorphic-dompurify";

const ARAB = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/g;
const ARAB_RUN =
  /([\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF][\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF\s\u200c\u200d.,،؛؟()«»"'\-:]*)/g;

function arabRatio(line: string) {
  const letters = line.replace(/[\s\d.,;:!?()\-"'،؛؟]/g, "");
  if (!letters) return 0;
  return (line.match(ARAB)?.length || 0) / letters.length;
}

function renderUnderline(text: string) {
  const segs = text.split(/(__[^_]+__)/g);
  return segs.map((s, k) =>
    s.startsWith("__") && s.endsWith("__") && s.length > 4 ? (
      <u key={k} className="decoration-2 underline-offset-8">
        {s.slice(2, -2)}
      </u>
    ) : (
      <React.Fragment key={k}>{s}</React.Fragment>
    )
  );
}

/** Render teks soal: baris Arab → blok RTL (font mushaf); campuran → inline. Mendukung __garis bawah__. */
export function Teks({ children, className = "" }: { children: string; className?: string }) {
  const value = children || "";
  if (/^\s*</.test(value)) {
    const clean = DOMPurify.sanitize(value, {
      ALLOWED_TAGS: ["p", "br", "strong", "b", "em", "i", "u", "ul", "ol", "li", "blockquote", "span", "div"],
      ALLOWED_ATTR: ["dir", "lang", "class", "style", "data-math"],
    });
    return (
      <div
        className={`${className} [&_p]:whitespace-pre-wrap [&_p]:break-words [&_p]:leading-relaxed [&_[dir=rtl]]:font-quran [&_[dir=rtl]]:text-right [&_[dir=rtl]]:text-[1.55em] [&_[dir=rtl]]:leading-[2.5] [&_[lang=ar]]:font-quran [&_[lang=ar]]:text-right [&_[lang=ar]]:text-[1.55em] [&_[lang=ar]]:leading-[2.5]`}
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
              {renderUnderline(line)}
            </div>
          );
        const parts = line.split(ARAB_RUN);
        return (
          <p key={i} className="whitespace-pre-wrap break-words leading-relaxed" style={{ overflowWrap: "anywhere" }}>
            {parts.map((p, j) =>
              j % 2 === 1 ? (
                <span key={j} dir="rtl" lang="ar" className="arab-inline">
                  {renderUnderline(p)}
                </span>
              ) : (
                <React.Fragment key={j}>{renderUnderline(p)}</React.Fragment>
              )
            )}
          </p>
        );
      })}
    </div>
  );
}
