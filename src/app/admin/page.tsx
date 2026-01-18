"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { useRouter } from "next/navigation";
import Link from "next/link";
import AuthNavbar from "@/components/AuthNavbar";

export default function AdminDashboard() {
  const router = useRouter();
  const [bookings, setBookings] = useState<any[]>([]);
  const [kuotaGunung, setKuotaGunung] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [userEmail, setUserEmail] = useState<string | null>(null);

  // --- 1. PROTEKSI HALAMAN ADMIN (Sama persis dengan halaman verifikasi) ---
  useEffect(() => {
    const checkAdminAccess = async () => {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      const ADMIN_EMAIL = "admin@trailmate.com";

      // LOGIKA PROTEKSI: Jika tidak login atau bukan admin
      if (!session || session.user.email !== ADMIN_EMAIL) {
        alert("⛔ AKSES ILEGAL! Anda bukan Administrator.");
        router.push("/"); // Lempar ke homepage
        return;
      }

      setUserEmail(session.user.email);
      // Jika admin, baru ambil data
      await fetchData();
    };

    checkAdminAccess();
  }, [router]);

  // --- 2. AMBIL DATA DARI DATABASE ---
  const fetchData = async () => {
    setLoading(true);

    // Fetch data bookings
    const { data: dataBookings } = await supabase
      .from("bookings")
      .select("total_harga, status, jumlah_pendaki");

    if (dataBookings) setBookings(dataBookings);

    // Fetch data kuota gunung
    const { data: dataKuota } = await supabase
      .from("kuota_gunung_saat_ini")
      .select("*")
      .order("nama_gunung", { ascending: true });

    if (dataKuota) setKuotaGunung(dataKuota);

    setLoading(false);
  };

  // --- 3. KALKULASI STATISTIK ---
  const totalPendapatan =
    bookings
      ?.filter(
        (b) =>
          b.status === "confirmed" ||
          b.status === "completed" ||
          b.status === "checked_in",
      )
      .reduce((acc, curr) => acc + (curr.total_harga || 0), 0) || 0;

  const totalSedangMendaki =
    bookings
      ?.filter((b) => b.status === "checked_in")
      .reduce((acc, curr) => acc + (curr.jumlah_pendaki || 0), 0) || 0;

  const perluVerifikasi =
    bookings?.filter((b) => b.status === "pending").length || 0;

  // Loading State Visual
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-emerald-50 text-emerald-800 font-bold italic animate-pulse">
        🔐 Memverifikasi Otoritas Admin...
      </div>
    );
  }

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

      <main className="max-w-7xl mx-auto px-6 pt-12 pb-32">
        {/* Header Section - POSISI TENGAH */}
        <header className="mb-16 text-center">
          <div className="inline-block px-4 py-1.5 rounded-full bg-white/50 border border-white/60 backdrop-blur-md text-emerald-800 text-[10px] font-black tracking-widest uppercase mb-4 shadow-sm">
            🔐 Dashboard Monitoring
          </div>
          <h2 className="text-4xl md:text-5xl font-black text-slate-900 leading-tight tracking-tight uppercase mb-10">
            Ringkasan{" "}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-600 to-teal-500">
              Laporan
            </span>
          </h2>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link
              href="/admin/verifikasi"
              className="w-full sm:w-auto bg-slate-900 text-white px-8 py-4 rounded-2xl font-bold hover:bg-slate-800 transition shadow-xl no-underline flex items-center justify-center gap-3 group"
            >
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
                <path d="M12 22c5.523 0 10-4.477 10-10S17.523 2 12 2 2 6.477 2 12s4.477 10 10 10z" />
                <path d="m9 12 2 2 4-4" />
              </svg>
              Daftar Verifikasi
              {perluVerifikasi > 0 && (
                <span className="bg-rose-500 text-white text-[10px] px-2 py-0.5 rounded-full animate-bounce">
                  {perluVerifikasi}
                </span>
              )}
            </Link>
            <Link
              href="/admin/operasional"
              className="w-full sm:w-auto bg-emerald-600 text-white px-8 py-4 rounded-2xl font-bold hover:bg-emerald-700 transition shadow-xl no-underline flex items-center justify-center gap-3"
            >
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
                <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z" />
              </svg>
              Operasional Gunung
            </Link>
          </div>
        </header>

        {/* STATS SUMMARY GRID */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-16">
          <div className="bg-white/60 backdrop-blur-xl border border-white rounded-[32px] p-8 shadow-xl hover:shadow-emerald-200/40 transition-all duration-300">
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">
              Total Pendapatan
            </p>
            <h3 className="text-3xl font-black text-emerald-700">
              Rp {totalPendapatan.toLocaleString("id-ID")}
            </h3>
          </div>
          <div className="bg-white/60 backdrop-blur-xl border border-white rounded-[32px] p-8 shadow-xl hover:shadow-blue-200/40 transition-all duration-300">
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">
              Pendaki Di Gunung
            </p>
            <h3 className="text-3xl font-black text-blue-600">
              {totalSedangMendaki} Orang
            </h3>
          </div>
          <div className="bg-white/60 backdrop-blur-xl border border-white rounded-[32px] p-8 shadow-xl hover:shadow-rose-200/40 transition-all duration-300">
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">
              Peringatan Verifikasi
            </p>
            <h3
              className={`text-3xl font-black ${perluVerifikasi > 0 ? "text-rose-600" : "text-slate-400"}`}
            >
              {perluVerifikasi} Antrean
            </h3>
          </div>
        </div>

        {/* LAPORAN KOUTA SETIAP GUNUNG */}
        <div className="flex items-center gap-4 mb-8">
          <div className="h-1 w-10 bg-emerald-500 rounded-full"></div>
          <h3 className="text-2xl font-bold text-slate-800 uppercase tracking-tight">
            Status Kouta Realtime
          </h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {kuotaGunung?.map((gunung) => {
            const terisi = gunung.kuota_harian_total - gunung.sisa_kuota;
            const persentase = Math.round(
              (terisi / gunung.kuota_harian_total) * 100,
            );

            return (
              <div
                key={gunung.gunung_id}
                className="bg-white/40 backdrop-blur-md border border-white/60 rounded-[32px] p-6 shadow-lg group hover:-translate-y-1 transition-all duration-300"
              >
                <div className="flex justify-between items-start mb-6">
                  <h4 className="font-black uppercase text-slate-800 tracking-tight">
                    {gunung.nama_gunung}
                  </h4>
                  <span
                    className={`text-[10px] font-black uppercase px-2.5 py-1 rounded-lg border ${gunung.status_jalur === "Buka" ? "bg-emerald-50 text-emerald-700 border-emerald-100" : "bg-rose-50 text-rose-700 border-rose-100"}`}
                  >
                    {gunung.status_jalur}
                  </span>
                </div>
                <div className="space-y-4">
                  <div className="flex justify-between text-[10px] font-black uppercase tracking-widest text-slate-500">
                    <span>Terisi</span>
                    <span className="text-slate-900">
                      {terisi} / {gunung.kuota_harian_total}
                    </span>
                  </div>
                  <div className="w-full h-3 bg-slate-200/50 rounded-full overflow-hidden p-0.5 border border-white/50">
                    <div
                      className={`h-full rounded-full transition-all duration-1000 ease-out shadow-sm ${persentase > 80 ? "bg-rose-500" : persentase > 50 ? "bg-orange-500" : "bg-emerald-500"}`}
                      style={{ width: `${persentase}%` }}
                    ></div>
                  </div>
                  <div className="pt-2 flex items-center justify-between">
                    <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">
                      Sisa Kouta
                    </p>
                    <p className="text-sm font-black text-slate-800">
                      {gunung.sisa_kuota} Jiwa
                    </p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </main>
    </div>
  );
}
