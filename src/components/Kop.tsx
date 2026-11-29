/* eslint-disable @next/next/no-img-element */
export default function Kop({ judul = true }: { judul?: boolean }) {
  return (
    <header className="bg-white">
      {/* Layar lebar & cetak: kop penuh */}
      <img
        src="/kop.jpg"
        alt="Kop SMKS Nahdlatul Ulama 2 Kedungpring"
        className="mx-auto hidden w-full max-w-5xl md:block"
      />
      {/* HP: versi ringkas */}
      <div className="flex items-center gap-3 border-b-4 border-double border-slate-400 px-4 py-3 md:hidden">
        <img src="/kop.jpg" alt="" className="hidden" />
        <div className="h-12 w-12 shrink-0 rounded bg-nu text-center text-2xl font-bold leading-[3rem] text-white">
          NU
        </div>
        <div>
          <div className="text-xs text-slate-600">LP Ma&apos;arif NU</div>
          <div className="text-base font-bold leading-tight">
            SMKS &ldquo;Nahdlatul Ulama 2&rdquo; Kedungpring
          </div>
        </div>
      </div>
      {judul && (
        <div className="bg-nu px-4 py-3 text-center text-white">
          <div className="text-sm font-bold tracking-wide md:text-base">
            ASESMEN SUMATIF AKHIR SEMESTER (ASAS) GANJIL
          </div>
          <div className="text-xs md:text-sm">Tahun Pelajaran 2026/2027</div>
        </div>
      )}
    </header>
  );
}
