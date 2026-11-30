import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { prisma } from "../src/lib/db";

const phrases: Array<[RegExp, string]> = [
  [/Berdasarkanmaqashidsyariah/gi, "Berdasarkan maqashid syariah"],
  [/Berdasarkanmaqashid syariah/gi, "Berdasarkan maqashid syariah"],
  [/konsep pernikahandalam Islam/gi, "konsep pernikahan dalam Islam"],
  [/yang paling kuatuntukmeluruskanfenomenatersebut/gi, "yang paling kuat untuk meluruskan fenomena tersebut"],
  [/karenapernikahanmerupakananjuran/gi, "karena pernikahan merupakan anjuran"],
  [/Bagi setiapmuslim/gi, "Bagi setiap muslim"],
  [/Pencatatanpernikahan/gi, "Pencatatan pernikahan"],
  [/sehingga pernikahansiri/gi, "sehingga pernikahan siri"],
  [/pernikahan siriotomatisbatal/gi, "pernikahan siri otomatis batal"],
  [/dianggapperzinaansecaramutlak/gi, "dianggap perzinaan secara mutlak"],
  [/dalambacaan-bacaangharibada/gi, "Dalam bacaan-bacaan gharib ada"],
  [/Lamnyalafadz/gi, "Lamnya lafaz"],
  [/ituada 2/gi, "itu ada 2"],
  [/Manakahcontoh/gi, "Manakah contoh"],
  [/Dalamfikih Islam/gi, "Dalam fikih Islam"],
  [/Jelaskanmaksuddari/gi, "Jelaskan maksud dari"],
  [/Kifayahdalamkonteks/gi, "Kifayah dalam konteks"],
  [/mempelajariilmufaraid/gi, "mempelajari ilmu faraid"],
  [/hukumtersebutmenjadi/gi, "hukum tersebut menjadi"],
  [/ayatketiga/gi, "ayat ketiga"],
  [/ayatkeempat/gi, "ayat keempat"],
  [/ayatkeduabelas/gi, "ayat kedua belas"],
  [/pada halmerekatidakmelihat-Nya/gi, "padahal mereka tidak melihat-Nya"],
  [/Lengkapilahayattersebut/gi, "Lengkapilah ayat tersebut"],
  [/manusiadiajakmengamati/gi, "manusia diajak mengamati"],
  [/langit yang bersusun-susuntanpaketidakselarasan/gi, "langit yang bersusun-susun tanpa ketidakselarasan"],
  [/mengarah kanpandangan/gi, "mengarah kan pandangan"],
  [/padahalmerekatidakmelihat-Nya/gi, "padahal mereka tidak melihat-Nya"],
  [/kahirnya/gi, "akhirnya"],
  [/maqashidsyariah/gi, "maqashid syariah"],
  [/tujuanhukum/gi, "tujuan hukum"],
  [/konseppernikahan/gi, "konsep pernikahan"],
  [/argumenevaluatif/gi, "argumen evaluatif"],
  [/palingkuatuntuk/gi, "paling kuat untuk"],
  [/menyelesaikanfenomena/gi, "menyelesaikan fenomena"],
  [/pernikahansiri/gi, "pernikahan siri"],
  [/nikahsiri/gi, "nikah siri"],
  [/nikahyang/gi, "nikah yang"],
  [/Lamnyalafadz/gi, "Lamnya lafaz"],
  [/Lafadz/gi, "lafaz"],
  [/Hadist/gi, "Hadis"],
  [/hadist/gi, "hadis"],
  [/ghorib/gi, "gharib"],
  [/FardhuKifayah/gi, "Fardu Kifayah"],
  [/fardhukifayah/gi, "fardu kifayah"],
  [/fardhuain/gi, "fardu 'ain"],
  [/fardhu 'ain/gi, "fardu 'ain"],
  [/runtutanproses/gi, "runtutan proses"],
  [/ayatke([0-9])/gi, "ayat ke-$1"],
  [/suratAl ([A-Za-z]+)/gi, "Surat Al-$1"],
  [/suratAl([A-Z])/g, "Surat Al-$1"],
  [/SurahAl-Mulk/gi, "Surah Al-Mulk"],
  [/Al-Mulkayat/gi, "Al-Mulk ayat"],
  [/Rp([0-9]+)\. ([0-9]+)\. ([0-9]+)/g, "Rp$1.$2.$3"],
  [/\bdibaca\s*tebal\b/gi, "dibaca tebal"],
  [/\bdibaca\s*tipis\b/gi, "dibaca tipis"],
  [/\bhukumLam Jalalah/gi, "hukum Lam Jalalah"],
];

export function normalizeQuestionText(text: string) {
  let value = text.replace(/\r\n?/g, "\n").replace(/[ \t]+/g, " ").replace(/ *([,.!?;:])/g, "$1").replace(/([,.!?;:])(?![\n ])/g, "$1 ");
  value = value.replace(/\n[ \t]+/g, "\n").replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n");
  for (const [pattern, replacement] of phrases) value = value.replace(pattern, replacement);
  value = value.replace(/ ([,.!?;:])/g, "$1").replace(/[ \t]{2,}/g, " ").trim();
  value = value.replace(/(^|[.!?]\s+)([a-z])/g, (_, prefix: string, letter: string) => prefix + letter.toUpperCase());
  return value;
}

async function main() {
  const apply = process.argv.includes("--apply");
  const exams = await prisma.exam.findMany({ include: { questions: { orderBy: { urutan: "asc" } } } });
  const backup = exams.map((exam) => ({
    id: exam.id,
    judul: exam.judul,
    questions: exam.questions.map((question) => ({
      id: question.id,
      urutan: question.urutan,
      tipe: question.tipe,
      teks: question.teks,
      opsi: question.opsi,
      kunci: question.kunci,
      bobot: question.bobot,
    })),
  }));

  mkdirSync("backups", { recursive: true });
  writeFileSync(join("backups", `questions-before-normalize-${new Date().toISOString().replace(/[:.]/g,"-")}.json`), JSON.stringify(backup, null, 2));

  let changed = 0;
  for (const exam of exams) {
    for (const question of exam.questions) {
      const teks = normalizeQuestionText(question.teks);
      const opsi = question.opsi.map(normalizeQuestionText);
      if (teks !== question.teks || opsi.some((value, index) => value !== question.opsi[index])) {
        changed++;
        console.log(`Kelas ${exam.tingkat} No. ${question.urutan}`);
        if (teks !== question.teks) console.log("TEKS:", teks);
        for (let index = 0; index < opsi.length; index++) {
          if (opsi[index] !== question.opsi[index]) console.log(`${String.fromCharCode(65 + index)}: ${opsi[index]}`);
        }
        if (apply) {
          await prisma.question.update({ where: { id: question.id }, data: { teks, opsi } });
        }
      }
    }
  }

  console.log(`\n${apply ? "Diproses" : "Pratinjau"}: ${changed} soal/opsi dapat diperbaiki.`);
  console.log(apply ? "Perubahan sudah diterapkan." : "Jalankan dengan --apply untuk menerapkan perubahan.");
}

main().finally(() => process.exit(0));
