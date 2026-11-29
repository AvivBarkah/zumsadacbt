/* eslint-disable @next/next/no-img-element */
export default function Kop({ judul = true }: { judul?: boolean }) {
  return (
    <header className="bg-white shadow-sm">
      <div className="mx-auto max-w-5xl bg-white px-2 py-2 sm:px-4">
        <img
          src="/kop.jpg"
          alt="Kop SMKS Nahdlatul Ulama 2 Kedungpring"
          className="mx-auto h-auto w-full object-contain"
        />
      </div>
      {judul && (
        <div className="bg-nu px-3 py-2.5 text-center text-white">
          <div className="text-xs font-bold tracking-wide sm:text-base">
            ASESMEN SUMATIF AKHIR SEMESTER (ASAS) GANJIL
          </div>
          <div className="text-[11px] opacity-90 sm:text-sm">
            Tahun Pelajaran 2026/2027
          </div>
        </div>
      )}
    </header>
  );
}
