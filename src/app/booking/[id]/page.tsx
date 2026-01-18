"use client";

import { useEffect, useState, Suspense } from "react";
import { supabase } from "@/lib/supabase";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";

// TIPE DATA
type Member = {
  nama: string;
  nik: string;
  ktp_url: string;
  surat_sehat_url: string;
  role: "Ketua" | "Anggota";
};

function BookingForm() {
  const params = useParams();
  const id = params?.id;
  const router = useRouter();
  const searchParams = useSearchParams();
  const editId = searchParams.get("edit"); // ID booking untuk mode re-upload

  // Data Utama
  const [gunung, setGunung] = useState<any>(null);
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [uploading, setUploading] = useState(false);

  // Form State
  const [bookingCode, setBookingCode] = useState("");
  const [tanggal, setTanggal] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("Transfer BCA");
  const [buktiBayarUrl, setBuktiBayarUrl] = useState("");

  // State Anggota
  const [members, setMembers] = useState<Member[]>([
    { nama: "", nik: "", ktp_url: "", surat_sehat_url: "", role: "Ketua" },
  ]);

  // 1. FETCH DATA & VALIDASI USER
  useEffect(() => {
    const fetchData = async () => {
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError || !user) {
        alert("Silakan login terlebih dahulu.");
        router.push("/login");
        return;
      }
      setUser(user);

      if (editId) {
        const { data: oldBooking, error: editError } = await supabase
          .from("bookings")
          .select("*")
          .eq("id", editId)
          .single();

        if (!editError && oldBooking) {
          setTanggal(oldBooking.tanggal_pendakian);
          setPaymentMethod(oldBooking.payment_method);
          setMembers(oldBooking.members_info);
          setBuktiBayarUrl(oldBooking.bukti_bayar_url || "");
          setBookingCode(oldBooking.booking_code);
        }
      } else {
        const code =
          "TRM-" + Math.random().toString(36).substring(2, 7).toUpperCase();
        setBookingCode(code);
        setMembers([
          {
            nama: user.user_metadata?.full_name || "",
            nik: "",
            ktp_url: "",
            surat_sehat_url: "",
            role: "Ketua",
          },
        ]);
      }

      if (id) {
        const { data: dataGunung, error } = await supabase
          .from("kuota_gunung_saat_ini")
          .select("*")
          .eq("gunung_id", id)
          .single();

        if (error || !dataGunung) {
          alert("Gunung tidak ditemukan!");
          router.push("/");
        } else {
          setGunung(dataGunung);
        }
      }
      setLoading(false);
    };

    fetchData();
  }, [id, editId, router]);

  // 2. MANAJEMEN ANGGOTA
  const addMember = () => {
    setMembers([
      ...members,
      { nama: "", nik: "", ktp_url: "", surat_sehat_url: "", role: "Anggota" },
    ]);
  };

  const removeMember = (index: number) => {
    if (index === 0) return;
    const newMembers = [...members];
    newMembers.splice(index, 1);
    setMembers(newMembers);
  };

  const updateMember = (index: number, field: keyof Member, value: string) => {
    const newMembers = [...members];
    // @ts-ignore
    newMembers[index] = { ...newMembers[index], [field]: value };
    setMembers(newMembers);
  };

  // 3. FUNGSI UPLOAD DOKUMEN (KTP/SURAT SEHAT)
  const handleFileUpload = async (
    index: number,
    field: "ktp_url" | "surat_sehat_url",
    file: File,
  ) => {
    try {
      setUploading(true);
      const fileExt = file.name.split(".").pop();
      const fileName = `${bookingCode}_${field}_${index}_${Date.now()}.${fileExt}`;
      const filePath = `${bookingCode}/${fileName}`;

      const { error: uploadError } = await supabase.storage
        .from("dokumen-pendaki")
        .upload(filePath, file);

      if (uploadError) throw uploadError;

      const {
        data: { publicUrl },
      } = supabase.storage.from("dokumen-pendaki").getPublicUrl(filePath);
      updateMember(index, field, publicUrl);
    } catch (error: any) {
      alert("Gagal upload: " + error.message);
    } finally {
      setUploading(false);
    }
  };

  // 4. FUNGSI HAPUS FOTO
  const handleRemoveFile = (
    index: number,
    field: "ktp_url" | "surat_sehat_url",
  ) => {
    updateMember(index, field, "");
  };

  // 5. FUNGSI UPLOAD BUKTI BAYAR
  const handleBuktiBayarUpload = async (file: File) => {
    try {
      setUploading(true);
      const fileExt = file.name.split(".").pop();
      const fileName = `${bookingCode}_PAYMENT_${Date.now()}.${fileExt}`;
      const filePath = `${bookingCode}/${fileName}`;

      const { error: uploadError } = await supabase.storage
        .from("dokumen-pendaki")
        .upload(filePath, file);

      if (uploadError) throw uploadError;

      const {
        data: { publicUrl },
      } = supabase.storage.from("dokumen-pendaki").getPublicUrl(filePath);
      setBuktiBayarUrl(publicUrl);
    } catch (error: any) {
      alert("Gagal upload bukti bayar: " + error.message);
    } finally {
      setUploading(false);
    }
  };

  const totalHarga = gunung ? gunung.harga_simaksi * members.length : 0;

  // 6. SUBMIT BOOKING
  const handleBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      alert("Sesi berakhir, silakan login kembali.");
      router.push("/login");
      return;
    }

    for (const m of members) {
      if (!m.nama || !m.nik || !m.ktp_url || !m.surat_sehat_url) {
        alert(`Data ${m.role} belum lengkap! Pastikan dokumen sudah diupload.`);
        setSubmitting(false);
        return;
      }
    }

    if (paymentMethod !== "Tunai Basecamp" && !buktiBayarUrl) {
      alert("Mohon upload Bukti Pembayaran!");
      setSubmitting(false);
      return;
    }

    const payload = {
      user_id: user.id,
      gunung_id: id,
      booking_code: bookingCode,
      tanggal_pendakian: tanggal,
      jumlah_pendaki: members.length,
      total_harga: totalHarga,
      status: "pending",
      nama_pendaki: members[0].nama,
      nomor_hp: user.user_metadata?.phone || "08123456789",
      payment_method: paymentMethod,
      members_info: members,
      bukti_bayar_url: buktiBayarUrl,
    };

    const { error } = editId
      ? await supabase.from("bookings").update(payload).eq("id", editId)
      : await supabase.from("bookings").insert(payload);

    if (error) {
      alert("Gagal memproses: " + error.message);
    } else {
      alert(editId ? "Data diperbarui!" : "Berhasil memesan!");
      router.push("/tiket");
    }
    setSubmitting(false);
  };

  if (loading)
    return (
      <div className="min-h-screen flex items-center justify-center bg-emerald-50 text-emerald-800 font-black italic uppercase tracking-widest">
        Menyiapkan Form Reservasi...
      </div>
    );

  return (
    <div className="min-h-screen bg-gradient-to-br from-emerald-50 via-teal-100 to-cyan-100 font-sans text-slate-900 py-12 px-4 relative selection:bg-emerald-200">
      {/* Background Orbs */}
      <div className="fixed top-0 left-0 w-full h-full overflow-hidden -z-10 pointer-events-none">
        <div className="absolute top-[-10%] left-[-10%] w-[500px] h-[500px] bg-emerald-400/30 rounded-full blur-[100px]" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[600px] h-[600px] bg-cyan-400/30 rounded-full blur-[120px]" />
      </div>

      <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-3 gap-10">
        <div className="lg:col-span-2 space-y-8">
          <div className="flex items-center gap-4 mb-2">
            <Link
              href="/"
              className="bg-white/60 backdrop-blur-md p-3 rounded-2xl shadow-sm hover:bg-white transition group border border-white no-underline"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="text-slate-700 group-hover:-translate-x-1 transition-transform"
              >
                <path d="m15 18-6-6 6-6" />
              </svg>
            </Link>
            <div>
              <h1 className="text-3xl font-black text-slate-900 tracking-tighter uppercase leading-none">
                {editId ? "Perbaiki Dokumen" : "Halaman Booking"}
              </h1>
              <p className="text-slate-500 text-xs font-bold uppercase tracking-widest mt-1">
                Booking ID:{" "}
                <span className="text-emerald-700 font-mono">
                  {bookingCode}
                </span>
              </p>
            </div>
          </div>

          <form onSubmit={handleBooking} className="space-y-8">
            {/* Step 1: Jadwal & Pembayaran */}
            <div className="bg-white/70 backdrop-blur-xl p-8 rounded-[40px] shadow-2xl border border-white">
              <div className="flex items-center gap-4 mb-8">
                <span className="w-10 h-10 rounded-2xl bg-slate-900 text-white flex items-center justify-center font-black shadow-lg">
                  1
                </span>
                <h3 className="text-xl font-black text-slate-800 uppercase tracking-tight">
                  Jadwal & Pembayaran
                </h3>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">
                    Tanggal Pendakian
                  </label>
                  <input
                    type="date"
                    required
                    className="w-full bg-white/50 border-2 border-slate-100 rounded-2xl px-5 py-4 font-black outline-none focus:border-emerald-500 focus:bg-white transition-all shadow-inner"
                    value={tanggal}
                    onChange={(e) => setTanggal(e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">
                    Metode Pembayaran
                  </label>
                  <select
                    className="w-full bg-white/50 border-2 border-slate-100 rounded-2xl px-5 py-4 font-black outline-none focus:border-emerald-500 focus:bg-white transition-all shadow-inner appearance-none cursor-pointer"
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value)}
                  >
                    <option value="Transfer BCA">Transfer BCA</option>
                    <option value="Transfer Mandiri">Transfer Mandiri</option>
                    <option value="QRIS">QRIS (Digital)</option>
                    <option value="Tunai Basecamp">Bayar di Basecamp</option>
                  </select>
                </div>
              </div>

              {paymentMethod !== "Tunai Basecamp" && (
                <div className="p-8 bg-emerald-50/50 rounded-3xl border-2 border-dashed border-emerald-200 group transition-all">
                  {/* QRIS DISPLAY */}
                  {paymentMethod === "QRIS" && (
                    <div className="flex flex-col items-center mb-8 animate-in fade-in zoom-in duration-500">
                      <p className="text-[10px] font-black text-emerald-800 uppercase tracking-widest mb-4 italic">
                        Scan Kode QRIS di bawah ini:
                      </p>
                      <div className="bg-white p-4 rounded-3xl shadow-xl border-4 border-emerald-100">
                        <img
                          src="/qris-code.png"
                          alt="QRIS Code"
                          className="w-48 h-48 object-contain"
                        />
                      </div>
                      <p className="mt-4 text-[9px] font-bold text-slate-400 uppercase">
                        TrailMate Official Payment Gateway
                      </p>
                    </div>
                  )}

                  <label className="text-[11px] font-black text-emerald-800 uppercase flex items-center gap-3 mb-4">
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
                      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                      <polyline points="17 8 12 3 7 8" />
                      <line x1="12" y1="3" x2="12" y2="15" />
                    </svg>
                    Upload Bukti Pembayaran
                  </label>
                  <input
                    type="file"
                    accept="image/*"
                    className="w-full text-xs text-slate-500 file:mr-4 file:py-2.5 file:px-6 file:rounded-full file:border-0 file:bg-emerald-600 file:text-white file:font-black file:uppercase file:text-[10px] file:tracking-widest file:cursor-pointer hover:file:bg-emerald-700 transition-all"
                    onChange={(e) =>
                      e.target.files?.[0] &&
                      handleBuktiBayarUpload(e.target.files[0])
                    }
                  />
                  {buktiBayarUrl && (
                    <div className="mt-4 flex items-center gap-3 bg-white p-2 rounded-2xl border border-emerald-100 w-fit">
                      <img
                        src={buktiBayarUrl}
                        alt="Preview"
                        className="w-12 h-12 rounded-lg object-cover"
                      />
                      <span className="text-[10px] font-black text-emerald-600 uppercase">
                        ✅ Struk Terupload
                      </span>
                      <button
                        type="button"
                        onClick={() => setBuktiBayarUrl("")}
                        className="ml-2 text-rose-500 hover:text-rose-700"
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
                          <path d="M3 6h18m-2 0v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6m3 0V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
                        </svg>
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Step 2: Manifes Pendaki */}
            <div className="bg-white/70 backdrop-blur-xl p-8 rounded-[40px] shadow-2xl border border-white">
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-8">
                <div className="flex items-center gap-4">
                  <span className="w-10 h-10 rounded-2xl bg-slate-900 text-white flex items-center justify-center font-black shadow-lg">
                    2
                  </span>
                  <h3 className="text-xl font-black text-slate-800 uppercase tracking-tight">
                    Manifes Pendaki
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={addMember}
                  className="bg-emerald-100/50 hover:bg-emerald-100 text-emerald-800 px-6 py-2.5 rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all border border-emerald-100 shadow-sm active:scale-95"
                >
                  + Tambah Anggota
                </button>
              </div>

              <div className="space-y-8">
                {members.map((member, index) => (
                  <div
                    key={index}
                    className="p-8 rounded-[32px] border border-slate-100 bg-slate-50/50 relative shadow-inner group"
                  >
                    <div className="flex justify-between items-center mb-6">
                      <span
                        className={`text-[10px] font-black uppercase px-4 py-1.5 rounded-full shadow-sm tracking-widest border ${member.role === "Ketua" ? "bg-slate-900 text-white border-slate-800" : "bg-white text-slate-600 border-slate-100"}`}
                      >
                        {member.role} {index + 1}
                      </span>
                      {index !== 0 && (
                        <button
                          type="button"
                          onClick={() => removeMember(index)}
                          className="w-8 h-8 flex items-center justify-center bg-rose-50 text-rose-500 rounded-full hover:bg-rose-500 hover:text-white transition-all shadow-sm"
                        >
                          ✕
                        </button>
                      )}
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div className="space-y-2">
                        <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest ml-1">
                          Nama Lengkap
                        </label>
                        <input
                          type="text"
                          required
                          placeholder="Sesuai Identitas"
                          className="w-full bg-white border border-slate-100 rounded-2xl px-5 py-3.5 font-bold text-sm outline-none focus:ring-2 focus:ring-emerald-500 transition-all"
                          value={member.nama}
                          onChange={(e) =>
                            updateMember(index, "nama", e.target.value)
                          }
                        />
                      </div>
                      <div className="space-y-2">
                        <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest ml-1">
                          NIK KTP
                        </label>
                        <input
                          type="number"
                          required
                          placeholder="16 Digit NIK"
                          className="w-full bg-white border border-slate-100 rounded-2xl px-5 py-3.5 font-bold text-sm outline-none focus:ring-2 focus:ring-emerald-500 transition-all"
                          value={member.nik}
                          onChange={(e) =>
                            updateMember(index, "nik", e.target.value)
                          }
                        />
                      </div>

                      {/* EDIT/TAMBAH/HAPUS FOTO KTP */}
                      <div className="space-y-3">
                        <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest ml-1 block">
                          Foto Identitas (KTP)
                        </label>
                        <div className="flex items-center gap-4">
                          <label
                            className={`bg-slate-900 text-white p-3 rounded-xl cursor-pointer shadow-lg hover:scale-105 transition-all ${member.ktp_url ? "bg-emerald-600" : ""}`}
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
                            >
                              <rect
                                width="18"
                                height="18"
                                x="3"
                                y="3"
                                rx="2"
                                ry="2"
                              />
                              <circle cx="9" cy="9" r="2" />
                              <path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21" />
                            </svg>
                            <input
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={(e) =>
                                e.target.files?.[0] &&
                                handleFileUpload(
                                  index,
                                  "ktp_url",
                                  e.target.files[0],
                                )
                              }
                            />
                          </label>
                          {member.ktp_url && (
                            <div className="flex items-center gap-2 bg-white px-3 py-1.5 rounded-xl border border-slate-200 shadow-sm group/thumb">
                              <img
                                src={member.ktp_url}
                                className="w-8 h-8 rounded object-cover"
                                alt="KTP"
                              />
                              <button
                                type="button"
                                onClick={() =>
                                  handleRemoveFile(index, "ktp_url")
                                }
                                className="text-rose-500 hover:text-rose-700 transition-colors"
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
                                  <path d="M3 6h18m-2 0v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6m3 0V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
                                </svg>
                              </button>
                            </div>
                          )}
                        </div>
                      </div>

                      {/* EDIT/TAMBAH/HAPUS SURAT SEHAT */}
                      <div className="space-y-3">
                        <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest ml-1 block">
                          Surat Keterangan Sehat
                        </label>
                        <div className="flex items-center gap-4">
                          <label
                            className={`bg-slate-900 text-white p-3 rounded-xl cursor-pointer shadow-lg hover:scale-105 transition-all ${member.surat_sehat_url ? "bg-emerald-600" : ""}`}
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
                            >
                              <path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z" />
                              <polyline points="14 2 14 8 20 8" />
                            </svg>
                            <input
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={(e) =>
                                e.target.files?.[0] &&
                                handleFileUpload(
                                  index,
                                  "surat_sehat_url",
                                  e.target.files[0],
                                )
                              }
                            />
                          </label>
                          {member.surat_sehat_url && (
                            <div className="flex items-center gap-2 bg-white px-3 py-1.5 rounded-xl border border-slate-200 shadow-sm group/thumb">
                              <img
                                src={member.surat_sehat_url}
                                className="w-8 h-8 rounded object-cover"
                                alt="Sehat"
                              />
                              <button
                                type="button"
                                onClick={() =>
                                  handleRemoveFile(index, "surat_sehat_url")
                                }
                                className="text-rose-500 hover:text-rose-700 transition-colors"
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
                                  <path d="M3 6h18m-2 0v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6m3 0V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
                                </svg>
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting || uploading}
              className={`w-full text-white font-black py-6 rounded-[32px] shadow-2xl uppercase tracking-[0.2em] text-sm transition-all active:scale-95 ${submitting || uploading ? "bg-slate-400" : "bg-emerald-600 hover:bg-emerald-700 shadow-emerald-200/50"}`}
            >
              {submitting
                ? "Sedang Memproses..."
                : editId
                  ? "Perbarui Data Reservasi"
                  : "Finalisasi Pendaftaran"}
            </button>
          </form>
        </div>

        {/* Sidebar Summary */}
        <div className="lg:col-span-1">
          <div className="bg-slate-900 text-white p-8 rounded-[48px] shadow-2xl sticky top-24 border border-slate-800">
            <h3 className="text-xl font-black mb-8 uppercase tracking-tight">
              Ringkasan Biaya
            </h3>
            {gunung && (
              <div className="flex gap-5 items-center mb-8 pb-8 border-b border-white/10">
                <div className="w-20 h-20 rounded-[24px] overflow-hidden border-2 border-white/20 shrink-0 shadow-inner">
                  <img
                    src={gunung.foto_url}
                    alt=""
                    className="w-full h-full object-cover"
                  />
                </div>
                <div>
                  <h4 className="font-black text-lg uppercase tracking-tighter leading-tight">
                    {gunung.nama_gunung}
                  </h4>
                  <p className="text-[10px] text-emerald-400 font-bold uppercase tracking-widest mt-1">
                    {gunung.lokasi}
                  </p>
                </div>
              </div>
            )}

            <div className="space-y-4 text-sm mb-10">
              <div className="flex justify-between items-center opacity-80 font-bold uppercase tracking-widest text-[10px]">
                <span>Tiket Masuk x{members.length}</span>
                <span className="font-black text-sm">
                  Rp {totalHarga.toLocaleString("id-ID")}
                </span>
              </div>
              <div className="flex justify-between items-center text-emerald-400 font-bold uppercase tracking-widest text-[10px]">
                <span>Biaya Layanan App</span>
                <span className="font-black text-[10px] bg-emerald-500/20 px-3 py-1 rounded-full border border-emerald-500/30">
                  GRATIS
                </span>
              </div>
            </div>

            <div className="pt-6 border-t border-white/20">
              <p className="text-[10px] font-black uppercase tracking-widest text-white/40 mb-2">
                Total Tagihan
              </p>
              <div className="flex justify-between items-baseline">
                <span className="text-3xl font-black text-emerald-400 tracking-tighter leading-none">
                  Rp {totalHarga.toLocaleString("id-ID")}
                </span>
              </div>
            </div>

            <div className="mt-10 p-5 bg-white/5 rounded-3xl border border-white/10">
              <p className="text-[9px] leading-relaxed text-white/50 font-bold uppercase">
                Pendaftaran akan diproses setelah bukti pembayaran diverifikasi.
                Pastikan data manifes akurat untuk kelancaran pendakian.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function BookingWrapper() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-emerald-50 text-emerald-800 font-black tracking-widest animate-pulse">
          MENGINISIALISASI DATA...
        </div>
      }
    >
      <BookingForm />
    </Suspense>
  );
}
