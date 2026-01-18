// src/app/page.tsx

import { supabase } from "@/lib/supabase";
import Link from "next/link";
import AuthNavbar from "@/components/AuthNavbar";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

// Interface untuk tipe data gunung
interface Gunung {
  gunung_id: string;
  nama_gunung: string;
  lokasi: string;
  deskripsi: string;
  foto_url: string;
  ketinggian: number;
  harga_simaksi: number;
  kuota_harian_total: number;
  status_jalur: string;
  jalur_utama: string;
  pendaki_aktif: number;
  sisa_kuota: number;
}

// Penggunaan revalidate 0 untuk Server Component agar data selalu segar
export const revalidate = 0;
// Tambahkan force-dynamic untuk menjamin data user terbaru terbaca dari cookies
export const dynamic = "force-dynamic";

export default async function HomePage() {
  // 1. Inisialisasi Server Client untuk membaca status login (untuk tampilan UI saja)
  const cookieStore = await cookies();

  const serverSupabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        get(name: string) {
          return cookieStore.get(name)?.value;
        },
      },
    },
  );

  // PERBAIKAN SINTAKSIS: Mengambil data user secara benar dari sesi server
  const {
    data: { user },
  } = await serverSupabase.auth.getUser();

  // 2. Fetching data gunung langsung di server
  const { data: daftarGunung, error } = await supabase
    .from("kuota_gunung_saat_ini")
    .select("*")
    .order("nama_gunung", { ascending: true });

  if (error) console.error("Error DB:", error.message);

  return (
    <div className="min-h-screen bg-gradient-to-br from-emerald-50 via-teal-100 to-cyan-100 font-sans text-slate-900 selection:bg-emerald-200">
      {/* Background Orbs */}
      <div className="fixed top-0 left-0 w-full h-full overflow-hidden -z-10 pointer-events-none">
        <div className="absolute top-[-10%] left-[-10%] w-[500px] h-[500px] bg-emerald-400/30 rounded-full blur-[100px]" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[600px] h-[600px] bg-cyan-400/30 rounded-full blur-[120px]" />
      </div>

      {/* Navbar */}
      <nav className="sticky top-0 z-50 border-b border-white/40 bg-white/60 backdrop-blur-lg shadow-sm">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <AuthNavbar />
        </div>
      </nav>

      {/* Hero Section */}
      <header className="py-24 text-center px-4 max-w-4xl mx-auto">
        <div className="inline-block px-4 py-1.5 rounded-full bg-white/50 border border-white/60 backdrop-blur-md text-emerald-800 text-xs font-bold tracking-wider uppercase mb-6 shadow-sm">
          👋 Teman Pendakianmu
        </div>
        <h2 className="text-5xl md:text-7xl font-black text-slate-900 mb-6 leading-tight tracking-tight">
          Registrasi{" "}
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-600 to-teal-500">
            Pendakian
          </span>{" "}
          <br /> Tanpa Ribet
        </h2>
      </header>

      {/* Card Grid Section */}
      <section id="jelajah" className="max-w-7xl mx-auto px-6 pb-32">
        <div className="flex items-center gap-4 mb-10">
          <div className="h-1 w-10 bg-emerald-500 rounded-full"></div>
          <h3 className="text-2xl font-bold text-slate-800 uppercase tracking-tight">
            Destinasi Populer
          </h3>
        </div>

        {/* PERBAIKAN: Membungkus seluruh logika grid agar sinkron antara server & client */}
        <div className="min-h-[400px]">
          {!daftarGunung || daftarGunung.length === 0 ? (
            <div className="text-center py-20 rounded-3xl border border-white/50 bg-white/30 backdrop-blur-md shadow-xl">
              <p className="text-slate-800 font-bold text-xl mb-2">
                Belum ada data gunung
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {daftarGunung.map((gunung: Gunung) => {
                const isClosed = gunung.status_jalur === "Tutup";
                const isFull = gunung.sisa_kuota <= 0;
                let statusLabel = isClosed
                  ? "Tutup"
                  : isFull
                    ? "Penuh"
                    : "Buka";
                let statusColor = isClosed
                  ? "bg-rose-600/90"
                  : isFull
                    ? "bg-orange-500/80"
                    : "bg-emerald-500/80";

                const validFotoUrl =
                  gunung.foto_url && gunung.foto_url.trim() !== ""
                    ? gunung.foto_url
                    : "https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?q=80&w=1000&auto=format&fit=crop";

                return (
                  <div
                    key={gunung.gunung_id}
                    className="group relative flex flex-col rounded-3xl overflow-hidden bg-white/40 backdrop-blur-md border border-white/60 shadow-lg hover:shadow-emerald-200/50 transition-all duration-300 hover:-translate-y-2"
                  >
                    {/* AREA GAMBAR */}
                    <Link
                      href={`/gunung/${gunung.gunung_id}`}
                      className="relative h-64 w-full overflow-hidden shrink-0 block"
                    >
                      <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent z-10" />
                      <img
                        src={validFotoUrl}
                        alt={gunung.nama_gunung}
                        className={`object-cover w-full h-full transition duration-700 group-hover:scale-110 ${isClosed ? "grayscale" : ""}`}
                      />
                      <div className="absolute bottom-4 left-4 z-20 flex items-center gap-2">
                        <span className="bg-white/20 backdrop-blur-md border border-white/30 text-white text-[10px] px-3 py-1 rounded-full font-bold uppercase tracking-wider">
                          {gunung.ketinggian} MDPL
                        </span>
                        <span
                          className={`px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider text-white shadow-sm border border-white/30 ${statusColor}`}
                        >
                          {statusLabel}
                        </span>
                      </div>
                    </Link>

                    <div className="p-6 flex flex-col flex-grow">
                      <div className="mb-4">
                        {/* JUDUL */}
                        <Link
                          href={`/gunung/${gunung.gunung_id}`}
                          className="no-underline block mb-1"
                        >
                          <h3 className="text-xl font-bold text-slate-900 group-hover:text-emerald-700 transition-colors line-clamp-1 uppercase">
                            {gunung.nama_gunung}
                          </h3>
                        </Link>

                        <p className="text-xs text-slate-500 line-clamp-2 mb-4 font-medium leading-relaxed italic">
                          {gunung.deskripsi ||
                            "Jelajahi keindahan alam dan jalur pendakian yang menantang di gunung ini."}
                        </p>

                        <div className="flex flex-col gap-1.5 mt-2">
                          <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 text-[10px] font-bold uppercase tracking-wide border border-emerald-200 w-fit">
                            Opsi Jalur
                          </span>
                          <p className="text-xs text-slate-600 font-medium pl-1 line-clamp-2">
                            {gunung.jalur_utama || "Jalur Umum"}
                          </p>
                        </div>
                      </div>

                      <p className="text-slate-500 text-sm mb-4 flex items-center gap-1.5 font-medium">
                        <svg
                          xmlns="http://www.w3.org/2000/svg"
                          width="14"
                          height="14"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          className="text-slate-400"
                        >
                          <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" />
                          <circle cx="12" cy="10" r="3" />
                        </svg>
                        {gunung.lokasi}
                      </p>

                      <div className="mt-auto">
                        {isClosed || isFull ? (
                          <div className="w-full py-3 rounded-xl font-bold text-sm text-white shadow-md bg-slate-400 cursor-not-allowed flex items-center justify-center gap-2 text-center uppercase tracking-widest">
                            {isClosed ? "Pendakian Ditutup" : "Kuota Habis"}
                          </div>
                        ) : (
                          /* TOMBOL PESAN TIKET: Tetap publik, tidak perlu login */
                          <Link
                            href={`/booking/${gunung.gunung_id}`}
                            className="w-full py-3 rounded-xl font-bold text-sm text-white shadow-md bg-slate-900 hover:bg-slate-800 transition-all flex items-center justify-center gap-2 no-underline uppercase tracking-widest"
                          >
                            Pesan Tiket
                            <svg
                              xmlns="http://www.w3.org/2000/svg"
                              width="16"
                              height="16"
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
                      </div>

                      <div className="flex items-end justify-between border-t border-slate-200/50 pt-4 mt-4">
                        <div>
                          <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider mb-0.5">
                            Tiket Masuk
                          </p>
                          <p className="text-emerald-700 font-extrabold text-lg leading-none">
                            Rp {gunung.harga_simaksi?.toLocaleString("id-ID")}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider mb-0.5">
                            Sisa Kuota
                          </p>
                          <p
                            className={`font-extrabold text-lg leading-none ${isFull || isClosed ? "text-slate-400" : "text-slate-800"}`}
                          >
                            {isClosed ? "-" : gunung.sisa_kuota}
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
