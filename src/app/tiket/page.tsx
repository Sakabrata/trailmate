"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import Link from "next/link";
import { useRouter } from "next/navigation";
import QRCode from "react-qr-code";

export default function TiketPage() {
  const router = useRouter();
  const [bookings, setBookings] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // State untuk Modal Refund
  const [refundModal, setRefundModal] = useState<any | null>(null);
  const [refundData, setRefundData] = useState({
    bank_name: "",
    account_no: "",
    account_holder: "",
  });
  const [submittingRefund, setSubmittingRefund] = useState(false);

  useEffect(() => {
    fetchMyBookings();
  }, [router]);

  const fetchMyBookings = async () => {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      router.push("/login");
      return;
    }

    const { data, error } = await supabase
      .from("bookings")
      .select(
        `*, gunung:gunung_id ( nama_gunung, lokasi, foto_url, ketinggian )`,
      )
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Error fetching tickets:", error.message);
    } else {
      setBookings(data || []);
    }
    setLoading(false);
  };

  const handleRequestRefund = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmittingRefund(true);
    const { error } = await supabase
      .from("bookings")
      .update({
        status: "refund_requested",
        bank_refund_name: refundData.bank_name,
        bank_refund_no: refundData.account_no,
        bank_refund_holder: refundData.account_holder,
      })
      .eq("id", refundModal.id);

    if (error) {
      alert("Gagal mengajukan refund: " + error.message);
    } else {
      alert("Pengajuan pembatalan terkirim.");
      setRefundModal(null);
      fetchMyBookings();
    }
    setSubmittingRefund(false);
  };

  // FUNGSI PRINT KHUSUS
  const handlePrint = () => {
    window.print();
  };

  if (loading)
    return (
      <div className="min-h-screen flex items-center justify-center bg-emerald-50 text-emerald-800 font-bold">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-4 border-emerald-600 border-t-transparent rounded-full animate-spin"></div>
          <p className="tracking-widest uppercase text-xs">
            Menyiapkan Tiket Anda...
          </p>
        </div>
      </div>
    );

  return (
    <div className="min-h-screen bg-gradient-to-br from-emerald-50 via-teal-100 to-cyan-100 font-sans text-slate-900 py-12 px-4 relative selection:bg-emerald-200">
      <style jsx global>{`
        .print-only {
          display: none;
        }

        @media print {
          .no-print,
          nav,
          button,
          .Orbs_Background {
            display: none !important;
          }
          body {
            background: white !important;
          }
          .print-only {
            display: block !important;
            width: 100%;
          }
          .ticket-pdf {
            border: 2px dashed #ccc;
            padding: 40px;
            text-align: center;
            background: white;
            page-break-after: always;
          }
          .qr-center {
            display: flex;
            justify-content: center;
            margin: 30px 0;
          }
          .manifest-table {
            width: 100%;
            border-collapse: collapse;
            margin-top: 20px;
            text-align: left;
          }
          .manifest-table th,
          .manifest-table td {
            border-bottom: 1px solid #eee;
            padding: 10px;
            font-size: 12px;
          }
        }
      `}</style>

      <div className="fixed top-0 left-0 w-full h-full overflow-hidden -z-10 pointer-events-none no-print">
        <div className="absolute top-[-10%] left-[-10%] w-[500px] h-[500px] bg-emerald-400/30 rounded-full blur-[100px]" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[600px] h-[600px] bg-cyan-400/30 rounded-full blur-[120px]" />
      </div>

      <div className="max-w-4xl mx-auto relative z-10 no-print">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-end mb-12 gap-6 no-print">
          <div>
            <h1 className="text-4xl font-black text-slate-900 tracking-tight mb-2 uppercase">
              TIKET SAYA
            </h1>
            <p className="text-slate-600 font-medium text-sm italic">
              Monitor status verifikasi dan unduh e-tiket pendakian Anda.
            </p>
          </div>
          <Link
            href="/"
            className="bg-white/60 backdrop-blur-md border border-white px-6 py-2.5 rounded-full font-bold text-slate-700 shadow-sm hover:bg-white transition no-underline flex items-center gap-2 group text-xs uppercase tracking-widest"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="group-hover:-translate-x-1 transition-transform"
            >
              <path d="m15 18-6-6 6-6" />
            </svg>
            Kembali ke Beranda
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-8">
          {bookings.map((item) => {
            const currentStatus = item.status?.toLowerCase();
            // Cek apakah pembayaran dilakukan via Transfer/QRIS (butuh refund)
            const needsRefund =
              item.payment_method?.toLowerCase() !== "tunai" &&
              item.payment_method?.toLowerCase() !== "cash" &&
              item.payment_method?.toLowerCase() !== "bayar di tempat";

            return (
              <div
                key={item.id}
                className="bg-white/70 backdrop-blur-md rounded-[32px] border border-white shadow-2xl overflow-hidden transition-all flex flex-col md:flex-row min-h-[300px] print-area"
              >
                <div className="md:w-1/3 h-56 md:h-auto relative">
                  <img
                    src={
                      item.gunung?.foto_url ||
                      "https://images.unsplash.com/photo-1464822759023-fed622ff2c3b"
                    }
                    alt="Gunung"
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-900/80 via-transparent to-transparent"></div>
                  <div className="absolute bottom-6 left-6 text-white">
                    <p className="text-[10px] font-black uppercase tracking-[0.2em] opacity-80 mb-1 text-emerald-400">
                      Destinasi
                    </p>
                    <p className="font-black text-xl leading-tight">
                      {item.gunung?.nama_gunung}
                    </p>
                    <p className="text-[10px] opacity-70 mt-1 font-bold">
                      {item.gunung?.lokasi} • {item.gunung?.ketinggian} MDPL
                    </p>
                  </div>
                </div>

                <div className="p-8 md:w-2/3 flex flex-col justify-between bg-white/50">
                  <div>
                    <div className="flex justify-between items-start mb-6 gap-4">
                      <div>
                        <h3 className="text-2xl font-black text-slate-900 mb-2 text-emerald-800 uppercase tracking-tighter">
                          E-Reservation
                        </h3>
                        <p className="text-[11px] text-slate-500 font-mono font-bold uppercase tracking-widest bg-slate-100 px-2 py-0.5 rounded">
                          ID: {item.booking_code}
                        </p>
                      </div>
                      <span
                        className={`px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-[0.1em] border shadow-sm shrink-0 no-print
                        ${currentStatus === "confirmed" ? "bg-emerald-500 text-white border-emerald-400" : currentStatus === "checked_in" ? "bg-blue-600 text-white border-blue-400 animate-pulse" : currentStatus === "completed" ? "bg-slate-800 text-white border-slate-700" : currentStatus === "re-upload" ? "bg-orange-500 text-white border-orange-400 animate-pulse" : currentStatus === "rejected" || currentStatus === "refund_requested" ? "bg-rose-600 text-white border-rose-500" : "bg-slate-100 text-slate-400 border-slate-200"}`}
                      >
                        {currentStatus === "confirmed"
                          ? "Disetujui"
                          : currentStatus === "checked_in"
                            ? "Sedang Mendaki"
                            : currentStatus === "completed"
                              ? "Selesai Mendaki"
                              : currentStatus === "re-upload"
                                ? "Re-upload"
                                : currentStatus === "rejected"
                                  ? "Ditolak"
                                  : currentStatus === "refund_requested"
                                    ? "Refund Diproses"
                                    : currentStatus === "refunded"
                                      ? "Sudah Refund"
                                      : "Menunggu"}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-4 mb-6">
                      <div className="bg-emerald-50/60 p-4 rounded-2xl border border-emerald-100/50">
                        <p className="text-[10px] text-emerald-800 font-black uppercase mb-1">
                          Tanggal Naik
                        </p>
                        <p className="text-sm font-black text-slate-800">
                          {new Date(item.tanggal_pendakian).toLocaleDateString(
                            "id-ID",
                            { day: "numeric", month: "long", year: "numeric" },
                          )}
                        </p>
                      </div>
                      <div className="bg-emerald-50/60 p-4 rounded-2xl border border-emerald-100/50">
                        <p className="text-[10px] text-emerald-800 font-black uppercase mb-1">
                          Jumlah Pax
                        </p>
                        <p className="text-sm font-black text-slate-800">
                          {item.jumlah_pendaki} Pendaki
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="pt-5 border-t border-slate-200/50">
                    {currentStatus === "confirmed" ||
                    currentStatus === "checked_in" ? (
                      <div className="flex flex-col gap-4">
                        <div className="flex flex-col sm:flex-row items-center gap-6">
                          <div className="bg-white p-3 rounded-xl shadow-inner border border-slate-100 flex items-center justify-center">
                            <QRCode value={item.booking_code} size={60} />
                          </div>
                          <button
                            onClick={handlePrint}
                            className="flex-1 bg-slate-900 text-white py-4 rounded-2xl text-[11px] font-black uppercase tracking-[0.2em] hover:bg-slate-800 transition shadow-xl no-print"
                          >
                            Cetak Tiket PDF
                          </button>
                        </div>
                        {currentStatus === "confirmed" && needsRefund && (
                          <button
                            onClick={() => setRefundModal(item)}
                            className="text-[10px] font-bold text-rose-500 hover:text-rose-700 uppercase tracking-widest transition no-print"
                          >
                            Ajukan Pembatalan & Refund
                          </button>
                        )}
                        {currentStatus === "checked_in" && (
                          <p className="text-center text-[10px] font-black text-blue-600 uppercase tracking-widest">
                            Selamat Mendaki! Jangan Lupa Bawa Turun Sampah Anda.
                          </p>
                        )}
                      </div>
                    ) : currentStatus === "completed" ? (
                      <div className="bg-emerald-50 p-4 rounded-2xl border border-emerald-100 text-center">
                        <p className="text-emerald-800 text-[10px] font-black uppercase tracking-widest">
                          🏁 Pendakian Selesai. Terima kasih!
                        </p>
                      </div>
                    ) : currentStatus === "re-upload" ? (
                      <div className="space-y-4">
                        <div className="bg-orange-50 border border-orange-200 p-4 rounded-2xl flex items-center gap-4">
                          <div className="w-10 h-10 bg-orange-100 rounded-full flex items-center justify-center text-orange-600 font-black">
                            !
                          </div>
                          <div>
                            <p className="text-orange-900 text-[11px] font-black uppercase">
                              Alasan Re-upload:
                            </p>
                            <p className="text-orange-800 text-xs font-bold leading-tight">
                              {item.alasan_penolakan ||
                                "Mohon perbaiki dokumen pendaftaran Anda."}
                            </p>
                          </div>
                        </div>
                        <Link
                          href={`/booking/${item.gunung_id}?edit=${item.id}`}
                          className="w-full bg-orange-600 text-white py-3.5 rounded-2xl text-[11px] font-black text-center no-underline uppercase block shadow-lg no-print"
                        >
                          Perbaiki Dokumen Sekarang
                        </Link>
                      </div>
                    ) : currentStatus === "rejected" ? (
                      <div className="bg-rose-50 border border-rose-200 p-5 rounded-2xl">
                        <div className="flex items-center gap-2 mb-2 text-rose-900 font-black uppercase text-[11px]">
                          <svg
                            xmlns="http://www.w3.org/2000/svg"
                            width="14"
                            height="14"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="3"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          >
                            <circle cx="12" cy="12" r="10" />
                            <line x1="15" y1="9" x2="9" y2="15" />
                            <line x1="9" y1="9" x2="15" y2="15" />
                          </svg>
                          Pengajuan Ditolak
                        </div>
                        <p
                          className={`text-rose-800 text-xs leading-relaxed font-bold ${needsRefund ? "mb-4" : ""}`}
                        >
                          {item.alasan_penolakan ||
                            "Mohon maaf, Anda tidak memenuhi kriteria pendakian."}
                        </p>
                        {/* TOMBOL REFUND HANYA UNTUK TRANSFER/QRIS */}
                        {needsRefund && (
                          <button
                            onClick={() => setRefundModal(item)}
                            className="w-full bg-rose-600 text-white py-3 rounded-2xl text-[10px] font-black uppercase tracking-widest no-print shadow-lg hover:bg-rose-700 transition-all flex items-center justify-center gap-2"
                          >
                            <svg
                              xmlns="http://www.w3.org/2000/svg"
                              width="14"
                              height="14"
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="3"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            >
                              <rect width="20" height="14" x="2" y="5" rx="2" />
                              <line x1="2" x2="22" y1="10" y2="10" />
                            </svg>
                            Kasih Rekening Refund
                          </button>
                        )}
                      </div>
                    ) : currentStatus === "refund_requested" ? (
                      <div className="bg-rose-50 p-4 rounded-2xl border border-rose-100 text-center">
                        <p className="text-rose-800 text-[10px] font-black uppercase tracking-widest animate-pulse">
                          Permintaan Refund Sedang Diverifikasi Admin
                        </p>
                      </div>
                    ) : currentStatus === "refunded" ? (
                      <div className="space-y-3">
                        <div className="bg-slate-100 p-4 rounded-2xl border border-slate-200 text-center">
                          <p className="text-slate-600 text-[10px] font-black uppercase">
                            Refund Telah Selesai Ditransfer
                          </p>
                        </div>
                        {item.bukti_refund_url && (
                          <Link
                            href={item.bukti_refund_url}
                            target="_blank"
                            className="block text-center text-[10px] font-bold text-emerald-600 underline uppercase tracking-widest no-print"
                          >
                            Lihat Bukti Transfer Balik
                          </Link>
                        )}
                      </div>
                    ) : (
                      <div className="text-center">
                        <p className="text-slate-400 text-[10px] font-black uppercase tracking-widest animate-pulse">
                          STATUS: SEDANG DIVERIFIKASI PETUGAS BASECAMP
                        </p>
                        {needsRefund && (
                          <button
                            onClick={() => setRefundModal(item)}
                            className="mt-2 text-[9px] font-bold text-slate-400 hover:text-rose-500 uppercase tracking-widest transition no-print"
                          >
                            Batalkan Pesanan
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* MODAL PRINT-ONLY TICKET */}
      <div className="print-only">
        {bookings
          .filter(
            (b) =>
              b.status.toLowerCase() === "confirmed" ||
              b.status.toLowerCase() === "checked_in",
          )
          .map((item) => (
            <div key={item.id} className="ticket-pdf">
              <h1
                style={{
                  fontSize: "24px",
                  fontWeight: "900",
                  color: "#065f46",
                }}
              >
                TRAILMATE OFFICIAL TICKET
              </h1>
              <p style={{ color: "#666", fontSize: "12px" }}>
                Pindai QR Code ini di Gerbang Basecamp{" "}
                {item.gunung?.nama_gunung}
              </p>
              <div className="qr-center">
                <QRCode value={item.booking_code} size={250} />
              </div>
              <h2 style={{ fontSize: "20px", fontWeight: "800" }}>
                #{item.booking_code}
              </h2>
              <p style={{ fontSize: "14px", margin: "5px 0" }}>
                Destinasi:{" "}
                <strong>
                  {item.gunung?.nama_gunung} ({item.gunung?.ketinggian} MDPL)
                </strong>
              </p>
              <p style={{ fontSize: "14px" }}>
                Tanggal Naik:{" "}
                <strong>
                  {new Date(item.tanggal_pendakian).toLocaleDateString(
                    "id-ID",
                    { day: "numeric", month: "long", year: "numeric" },
                  )}
                </strong>
              </p>
              <div style={{ marginTop: "40px" }}>
                <h3
                  style={{
                    textAlign: "left",
                    fontSize: "12px",
                    borderBottom: "2px solid #000",
                    paddingBottom: "5px",
                    fontWeight: "900",
                  }}
                >
                  MANIFEST PENDAKI ({item.jumlah_pendaki} ORANG)
                </h3>
                <table className="manifest-table">
                  <thead>
                    <tr>
                      <th>NO</th>
                      <th>NAMA LENGKAP</th>
                      <th>NIK / KTP</th>
                      <th>ROLE</th>
                    </tr>
                  </thead>
                  <tbody>
                    {item.members_info?.map((m: any, i: number) => (
                      <tr key={i}>
                        <td>{i + 1}</td>
                        <td>{m.nama}</td>
                        <td>{m.nik}</td>
                        <td>{m.role}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div
                style={{
                  marginTop: "50px",
                  fontSize: "10px",
                  color: "#999",
                  fontStyle: "italic",
                }}
              >
                Tiket digital ini adalah bukti sah registrasi melalui aplikasi
                TrailMate.
              </div>
            </div>
          ))}
      </div>

      {/* MODAL REFUND FORM */}
      {refundModal && (
        <div className="fixed inset-0 bg-slate-900/80 backdrop-blur-md z-[100] flex items-center justify-center p-4 no-print">
          <div className="bg-white rounded-[48px] p-10 max-w-md w-full shadow-2xl border border-white/20 animate-in zoom-in duration-200">
            <h3 className="text-2xl font-black text-slate-800 mb-2 uppercase tracking-tighter text-center">
              Detail Pengembalian Dana
            </h3>
            <p className="text-slate-400 text-[10px] font-bold uppercase tracking-widest text-center mb-8">
              Dana akan ditransfer oleh Admin Basecamp
            </p>
            <form onSubmit={handleRequestRefund} className="space-y-4">
              <input
                required
                type="text"
                placeholder="Nama Bank / E-Wallet (Contoh: BCA / Dana)"
                className="w-full bg-slate-50 border-2 border-slate-100 rounded-2xl p-4 text-sm outline-none focus:border-emerald-500 transition-all font-bold"
                value={refundData.bank_name}
                onChange={(e) =>
                  setRefundData({ ...refundData, bank_name: e.target.value })
                }
              />
              <input
                required
                type="number"
                placeholder="Nomor Rekening / HP"
                className="w-full bg-slate-50 border-2 border-slate-100 rounded-2xl p-4 text-sm outline-none focus:border-emerald-500 transition-all font-bold"
                value={refundData.account_no}
                onChange={(e) =>
                  setRefundData({ ...refundData, account_no: e.target.value })
                }
              />
              <input
                required
                type="text"
                placeholder="Nama Pemilik Akun"
                className="w-full bg-slate-50 border-2 border-slate-100 rounded-2xl p-4 text-sm outline-none focus:border-emerald-500 transition-all font-bold"
                value={refundData.account_holder}
                onChange={(e) =>
                  setRefundData({
                    ...refundData,
                    account_holder: e.target.value,
                  })
                }
              />
              <div className="flex gap-4 pt-4">
                <button
                  type="button"
                  onClick={() => setRefundModal(null)}
                  className="flex-1 font-black text-slate-400 uppercase text-xs"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={submittingRefund}
                  className="flex-[2] bg-rose-600 text-white py-4 rounded-2xl font-black uppercase text-xs shadow-xl shadow-rose-200/50 hover:bg-rose-700 transition-all"
                >
                  {submittingRefund ? "Mengirim..." : "Kirim Data"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
