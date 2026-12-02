import mammoth from "mammoth";

export type ParsedDocxQuestion = {
  urutan: number;
  tipe: "PG" | "ISIAN";
  teks: string;
  opsi: string[];
  kunci: string | null;
  bobot: number;
  topik: string | null;
};

export type DocxParseResult = {
  questions: ParsedDocxQuestion[];
  warnings: string[];
};

const LETTERS = ["A", "B", "C", "D", "E"] as const;

function stripTags(html: string): string {
  return html
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .trim();
}

/**
 * Mengurai HTML hasil mammoth menjadi baris-baris logis sambil mempertahankan
 * penomoran otomatis Word (<ol><li>...</li></ol>) jika belum ada nomor manual.
 */
function htmlToLines(html: string): string[] {
  const lines: string[] = [];
  let inOrderedList = false;
  let listCounter = 0;

  // Pecah per blok paragraf / list / heading
  const normalized = html
    .replace(/<ol[^>]*>/gi, "\n__OL_START__\n")
    .replace(/<\/ol>/gi, "\n__OL_END__\n")
    .replace(/<ul[^>]*>/gi, "\n__UL_START__\n")
    .replace(/<\/ul>/gi, "\n__UL_END__\n")
    .replace(/<\/(p|h[1-6]|li|div|tr)>/gi, "\n")
    .replace(/<br\s*\/?>/gi, "\n");

  const rawChunks = normalized.split("\n");
  for (const chunk of rawChunks) {
    const trimmed = chunk.trim();
    if (!trimmed) continue;
    if (trimmed === "__OL_START__") {
      inOrderedList = true;
      listCounter = 0;
      continue;
    }
    if (trimmed === "__OL_END__" || trimmed === "__UL_START__" || trimmed === "__UL_END__") {
      inOrderedList = false;
      continue;
    }

    const isLi = /^<li\b/i.test(trimmed);
    const plain = stripTags(trimmed);
    if (!plain) continue;

    if (isLi && inOrderedList) {
      listCounter += 1;
      // Jika item list belum diawali nomor/huruf opsi, beri nomor otomatis
      if (!/^(?:\d{1,3}|[A-Ea-e])\s*[.)]\s+/.test(plain)) {
        lines.push(`${listCounter}. ${plain}`);
        continue;
      }
    }
    lines.push(plain);
  }

  return lines;
}

/**
 * Parse file Word (.docx) menjadi daftar soal PG & ISIAN siap simpan.
 * Mendukung format umum guru:
 * - Soal: `1. Pertanyaan...` atau `1) Pertanyaan...`
 * - Opsi: `A. ...` s.d. `E. ...` (atau `A)` / `a.`)
 * - Kunci: `Kunci: A` / `Jawaban: B`
 * - Bobot: `Bobot: 2` (opsional)
 * - Topik: `Topik: Nama Materi` (opsional)
 */
export async function parseSoalDocx(buffer: Buffer): Promise<DocxParseResult> {
  const { value: html } = await mammoth.convertToHtml({ buffer });
  const lines = htmlToLines(html);
  const warnings: string[] = [];

  type Draft = {
    teksParts: string[];
    opsiMap: Partial<Record<(typeof LETTERS)[number], string>>;
    kunci: string | null;
    bobot: number;
    topik: string | null;
    forcedType: "PG" | "ISIAN" | null;
    startedOptions: boolean;
  };

  const drafts: Draft[] = [];
  let cur: Draft | null = null;

  const pushCurrent = () => {
    if (!cur) return;
    if (cur.teksParts.length > 0) drafts.push(cur);
    cur = null;
  };

  for (const line of lines) {
    const qMatch = line.match(/^(?:soal\s*)?(\d{1,3})\s*[.)]\s+(.+)$/i);
    if (qMatch) {
      pushCurrent();
      cur = {
        teksParts: [qMatch[2].trim()],
        opsiMap: {},
        kunci: null,
        bobot: 1,
        topik: null,
        forcedType: null,
        startedOptions: false,
      };
      continue;
    }

    if (!cur) continue;

    const kunciMatch = line.match(/^(?:kunci(?:\s+jawaban)?|jawaban)\s*[:=\-]\s*([A-Ea-e])\b/i);
    if (kunciMatch) {
      cur.kunci = kunciMatch[1].toUpperCase();
      continue;
    }

    const bobotMatch = line.match(/^(?:bobot|skor|nilai|poin)\s*[:=\-]\s*(\d+(?:[.,]\d+)?)/i);
    if (bobotMatch) {
      const parsed = Number(bobotMatch[1].replace(",", "."));
      if (Number.isFinite(parsed) && parsed > 0) cur.bobot = parsed;
      continue;
    }

    const tipeMatch = line.match(/^(?:tipe|jenis)\s*[:=\-]\s*(PG|ISIAN|ESSAY|URAIAN)\b/i);
    if (tipeMatch) {
      cur.forcedType = tipeMatch[1].toUpperCase() === "PG" ? "PG" : "ISIAN";
      continue;
    }

    const topikMatch = line.match(/^(?:topik|materi|bab|indikator)\s*[:=\-]\s*(.+)$/i);
    if (topikMatch) {
      cur.topik = topikMatch[1].trim();
      continue;
    }

    const optMatch = line.match(/^([A-Ea-e])\s*[.)]\s+(.+)$/);
    if (optMatch) {
      const letter = optMatch[1].toUpperCase() as (typeof LETTERS)[number];
      cur.opsiMap[letter] = optMatch[2].trim();
      cur.startedOptions = true;
      continue;
    }

    if (!cur.startedOptions) {
      cur.teksParts.push(line);
    }
  }
  pushCurrent();

  const questions: ParsedDocxQuestion[] = drafts.map((d, idx) => {
    const opsi = LETTERS.map((l) => d.opsiMap[l] || "");
    const filledCount = opsi.filter((o) => o.trim().length > 0).length;
    const isPg = d.forcedType === "PG" || (d.forcedType !== "ISIAN" && filledCount >= 2);
    const teks = d.teksParts.join("\n");

    if (isPg) {
      const validKey =
        d.kunci && LETTERS.includes(d.kunci as (typeof LETTERS)[number])
          ? d.kunci
          : null;
      if (!validKey) {
        warnings.push(`Soal #${idx + 1} (PG) belum memiliki kunci jawaban yang valid.`);
      }
      return {
        urutan: idx + 1,
        tipe: "PG",
        teks,
        opsi,
        kunci: validKey,
        bobot: d.bobot,
        topik: d.topik,
      };
    }

    return {
      urutan: idx + 1,
      tipe: "ISIAN",
      teks,
      opsi: [],
      kunci: null,
      bobot: d.bobot,
      topik: d.topik,
    };
  });

  if (questions.length === 0) {
    warnings.push(
      "Tidak ada soal yang terdeteksi. Pastikan setiap soal diawali nomor (contoh: 1. Pertanyaan...) dan opsi diawali huruf (A. Pilihan...)."
    );
  }

  return { questions, warnings };
}
