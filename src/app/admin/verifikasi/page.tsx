"use client";

import { useEffect, useState, useRef } from "react";
import { supabase } from "@/lib/supabase";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Html5QrcodeScanner } from "html5-qrcode";

export default function VerifikasiPage() {
  const router = useRouter();
  const [bookings, setBookings] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [userEmail, setUserEmail] = useState<string | null>(null);

  // --- State Pencarian & Scanner ---
  const [searchTerm, setSearchTerm] = useState("");
  const [showScanner, setShowScanner] = useState(false);
  const scannerRef = useRef<Html5QrcodeScanner | null>(null);

  // --- State Modal & Detail ---
  const [selectedMemberInfo, setSelectedMemberInfo] = useState<any[] | null>(
    null,
  );
  const [selectedRefundInfo, setSelectedRefundInfo] = useState<any | null>(
    null,
  );
  const [rejectModal, setRejectModal] = useState<{
    id: string;
    name: string;
    bankName: string;
    bankNo: string;
    bankHolder: string;
  } | null>(null);
  const [refundModal, setRefundModal] = useState<{
    id: string;
    name: string;
    bankName?: string;
    bankNo?: string;
    bankHolder?: string;
  } | null>(null);
  const [alasanReject, setAlasanReject] = useState("");
  const [uploadingRefund, setUploadingRefund] = useState(false);

  // --- 1. PROTEKSI HALAMAN ADMIN ---
  useEffect(() => {
    const checkAdminAccess = async () => {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      const ADMIN_EMAIL = "admin@trailmate.com";

      if (!session || session.user.email !== ADMIN_EMAIL) {
        alert("⛔ AKSES DITOLAK!");
        router.push("/");
        return;
      }

      setUserEmail(session.user.email);
      await fetchBookings();
    };
    checkAdminAccess();
  }, [router]);

  // --- 2. LOGIKA SCANNER KAMERA (VERSI TERBARU DENGAN FIX INITIALIZATION) ---
  useEffect(() => {
    if (showScanner) {
      // Memberikan jeda agar elemen <div id="reader"> benar-benar terpasang di DOM
      const timer = setTimeout(() => {
        try {
          if (!scannerRef.current) {
            scannerRef.current = new Html5QrcodeScanner(
              "reader",
              {
                fps: 10,
                qrbox: { width: 250, height: 250 },
                aspectRatio: 1.0,
                rememberLastUsedCamera: true,
              },
              /* verbose= */ false,
            );

            scannerRef.current.render(
              (decodedText) => {
                // Hasil scan langsung masuk ke search term untuk memicu filter unik
                setSearchTerm(decodedText);
                handleCloseScanner();
              },
              (error) => {
                // Callback error per frame scanning
              },
            );
          }
        } catch (err) {
          console.error("Gagal memulai scanner:", err);
        }
      }, 400);

      return () => {
        clearTimeout(timer);
      };
    }
  }, [showScanner]);

  const handleCloseScanner = () => {
    if (scannerRef.current) {
      scannerRef.current
        .clear()
        .catch((err) => console.error("Gagal mematikan kamera:", err));
      scannerRef.current = null;
    }
    setShowScanner(false);
  };

  // --- 3. AMBIL DATA DARI DATABASE ---
  const fetchBookings = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from("bookings")
      .select("*, gunung:gunung_id ( nama_gunung, id )")
      .order("created_at", { ascending: false });

    if (!error) setBookings(data || []);
    setLoading(false);
  };

  // --- 4. LOGIKA UPDATE STATUS & MANAJEMEN KUOTA ---
  const handleUpdateStatus = async (
    id: string,
    newStatus: string,
    alasan: string = "",
  ) => {
    const normalizedStatus = newStatus.toLowerCase();
    const { data: currentBooking } = await supabase
      .from("bookings")
      .select("gunung_id, jumlah_pendaki")
      .eq("id", id)
      .single();

    const { error: updateError } = await supabase
      .from("bookings")
      .update({ status: normalizedStatus, alasan_penolakan: alasan || null })
      .eq("id", id);

    if (updateError) {
      alert("Gagal update status: " + updateError.message);
      return;
    }

    if (normalizedStatus === "rejected" || normalizedStatus === "completed") {
      if (currentBooking && currentBooking.gunung_id) {
        const { data: gunungData } = await supabase
          .from("gunung")
          .select("sisa_kuota")
          .eq("id", currentBooking.gunung_id)
          .single();

        if (gunungData) {
          await supabase
            .from("gunung")
            .update({
              sisa_kuota: gunungData.sisa_kuota + currentBooking.jumlah_pendaki,
            })
            .eq("id", currentBooking.gunung_id);
        }
      }
    }

    const { data: booking } = await supabase
      .from("bookings")
      .select("*")
      .eq("id", id)
      .single();

    if (booking && booking.email_pendaftar) {
      try {
        await fetch("/api/send-notification", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            email: booking.email_pendaftar,
            nama: booking.nama_pendaki,
            kode: booking.booking_code,
            status: normalizedStatus,
            alasan: alasan,
          }),
        });
      } catch (err) {
        console.error("Gagal mengirim email:", err);
      }
    }

    await fetchBookings();
    setRejectModal(null);
    setAlasanReject("");
  };

  // --- 5. LOGIKA REFUND MANUAL ---
  const handleCompleteRefund = async (id: string, file: File) => {
    try {
      setUploadingRefund(true);
      const fileExt = file.name.split(".").pop();
      const fileName = `refund_proof_${id}_${Date.now()}.${fileExt}`;
      const filePath = `bukti-refund/${fileName}`;

      const { error: uploadError } = await supabase.storage
        .from("dokumen-pendaki")
        .upload(filePath, file);

      if (uploadError) throw uploadError;

      const {
        data: { publicUrl },
      } = supabase.storage.from("dokumen-pendaki").getPublicUrl(filePath);

      await supabase
        .from("bookings")
        .update({ status: "refunded", bukti_refund_url: publicUrl })
        .eq("id", id);

      alert("Refund Berhasil Dicatat!");
      setRefundModal(null);
      await fetchBookings();
    } catch (err: any) {
      alert("Error Refund: " + err.message);
    } finally {
      setUploadingRefund(false);
    }
  };

  // --- 6. LOGIKA FILTER UNIK (QR & KETIK) ---
  const filteredBookings = bookings.filter(
    (b) =>
      b.nama_pendaki?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      b.booking_code?.toLowerCase().includes(searchTerm.toLowerCase()),
  );

  if (loading)
    return (
      <div className="min-h-screen flex items-center justify-center bg-emerald-50 text-emerald-800 font-bold italic animate-pulse">
        ⏳ Memvalidasi Data Verifikasi...
      </div>
    );

  return (
    <div className="min-h-screen bg-gradient-to-br from-emerald-50 via-teal-100 to-cyan-100 font-sans text-slate-900 selection:bg-emerald-200 relative pb-20">
      <div className="fixed top-0 left-0 w-full h-full overflow-hidden -z-10 pointer-events-none">
        <div className="absolute top-[-10%] left-[-10%] w-[500px] h-[500px] bg-emerald-400/30 rounded-full blur-[100px]" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[600px] h-[600px] bg-cyan-400/30 rounded-full blur-[120px]" />
      </div>

      <nav className="sticky top-0 z-50 border-b border-white/40 bg-white/60 backdrop-blur-lg shadow-sm mb-12">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <Link
            href="/admin"
            className="flex items-center gap-3 group no-underline"
          >
            <img
              src="/logo.png"
              alt="TrailMate Logo"
              className="w-10 h-10 object-contain"
            />
            <h1 className="text-xl font-extrabold tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-emerald-800 to-teal-700">
              Verifikasi Panel
            </h1>
          </Link>
          <div className="flex gap-3">
            <Link
              href="/admin"
              className="bg-slate-900 text-white px-6 py-2.5 rounded-full text-xs font-bold uppercase tracking-widest hover:bg-slate-800 transition shadow-lg no-underline"
            >
              Dashboard
            </Link>
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-6">
        <div className="mb-16 text-center">
          <div className="inline-block px-4 py-1.5 rounded-full bg-white/50 border border-white/60 backdrop-blur-md text-emerald-800 text-[10px] font-black tracking-wider uppercase mb-4 shadow-sm">
            🔐 Administrator Only
          </div>
          <h2 className="text-4xl font-black text-slate-900 tracking-tight uppercase leading-none">
            Verifikasi
          </h2>
        </div>

        <div className="bg-white/40 backdrop-blur-xl p-3 rounded-[32px] border border-white/60 shadow-2xl mb-12 flex flex-col md:flex-row gap-3">
          <div className="relative flex-1 group">
            <div className="absolute left-6 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-emerald-600 transition-colors z-20">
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
                <circle cx="11" cy="11" r="8" />
                <path d="m21 21-4.3-4.3" />
              </svg>
            </div>
            <input
              type="text"
              placeholder="Scan QR atau Ketik Kode Booking (TRM-XXXXX)..."
              className="w-full bg-white/60 border border-white/60 rounded-[24px] py-4 pl-14 pr-14 focus:ring-2 focus:ring-emerald-400 outline-none font-bold text-slate-700 transition-all placeholder:text-slate-400 z-10"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
            {searchTerm && (
              <button
                onClick={() => setSearchTerm("")}
                type="button"
                className="absolute right-4 top-1/2 -translate-y-1/2 w-9 h-9 flex items-center justify-center bg-slate-200/80 hover:bg-rose-500 hover:text-white text-slate-600 rounded-full transition-all z-30 shadow-sm"
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M18 6 6 18" />
                  <path d="m6 6 12 12" />
                </svg>
              </button>
            )}
          </div>
          <button
            onClick={() => setShowScanner(true)}
            className="bg-emerald-600 hover:bg-emerald-700 text-white px-10 py-4 rounded-[24px] font-black uppercase text-xs tracking-[0.1em] transition-all flex items-center justify-center gap-3 shadow-xl shadow-emerald-200/50 group"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="group-hover:rotate-12 transition-transform"
            >
              <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" />
              <circle cx="12" cy="13" r="4" />
            </svg>{" "}
            Scan QR Tiket
          </button>
        </div>

        {showScanner && (
          <div className="fixed inset-0 bg-slate-900/90 backdrop-blur-xl z-[100] flex items-center justify-center p-6 animate-in fade-in duration-300">
            <div className="bg-white rounded-[40px] w-full max-w-lg p-8 relative shadow-2xl border border-white/20">
              <button
                onClick={handleCloseScanner}
                className="absolute top-6 right-6 w-10 h-10 bg-slate-100 rounded-full flex items-center justify-center text-slate-500 hover:text-rose-500 hover:bg-rose-50 transition-all font-black shadow-sm"
              >
                ✕
              </button>
              <h3 className="text-center font-black mb-6 uppercase tracking-widest text-slate-800 italic">
                Arahkan QR ke Kamera
              </h3>

              <div
                id="reader"
                className="overflow-hidden rounded-[24px] border-4 border-emerald-500 shadow-inner bg-slate-50"
                style={{ minHeight: "300px" }}
              ></div>

              <div className="mt-6 p-4 bg-emerald-50 rounded-2xl border border-emerald-100">
                <p className="text-[10px] text-emerald-800 font-bold uppercase mb-2 text-center">
                  Masalah dengan kamera?
                </p>
                <button
                  onClick={() => {
                    handleCloseScanner();
                    setTimeout(() => setShowScanner(true), 100);
                  }}
                  className="w-full py-2 bg-white border border-emerald-200 rounded-xl text-[9px] font-black uppercase text-emerald-700 hover:bg-emerald-100 transition-all"
                >
                  Muat Ulang Izin Kamera
                </button>
              </div>
              <p className="mt-4 text-[8px] text-center text-slate-400 uppercase font-medium leading-relaxed">
                Pastikan izin kamera sudah diberikan di pengaturan browser &
                menggunakan protokol HTTPS.
              </p>
            </div>
          </div>
        )}

        <div className="bg-white/40 backdrop-blur-xl rounded-[40px] border border-white/60 shadow-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead className="bg-emerald-600/5 border-b border-emerald-100/50 text-[10px] font-black text-emerald-800 uppercase tracking-[0.2em]">
                <tr>
                  <th className="px-8 py-7">Pendaki / Kelompok</th>
                  <th className="px-6 py-7 text-center">Tujuan</th>
                  <th className="px-6 py-7 text-center">Dokumen</th>
                  <th className="px-6 py-7 text-center">Keuangan</th>
                  <th className="px-6 py-7 text-center">Status</th>
                  <th className="px-8 py-7 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-emerald-100/30">
                {filteredBookings.map((item) => {
                  const currentStatus = item.status?.toLowerCase();
                  return (
                    <tr
                      key={item.id}
                      className={`${currentStatus === "checked_in" ? "bg-emerald-50/40" : currentStatus === "completed" ? "bg-slate-50 opacity-60" : ""} hover:bg-white/60 transition duration-300 items-center`}
                    >
                      <td className="px-8 py-6">
                        <div className="font-black text-slate-800 text-base uppercase tracking-tight leading-none">
                          {item.nama_pendaki}
                        </div>
                        <div className="text-[9px] font-mono text-emerald-600 font-bold bg-emerald-100/50 border border-emerald-200/50 px-2 py-0.5 rounded mt-2 inline-block">
                          #{item.booking_code}
                        </div>
                      </td>
                      <td className="px-6 py-6 text-center font-black text-slate-700 uppercase text-xs">
                        {item.gunung?.nama_gunung || "-"}
                      </td>
                      <td className="px-6 py-6 text-center">
                        <button
                          onClick={() =>
                            setSelectedMemberInfo(item.members_info)
                          }
                          className="text-[10px] font-black text-emerald-700 bg-emerald-100/40 border border-emerald-200 px-5 py-2 rounded-full hover:bg-emerald-600 hover:text-white transition-all hover:scale-105 uppercase tracking-wider"
                        >
                          Lihat Berkas
                        </button>
                      </td>
                      <td className="px-6 py-6 text-center">
                        <div className="flex flex-col items-center gap-1.5">
                          {/* KETERANGAN METODE PEMBAYARAN */}
                          <span
                            className={`px-2 py-0.5 rounded text-[8px] font-black uppercase tracking-tighter shadow-sm border ${item.payment_method?.includes("Tunai") ? "bg-slate-100 text-slate-500 border-slate-200" : "bg-emerald-600 text-white border-emerald-500"}`}
                          >
                            {item.payment_method || "BELUM BAYAR"}
                          </span>

                          <span className="font-black text-slate-800 text-[11px] mb-1">
                            Rp {item.total_harga?.toLocaleString("id-ID")}
                          </span>

                          {item.bukti_bayar_url ? (
                            <Link
                              href={item.bukti_bayar_url}
                              target="_blank"
                              className="text-cyan-600 text-[9px] font-black uppercase underline decoration-2 decoration-cyan-200 hover:text-cyan-800 transition-colors"
                            >
                              Lihat Struk
                            </Link>
                          ) : (
                            <span className="text-slate-400 text-[9px] font-bold uppercase italic">
                              Beres di Basecamp
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-6 py-6 text-center">
                        <span
                          className={`inline-block whitespace-nowrap px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest shadow-sm border
                          ${currentStatus === "confirmed" ? "bg-blue-500 text-white border-blue-400" : currentStatus === "checked_in" ? "bg-emerald-600 text-white border-emerald-500 animate-pulse" : currentStatus === "completed" ? "bg-slate-800 text-white border-slate-700" : currentStatus === "re-upload" ? "bg-amber-500 text-white border-amber-400" : currentStatus === "rejected" || currentStatus === "refund_requested" ? "bg-rose-500 text-white border-rose-400" : currentStatus === "refunded" ? "bg-emerald-600 text-white border-emerald-500" : "bg-white/50 text-slate-400 border-slate-200"}`}
                        >
                          {currentStatus === "confirmed"
                            ? "Siap Naik"
                            : currentStatus === "checked_in"
                              ? "🟢 Di Gunung"
                              : currentStatus === "completed"
                                ? "🏁 Selesai"
                                : currentStatus === "re-upload"
                                  ? "🔄 Re-Upload"
                                  : currentStatus === "refunded"
                                    ? "DANA DIKEMBALIKAN"
                                    : currentStatus === "refund_requested"
                                      ? "PROSES REFUND"
                                      : currentStatus}
                        </span>
                      </td>
                      <td className="px-8 py-6 text-right">
                        <div className="flex justify-end gap-2.5">
                          {currentStatus === "pending" && (
                            <>
                              <button
                                onClick={() =>
                                  handleUpdateStatus(item.id, "confirmed")
                                }
                                className="w-11 h-11 flex items-center justify-center bg-emerald-500 text-white rounded-2xl shadow-lg shadow-emerald-200/50 hover:scale-110 active:scale-95 transition-all text-xl"
                                title="Konfirmasi"
                              >
                                ✓
                              </button>
                              <button
                                onClick={() =>
                                  handleUpdateStatus(
                                    item.id,
                                    "re-upload",
                                    "Dokumen atau bukti bayar kurang jelas. Silakan unggah ulang.",
                                  )
                                }
                                className="w-11 h-11 flex items-center justify-center bg-amber-500 text-white rounded-2xl shadow-lg shadow-amber-200/50 hover:scale-110 active:scale-95 transition-all text-xl"
                                title="Minta Re-Upload"
                              >
                                🔄
                              </button>
                              <button
                                onClick={() =>
                                  setRejectModal({
                                    id: item.id,
                                    name: item.nama_pendaki,
                                    bankName: item.bank_refund_name || "-",
                                    bankNo: item.bank_refund_no || "-",
                                    bankHolder: item.bank_refund_holder || "-",
                                  })
                                }
                                className="w-11 h-11 flex items-center justify-center bg-rose-500 text-white rounded-2xl shadow-lg shadow-rose-200/50 hover:scale-110 active:scale-95 transition-all text-xl"
                                title="Tolak"
                              >
                                ×
                              </button>
                            </>
                          )}

                          {(currentStatus === "refund_requested" ||
                            currentStatus === "rejected") &&
                            item.bank_refund_no && (
                              <button
                                onClick={() =>
                                  setRefundModal({
                                    id: item.id,
                                    name: item.nama_pendaki,
                                    bankName: item.bank_refund_name,
                                    bankNo: item.bank_refund_no,
                                    bankHolder: item.bank_refund_holder,
                                  })
                                }
                                className="bg-slate-900 text-white px-6 py-2.5 rounded-2xl text-[10px] font-black uppercase shadow-lg hover:-translate-y-1 transition-all"
                              >
                                Selesaikan Refund
                              </button>
                            )}

                          {currentStatus === "confirmed" && (
                            <button
                              onClick={() =>
                                handleUpdateStatus(item.id, "checked_in")
                              }
                              className="bg-emerald-600 text-white px-7 py-3 rounded-2xl text-[10px] font-black uppercase shadow-lg shadow-emerald-200/50 hover:-translate-y-1 transition-all"
                            >
                              Check-In Pendaki
                            </button>
                          )}
                          {currentStatus === "checked_in" && (
                            <button
                              onClick={() =>
                                handleUpdateStatus(item.id, "completed")
                              }
                              className="bg-slate-900 text-white px-7 py-3 rounded-2xl text-[10px] font-black uppercase shadow-lg hover:-translate-y-1 transition-all"
                            >
                              🏁 Mark Selesai
                            </button>
                          )}
                          {(currentStatus === "completed" ||
                            currentStatus === "rejected" ||
                            currentStatus === "refunded" ||
                            currentStatus === "re-upload" ||
                            currentStatus === "refund_requested") && (
                            <button
                              onClick={() =>
                                handleUpdateStatus(item.id, "pending")
                              }
                              className="text-[9px] font-black text-slate-400 hover:text-emerald-600 uppercase tracking-widest transition-colors border-b border-transparent hover:border-emerald-600"
                            >
                              Reset Status
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </main>

      {/* --- MODAL VIEW DOKUMEN --- */}
      {selectedMemberInfo && (
        <div className="fixed inset-0 bg-slate-900/80 backdrop-blur-md z-[110] flex items-center justify-center p-6 overflow-y-auto animate-in zoom-in duration-300">
          <div className="bg-white rounded-[48px] p-10 max-w-5xl w-full shadow-2xl border border-white/20">
            <div className="flex justify-between items-center mb-10 border-b border-slate-100 pb-8">
              <h3 className="text-3xl font-black text-slate-800 uppercase tracking-tighter italic">
                Validasi Manifest
              </h3>
              <button
                onClick={() => setSelectedMemberInfo(null)}
                className="w-14 h-14 bg-slate-100 rounded-full flex items-center justify-center text-slate-400 hover:text-slate-900 hover:rotate-90 transition-all text-2xl shadow-inner"
              >
                ✕
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 max-h-[60vh] overflow-y-auto pr-4 custom-scrollbar">
              {selectedMemberInfo.map((m: any, i: number) => (
                <div
                  key={i}
                  className="p-8 border border-emerald-50 rounded-[40px] bg-slate-50/50 shadow-inner group hover:bg-white hover:border-emerald-200 transition-all duration-300"
                >
                  <p className="font-black text-slate-800 uppercase text-[11px] mb-6 tracking-widest flex items-center gap-3">
                    <span className="w-8 h-8 bg-emerald-600 text-white rounded-xl flex items-center justify-center text-xs shadow-lg shadow-emerald-200">
                      {i + 1}
                    </span>
                    {m.role}:{" "}
                    <span className="text-emerald-700 underline underline-offset-4">
                      {m.nama}
                    </span>
                    <span className="font-mono text-slate-400 text-[10px] ml-auto">
                      NIK: {m.nik}
                    </span>
                  </p>
                  <div className="grid grid-cols-2 gap-6">
                    <Link
                      href={m.ktp_url}
                      target="_blank"
                      className="relative rounded-[24px] overflow-hidden border-4 border-white shadow-xl block aspect-square group/img"
                    >
                      <img
                        src={m.ktp_url}
                        className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700"
                        alt="KTP"
                      />
                    </Link>
                    <Link
                      href={m.surat_sehat_url}
                      target="_blank"
                      className="relative rounded-[24px] overflow-hidden border-4 border-white shadow-xl block aspect-square group/img"
                    >
                      <img
                        src={m.surat_sehat_url}
                        className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700"
                        alt="Sehat"
                      />
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* --- MODAL TOLAK --- */}
      {rejectModal && (
        <div className="fixed inset-0 bg-slate-900/90 backdrop-blur-xl z-[120] flex items-center justify-center p-6 animate-in zoom-in duration-200">
          <div className="bg-white rounded-[48px] p-10 max-w-md w-full shadow-2xl text-center border border-rose-50">
            <div className="w-20 h-20 bg-rose-50 text-rose-500 rounded-full flex items-center justify-center text-4xl mb-6 mx-auto shadow-inner">
              ⚠️
            </div>
            <h3 className="text-3xl font-black text-slate-800 mb-2 uppercase tracking-tighter italic leading-none">
              Tolak Verifikasi
            </h3>
            <p className="text-slate-400 text-[10px] font-bold uppercase tracking-[0.15em] mb-4">
              Pendaftar: {rejectModal.name}
            </p>
            <textarea
              className="w-full bg-slate-50 border-2 border-slate-100 rounded-[24px] p-6 text-sm outline-none mb-8 min-h-[140px] focus:ring-2 focus:ring-rose-400 transition-all font-medium"
              placeholder="Contoh: Pendaftaran ditolak karena bukti pembayaran tidak sah..."
              value={alasanReject}
              onChange={(e) => setAlasanReject(e.target.value)}
            />
            <div className="flex gap-4">
              <button
                onClick={() => setRejectModal(null)}
                className="flex-1 font-black text-slate-400 hover:text-slate-800 uppercase text-xs tracking-widest transition-colors"
              >
                Batal
              </button>
              <button
                onClick={() =>
                  handleUpdateStatus(rejectModal.id, "rejected", alasanReject)
                }
                className="flex-[2.5] bg-rose-600 text-white py-5 rounded-[24px] font-black uppercase text-xs shadow-xl hover:bg-rose-700 transition-all"
              >
                Kirim Penolakan
              </button>
            </div>
          </div>
        </div>
      )}

      {/* --- MODAL REFUND --- */}
      {refundModal && (
        <div className="fixed inset-0 bg-slate-900/90 backdrop-blur-xl z-[130] flex items-center justify-center p-6 animate-in zoom-in duration-200">
          <div className="bg-white rounded-[48px] p-10 max-w-md w-full shadow-2xl text-center border border-emerald-50">
            <div className="w-20 h-20 bg-emerald-50 text-emerald-500 rounded-full flex items-center justify-center text-4xl mb-6 mx-auto shadow-inner">
              💸
            </div>
            <h3 className="text-3xl font-black text-slate-800 mb-2 uppercase tracking-tighter italic leading-none">
              Selesaikan Refund
            </h3>
            <p className="text-slate-400 text-[10px] font-bold uppercase tracking-widest mb-4">
              Pendaftar: {refundModal.name}
            </p>

            <div className="bg-emerald-50 border-2 border-dashed border-emerald-100 rounded-3xl p-6 mb-8 text-left">
              <p className="text-[10px] font-black text-emerald-700 uppercase tracking-widest mb-3 italic">
                Tujuan Transfer Balik:
              </p>
              <div className="space-y-1">
                <p className="text-sm font-black text-slate-800">
                  {refundModal.bankName}
                </p>
                <p className="text-lg font-mono font-black text-emerald-800 tracking-tighter">
                  {refundModal.bankNo}
                </p>
                <p className="text-xs font-bold text-slate-500 italic">
                  A/N: {refundModal.bankHolder}
                </p>
              </div>
            </div>

            <input
              type="file"
              accept="image/*"
              id="refund-file-input"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) handleCompleteRefund(refundModal.id, file);
              }}
            />
            <label
              htmlFor="refund-file-input"
              className={`w-full bg-emerald-600 text-white py-4 rounded-[24px] font-black uppercase text-xs shadow-xl shadow-emerald-200/50 cursor-pointer flex items-center justify-center gap-3 hover:bg-emerald-700 transition-all ${uploadingRefund ? "opacity-50 pointer-events-none" : ""}`}
            >
              {uploadingRefund
                ? "Sedang Mengunggah..."
                : "Pilih Foto Struk Transfer"}
            </label>
            <button
              onClick={() => setRefundModal(null)}
              className="mt-6 text-[10px] font-black text-slate-400 hover:text-slate-800 uppercase tracking-widest transition-colors"
            >
              Batal
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
