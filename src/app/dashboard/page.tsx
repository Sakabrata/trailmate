"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { useRouter } from "next/navigation";
import Link from "next/link";

export default function UserDashboard() {
  const router = useRouter();
  const [bookings, setBookings] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<any>(null);

  useEffect(() => {
    const fetchUserData = async () => {
      // 1. Ambil session user yang sedang aktif
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session) {
        router.push("/login");
        return;
      }

      setUser(session.user);

      // 2. Ambil data booking berdasarkan email pendaftar
      // Pastikan query mengambil semua status termasuk 'completed' agar riwayat tetap muncul
      const { data, error } = await supabase
        .from("bookings")
        .select(
          `
          *, 
          gunung:gunung_id ( 
            nama_gunung, 
            foto_url 
          )
        `,
        )
        .eq("email_pendaftar", session.user.email)
        .order("created_at", { ascending: false });

      if (error) {
        console.error("Error fetching history:", error.message);
      } else {
        setBookings(data || []);
      }

      setLoading(false);
    };

    fetchUserData();

    // 3. Optional: Realtime update jika admin mengubah status saat user sedang membuka halaman ini
    const channel = supabase
      .channel("schema-db-changes")
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "bookings" },
        () => fetchUserData(),
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [router]);

  // Handle Logout Function (Ditambahkan agar sinkron dengan Navbar)
  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.push("/");
    router.refresh();
  };

  if (loading)
    return (
      <div className="min-h-screen flex items-center justify-center bg-emerald-50 text-emerald-800 font-black tracking-widest uppercase">
        Memuat Petualanganmu...
      </div>
    );

  return (
    <div className="min-h-screen bg-gradient-to-br from-emerald-50 via-teal-50 to-cyan-50 font-sans text-slate-900 pb-20">
      {/* HEADER SECTION */}
      <header className="bg-white/60 backdrop-blur-md border-b border-white sticky top-0 z-50">
        <div className="max-w-6xl mx-auto px-6 py-5 flex justify-between items-center">
          <Link href="/" className="flex items-center gap-2 no-underline">
            <div className="w-8 h-8 bg-emerald-600 rounded-lg flex items-center justify-center text-white font-black">
              T
            </div>
            <h1 className="text-xl font-black uppercase text-slate-800 tracking-tighter text-transparent bg-clip-text bg-gradient-to-r from-emerald-600 to-teal-600">
              TrailMate
            </h1>
          </Link>
          <div className="flex items-center gap-4">
            <Link
              href="/profile"
              className="text-xs font-black uppercase tracking-widest text-emerald-700 hover:text-emerald-800 transition no-underline"
            >
              Profil Saya
            </Link>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-emerald-100 rounded-full flex items-center justify-center font-black text-emerald-600 border-2 border-white shadow-sm">
                {user?.email?.[0].toUpperCase()}
              </div>
              <button
                onClick={handleLogout}
                className="bg-rose-50 text-rose-600 border border-rose-100 px-4 py-2 rounded-full text-[10px] font-black uppercase tracking-widest hover:bg-rose-600 hover:text-white transition-all shadow-sm"
              >
                Keluar
              </button>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-6 pt-12">
        <div className="mb-12">
          <h2 className="text-4xl font-black text-slate-900 uppercase tracking-tighter italic">
            Riwayat Pendakian
          </h2>
          <p className="text-slate-500 font-medium mt-1">
            Pantau status pendaftaran dan kenangan perjalananmu.
          </p>
        </div>

        {bookings.length === 0 ? (
          <div className="bg-white/40 border-2 border-dashed border-slate-200 rounded-[40px] p-20 text-center">
            <div className="text-5xl mb-4 text-slate-300">🏔️</div>
            <h3 className="text-xl font-bold text-slate-400 uppercase tracking-widest">
              Belum Ada Jejak
            </h3>
            <p className="text-slate-400 text-sm mt-2 mb-8">
              Kamu belum pernah melakukan pendaftaran pendakian.
            </p>
            <Link
              href="/"
              className="bg-emerald-600 text-white px-8 py-4 rounded-full font-black uppercase text-xs tracking-widest shadow-xl shadow-emerald-100 hover:scale-105 transition-transform inline-block no-underline"
            >
              Cari Gunung Sekarang
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6">
            {bookings.map((b) => {
              const status = b.status?.toLowerCase();
              return (
                <div
                  key={b.id}
                  className="bg-white/70 backdrop-blur-md rounded-[32px] border border-white shadow-xl overflow-hidden hover:shadow-2xl transition-all duration-500 group"
                >
                  <div className="flex flex-col md:flex-row">
                    {/* FOTO GUNUNG */}
                    <div className="md:w-64 h-48 md:h-auto relative overflow-hidden">
                      <img
                        src={
                          b.gunung?.foto_url ||
                          "https://images.unsplash.com/photo-1464822759023-fed622ff2c3b"
                        }
                        className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700"
                        alt="Gunung"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
                      <div className="absolute bottom-4 left-4">
                        <p className="text-[10px] font-black text-white/80 uppercase tracking-[0.2em] mb-0.5">
                          Destinasi
                        </p>
                        <h4 className="text-white font-black uppercase text-lg">
                          {b.gunung?.nama_gunung}
                        </h4>
                      </div>
                    </div>

                    {/* DETAIL INFO */}
                    <div className="flex-1 p-8">
                      <div className="flex justify-between items-start mb-6">
                        <div>
                          <div className="text-[10px] font-mono text-emerald-600 font-bold bg-emerald-50 px-2 py-1 rounded-md mb-2 inline-block">
                            #{b.booking_code}
                          </div>
                          <p className="text-xs text-slate-400 font-bold uppercase tracking-widest">
                            Pendaftaran:{" "}
                            {new Date(b.created_at).toLocaleDateString(
                              "id-ID",
                              {
                                day: "numeric",
                                month: "long",
                                year: "numeric",
                              },
                            )}
                          </p>
                        </div>

                        {/* STATUS PILL */}
                        <div
                          className={`px-4 py-2 rounded-full text-[10px] font-black uppercase tracking-widest border shadow-sm
                          ${
                            status === "pending"
                              ? "bg-amber-100 text-amber-600 border-amber-200"
                              : status === "confirmed"
                                ? "bg-blue-100 text-blue-600 border-blue-200"
                                : status === "checked_in"
                                  ? "bg-emerald-500 text-white border-emerald-400 animate-pulse"
                                  : status === "completed"
                                    ? "bg-slate-800 text-white border-slate-700"
                                    : status === "re-upload"
                                      ? "bg-rose-100 text-rose-600 border-rose-200"
                                      : "bg-slate-100 text-slate-400"
                          }`}
                        >
                          {status === "pending"
                            ? "⏳ Menunggu Verifikasi"
                            : status === "confirmed"
                              ? "✅ Disetujui (Siap Naik)"
                              : status === "checked_in"
                                ? "🟢 Sedang di Gunung"
                                : status === "completed"
                                  ? "🏁 Pendakian Selesai"
                                  : status === "re-upload"
                                    ? "🔄 Mohon Upload Ulang"
                                    : status}
                        </div>
                      </div>

                      <div className="grid grid-cols-2 md:grid-cols-4 gap-6 mb-8">
                        <div>
                          <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">
                            Ketua Kelompok
                          </p>
                          <p className="text-sm font-bold text-slate-700">
                            {b.nama_pendaki}
                          </p>
                        </div>
                        <div>
                          <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">
                            Jumlah Anggota
                          </p>
                          <p className="text-sm font-bold text-slate-700">
                            {b.jumlah_pendaki} Jiwa
                          </p>
                        </div>
                        <div>
                          <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">
                            Total Biaya
                          </p>
                          <p className="text-sm font-bold text-emerald-700 italic">
                            Rp {b.total_harga?.toLocaleString("id-ID")}
                          </p>
                        </div>
                        <div>
                          <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">
                            Refund Status
                          </p>
                          <p className="text-sm font-bold text-slate-700">
                            {b.bukti_refund_url ? "💰 Dikembalikan" : "-"}
                          </p>
                        </div>
                      </div>

                      {/* ACTION BUTTONS (Khusus Status Tertentu) */}
                      <div className="flex flex-wrap gap-3 border-t border-slate-100 pt-6">
                        {status === "confirmed" && (
                          <Link
                            href={`/tiket/${b.booking_code}`}
                            className="bg-slate-900 text-white px-6 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest no-underline shadow-lg hover:bg-black transition-all"
                          >
                            Cetak Tiket QR
                          </Link>
                        )}
                        {status === "re-upload" && (
                          <div className="w-full">
                            <div className="bg-rose-50 border border-rose-100 p-4 rounded-2xl mb-4">
                              <p className="text-xs text-rose-700 font-bold leading-relaxed">
                                <span className="uppercase">
                                  Alasan Penolakan:
                                </span>{" "}
                                {b.alasan_penolakan ||
                                  "Mohon periksa kembali dokumen Anda."}
                              </p>
                            </div>
                            <button className="bg-rose-600 text-white px-6 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest shadow-lg shadow-rose-100">
                              Upload Ulang Bukti Bayar/Dokumen
                            </button>
                          </div>
                        )}
                        {status === "rejected" && b.bukti_refund_url && (
                          <Link
                            href={b.bukti_refund_url}
                            target="_blank"
                            className="bg-cyan-600 text-white px-6 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest no-underline shadow-lg"
                          >
                            Lihat Bukti Transfer Refund
                          </Link>
                        )}
                        {status === "completed" && (
                          <button className="bg-emerald-600 text-white px-6 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest shadow-lg opacity-50 cursor-default">
                            Selesai Didaki
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
