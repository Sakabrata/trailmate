import { supabase } from "@/lib/supabase";
import Link from "next/link";
import { notFound } from "next/navigation";

// Interface
interface Gunung {
  id: string;
  nama_gunung: string;
  lokasi: string;
  foto_url: string;
  ketinggian: number;
  harga_simaksi: number;
  kuota_harian_total: number;
  status_jalur: string;
  jalur_utama: string;
  deskripsi: string;
}

export const revalidate = 0;

export default async function DetailGunung({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  // 1. Await params (Wajib di Next.js 15)
  const { id } = await params;

  // 2. Fetch data
  const { data: rawData, error } = await supabase
    .from("gunung")
    .select("*")
    .eq("id", id)
    .single();

  if (error || !rawData) {
    notFound();
  }

  // 3. Paksa data menjadi tipe 'Gunung'
  const gunung = rawData as Gunung;

  // --- LOGIKA STATUS ---
  const isClosed = gunung.status_jalur === "Tutup";
  const isFull = gunung.kuota_harian_total === 0;

  let statusLabel = "Buka";
  let statusColor = "bg-emerald-500 shadow-emerald-500/50";

  if (isClosed) {
    statusLabel = "Jalur Ditutup";
    statusColor = "bg-rose-500 shadow-rose-500/50";
  } else if (isFull) {
    statusLabel = "Kuota Penuh";
    statusColor = "bg-orange-500 shadow-orange-500/50";
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-emerald-50 via-teal-100 to-cyan-100 font-sans text-slate-900 selection:bg-emerald-200 pb-20">
      {/* Background Orbs */}
      <div className="fixed top-0 left-0 w-full h-full overflow-hidden -z-10 pointer-events-none">
        <div className="absolute top-[-10%] left-[-10%] w-[500px] h-[500px] bg-emerald-400/30 rounded-full blur-[100px]" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[600px] h-[600px] bg-cyan-400/30 rounded-full blur-[120px]" />
      </div>

      {/* Navbar Sederhana */}
      <nav className="sticky top-0 z-50 px-6 py-4">
        <div className="max-w-6xl mx-auto">
          <Link
            href="/"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/40 backdrop-blur-md border border-white/50 text-slate-700 font-bold hover:bg-white/60 transition shadow-sm text-sm group no-underline"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="group-hover:-translate-x-1 transition-transform"
            >
              <path d="m15 18-6-6 6-6" />
            </svg>
            Kembali ke Beranda
          </Link>
        </div>
      </nav>

      {/* Main Content */}
      <main className="max-w-6xl mx-auto px-6 mt-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* KOLOM KIRI: Foto & Status */}
          <div className="lg:col-span-7 space-y-6">
            <div className="relative rounded-3xl overflow-hidden shadow-2xl border border-white/50 aspect-[4/3] group">
              <img
                src={gunung.foto_url}
                alt={gunung.nama_gunung}
                className={`w-full h-full object-cover transition duration-700 group-hover:scale-105 ${
                  isClosed ? "grayscale" : ""
                }`}
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />

              <div className="absolute bottom-6 left-6 right-6 text-white">
                <div className="flex items-center gap-3 mb-2">
                  <span
                    className={`px-4 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider text-white shadow-lg ${statusColor}`}
                  >
                    {statusLabel}
                  </span>
                  <span className="px-3 py-1.5 rounded-full bg-white/20 backdrop-blur-md border border-white/30 text-xs font-bold uppercase tracking-wider">
                    {gunung.ketinggian} MDPL
                  </span>
                </div>
                <h1 className="text-4xl md:text-5xl font-black tracking-tight mb-2">
                  {gunung.nama_gunung}
                </h1>
                <p className="flex items-center gap-2 text-slate-200 font-medium text-lg">
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    width="20"
                    height="20"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" />
                    <circle cx="12" cy="10" r="3" />
                  </svg>
                  {gunung.lokasi}
                </p>
              </div>
            </div>

            {/* Deskripsi */}
            <div className="p-8 rounded-3xl bg-white/40 backdrop-blur-xl border border-white/60 shadow-lg">
              <h3 className="text-xl font-bold text-slate-900 mb-4 flex items-center gap-2">
                📝 Tentang Gunung
              </h3>
              <p className="text-slate-700 leading-relaxed">
                {gunung.deskripsi || "Belum ada deskripsi detail."}
              </p>

              <div className="mt-6 pt-6 border-t border-slate-200/50">
                <h4 className="text-sm font-bold text-slate-500 uppercase tracking-wider mb-3">
                  Jalur Pendakian Resmi
                </h4>
                <div className="flex flex-wrap gap-2">
                  {gunung.jalur_utama ? (
                    gunung.jalur_utama.split("/").map((jalur, index) => (
                      <span
                        key={index}
                        className="px-3 py-1 rounded-lg bg-emerald-100/50 border border-emerald-200 text-emerald-800 text-xs font-bold"
                      >
                        {jalur.trim()}
                      </span>
                    ))
                  ) : (
                    <span className="text-slate-500 italic">
                      Jalur belum tersedia
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* KOLOM KANAN: Booking Form */}
          <div className="lg:col-span-5">
            <div className="sticky top-24 p-8 rounded-3xl bg-white/60 backdrop-blur-xl border border-white/60 shadow-xl">
              <div className="mb-6 pb-6 border-b border-slate-200/60">
                <p className="text-sm font-bold text-slate-500 uppercase tracking-wider mb-1">
                  Biaya SIMAKSI
                </p>
                <div className="flex items-baseline gap-1">
                  <span className="text-4xl font-black text-emerald-700">
                    Rp {gunung.harga_simaksi?.toLocaleString("id-ID")}
                  </span>
                  <span className="text-slate-500 font-medium">/ orang</span>
                </div>
              </div>

              {/* Info Kuota Grid */}
              <div className="grid grid-cols-2 gap-4 mb-8">
                <div className="p-4 rounded-2xl bg-white/50 border border-white/60 text-center">
                  <p className="text-xs text-slate-500 font-bold uppercase mb-1">
                    Status Jalur
                  </p>
                  <p
                    className={`font-bold ${
                      isClosed ? "text-rose-600" : "text-emerald-600"
                    }`}
                  >
                    {statusLabel}
                  </p>
                </div>
                <div
                  className={`p-4 rounded-2xl border text-center ${
                    isFull
                      ? "bg-rose-50 border-rose-200"
                      : "bg-emerald-50 border-emerald-200"
                  }`}
                >
                  <p className="text-xs text-slate-500 font-bold uppercase mb-1">
                    Sisa Kuota
                  </p>
                  <p className="text-xl font-black text-slate-800">
                    {gunung.kuota_harian_total}
                  </p>
                </div>
              </div>

              {/* Tombol Action (UPDATED) */}
              <div className="space-y-3">
                {/* Jika Tutup/Penuh tombol disable, Jika Buka arahkan ke Link Booking */}
                {isClosed || isFull ? (
                  <button
                    disabled
                    className="w-full py-4 rounded-xl font-bold text-lg text-white shadow-lg bg-slate-400 cursor-not-allowed flex items-center justify-center gap-2"
                  >
                    {isClosed ? "Pendakian Ditutup" : "Kuota Habis"}
                  </button>
                ) : (
                  <Link
                    href={`/booking/${gunung.id}`}
                    className="w-full py-4 rounded-xl font-bold text-lg text-white shadow-lg bg-slate-900 hover:bg-slate-800 hover:shadow-xl transition-all transform hover:-translate-y-1 flex items-center justify-center gap-2 no-underline"
                  >
                    Daftar Sekarang
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      width="20"
                      height="20"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="M5 12h14" />
                      <path d="m12 5 7 7-7 7" />
                    </svg>
                  </Link>
                )}

                <p className="text-center text-xs text-slate-500 mt-4 leading-relaxed">
                  Dengan mendaftar, Anda menyetujui{" "}
                  <span className="underline cursor-pointer hover:text-emerald-600">
                    SOP Pendakian
                  </span>{" "}
                  dan aturan konservasi yang berlaku di taman nasional.
                </p>
              </div>

              {/* Fitur Tambahan Icons */}
              <div className="mt-8 grid grid-cols-3 gap-2 text-center">
                <div className="flex flex-col items-center gap-2 p-2">
                  <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center text-blue-600">
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      width="20"
                      height="20"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                    </svg>
                  </div>
                  <span className="text-[10px] font-bold text-slate-500">
                    Asuransi
                  </span>
                </div>
                <div className="flex flex-col items-center gap-2 p-2">
                  <div className="w-10 h-10 rounded-full bg-orange-100 flex items-center justify-center text-orange-600">
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      width="20"
                      height="20"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="M2 12h10" />
                      <path d="M9 4v16" />
                      <path d="m3 9 3 3-3 3" />
                      <path d="M14 8V6a2 2 0 0 1 2-2h6" />
                      <path d="M14 18v2a2 2 0 0 0 2 2h6" />
                    </svg>
                  </div>
                  <span className="text-[10px] font-bold text-slate-500">
                    P3K Pos
                  </span>
                </div>
                <div className="flex flex-col items-center gap-2 p-2">
                  <div className="w-10 h-10 rounded-full bg-purple-100 flex items-center justify-center text-purple-600">
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      width="20"
                      height="20"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <circle cx="12" cy="12" r="10" />
                      <path d="M12 16v-4" />
                      <path d="M12 8h.01" />
                    </svg>
                  </div>
                  <span className="text-[10px] font-bold text-slate-500">
                    Info 24 Jam
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
