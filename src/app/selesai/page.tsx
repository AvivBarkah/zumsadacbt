import Kop from "@/components/Kop";

export default function Selesai() {
  return (
    <main>
      <Kop />
      <div className="mx-auto max-w-md p-6">
        <div className="card mt-6 space-y-3 text-center">
          <div className="text-5xl">✅</div>
          <h1 className="text-xl font-bold">Jawaban Anda telah tersimpan</h1>
          <p className="text-slate-600">Terima kasih telah mengikuti ujian. Silakan tutup aplikasi dan keluar dengan tertib.</p>
        </div>
      </div>
    </main>
  );
}
