"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { useRouter } from "next/navigation";
import Link from "next/link";

export default function OperasionalPage() {
  const router = useRouter();
  const [mountains, setMountains] = useState<any[]>([]);
  const [editingMountain, setEditingMountain] = useState<any | null>(null);
  const [isAdding, setIsAdding] = useState(false);
  const [loading, setLoading] = useState(true);

  // --- 1. PROTEKSI AKSES ADMIN ---
  useEffect(() => {
    const checkAccess = async () => {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (!session || session.user.email !== "admin@trailmate.com") {
        router.push("/");
      } else {
        await fetchMountains();
      }
    };
    checkAccess();
  }, [router]);

  // --- 2. AMBIL DATA GUNUNG ---
  const fetchMountains = async () => {
    setLoading(true);
    const { data } = await supabase
      .from("gunung")
      .select("*")
      .order("nama_gunung");
    if (data) setMountains(data);
    setLoading(false);
  };

  // --- 3. FUNGSI TAMBAH GUNUNG ---
  const handleAddMountain = async (newData: any) => {
    const { error } = await supabase.from("gunung").insert([newData]);
    if (error) {
      alert("Gagal menambah gunung: " + error.message);
    } else {
      alert("Gunung berhasil ditambahkan!");
      setIsAdding(false);
      await fetchMountains();
    }
  };

  // --- 4. FUNGSI UPDATE DATA ---
  const handleUpdate = async (id: string, updates: any) => {
    const { error } = await supabase
      .from("gunung")
      .update(updates)
      .eq("id", id);
    if (error) {
      alert("Gagal memperbarui data: " + error.message);
    } else {
      await fetchMountains();
      setEditingMountain(null);
    }
  };

  // --- 5. FUNGSI HAPUS GUNUNG ---
  const handleDelete = async (id: string, nama: string) => {
    if (confirm(`Hapus Gunung ${nama}?`)) {
      const { error } = await supabase.from("gunung").delete().eq("id", id);
      if (error) alert("Gagal menghapus: " + error.message);
      else await fetchMountains();
    }
  };

  if (loading)
    return (
      <div className="min-h-screen flex items-center justify-center bg-emerald-50 text-emerald-800 font-black italic uppercase tracking-[0.2em] animate-pulse">
        Menyiapkan Kontrol Operasional...
      </div>
    );

  return (
    <div className="min-h-screen bg-gradient-to-br from-emerald-50 via-teal-100 to-cyan-100 font-sans text-slate-900 selection:bg-emerald-200 relative pb-20">
      {/* Background Orbs */}
      <div className="fixed top-0 left-0 w-full h-full overflow-hidden -z-10 pointer-events-none">
        <div className="absolute top-[-10%] left-[-10%] w-[500px] h-[500px] bg-emerald-400/30 rounded-full blur-[100px]" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[600px] h-[600px] bg-cyan-400/30 rounded-full blur-[120px]" />
      </div>

      <nav className="sticky top-0 z-50 border-b border-white/40 bg-white/60 backdrop-blur-lg shadow-sm mb-12">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3 group">
            <img
              src="/logo.png"
              alt="TrailMate Logo"
              className="w-10 h-10 object-contain group-hover:rotate-12 transition-transform duration-300"
            />
            <h1 className="text-xl font-extrabold tracking-tighter bg-clip-text text-transparent bg-gradient-to-r from-emerald-800 to-teal-700 uppercase">
              Operasional
            </h1>
          </div>
          <div className="flex gap-3">
            <button
              onClick={() => setIsAdding(true)}
              className="bg-emerald-600 text-white px-6 py-2.5 rounded-full text-[10px] font-black uppercase tracking-widest hover:bg-emerald-700 transition shadow-xl shadow-emerald-200/50 flex items-center gap-2"
            >
              <span>+</span> Tambah Gunung
            </button>
            <Link
              href="/admin"
              className="bg-white/80 border border-white px-6 py-2.5 rounded-full text-[10px] font-black uppercase tracking-widest text-slate-700 hover:bg-white transition shadow-sm no-underline flex items-center gap-2"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="12"
                height="12"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="m15 18-6-6 6-6" />
              </svg>
              Dashboard
            </Link>
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-6">
        {/* HEADER SECTION - DIPINDAHKAN KE TENGAH */}
        <div className="mb-16 text-center">
          <div className="inline-block px-4 py-1.5 rounded-full bg-white/50 border border-white/60 backdrop-blur-md text-emerald-800 text-[10px] font-black tracking-wider uppercase mb-4 shadow-sm">
            🔐 Resource Management
          </div>
          <h2 className="text-4xl font-black text-slate-900 tracking-tight uppercase leading-none">
            Kontrol <span className="text-emerald-600 italic">Operasional</span>
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-10">
          {mountains.map((g) => {
            const isClosed = g.status_jalur === "Tutup";
            const imageSrc =
              g.foto_url && g.foto_url.trim() !== ""
                ? g.foto_url
                : "https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?q=80&w=1000&auto=format&fit=crop";

            return (
              <div
                key={g.id}
                className="group relative flex flex-col rounded-[48px] overflow-hidden bg-white/50 backdrop-blur-xl border border-white shadow-2xl transition-all duration-500 hover:-translate-y-2 hover:shadow-emerald-200/50"
              >
                <div className="relative h-64 w-full overflow-hidden shrink-0">
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-900/80 via-transparent to-transparent z-10" />
                  <img
                    src={imageSrc}
                    alt={g.nama_gunung}
                    className={`object-cover w-full h-full transition duration-1000 group-hover:scale-110 ${isClosed ? "grayscale contrast-125" : ""}`}
                  />

                  <button
                    onClick={() => handleDelete(g.id, g.nama_gunung)}
                    className="absolute top-6 right-6 z-20 bg-rose-500/90 backdrop-blur-md p-3 rounded-2xl text-white shadow-xl hover:bg-rose-600 hover:scale-110 transition-all"
                    title="Hapus Gunung"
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
                      <path d="M3 6h18m-2 0v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6m3 0V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
                    </svg>
                  </button>

                  <div className="absolute bottom-6 left-6 z-20 flex flex-col gap-2">
                    <div className="flex items-center gap-2">
                      <span className="bg-emerald-500/90 backdrop-blur-md text-white text-[9px] px-3 py-1 rounded-full font-black uppercase tracking-widest shadow-lg">
                        {g.ketinggian} MDPL
                      </span>
                    </div>
                    <h3 className="text-2xl font-black text-white uppercase tracking-tighter leading-none">
                      {g.nama_gunung}
                    </h3>
                  </div>
                </div>

                <div className="p-8 flex flex-col flex-grow">
                  <div className="flex items-center justify-between mb-6">
                    <span
                      className={`px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest border shadow-inner ${isClosed ? "bg-rose-50 border-rose-100 text-rose-600" : "bg-emerald-50 border-emerald-100 text-emerald-600"}`}
                    >
                      {isClosed ? "● Jalur Ditutup" : "● Jalur Dibuka"}
                    </span>
                    {/* TEXT ID DIHAPUS DARI SINI */}
                  </div>

                  <p className="text-xs text-slate-500 line-clamp-3 mb-8 italic leading-relaxed font-medium">
                    {g.deskripsi ||
                      "Tidak ada deskripsi tersedia untuk destinasi ini."}
                  </p>

                  <div className="grid grid-cols-2 gap-4 mb-8 p-5 bg-slate-50/50 rounded-[24px] border border-white/50 shadow-inner">
                    <div>
                      <p className="text-[9px] font-black text-slate-400 uppercase mb-1 tracking-widest">
                        Tiket SIMAKSI
                      </p>
                      <p className="text-emerald-700 font-black text-base">
                        Rp {g.harga_simaksi?.toLocaleString("id-ID")}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-[9px] font-black text-slate-400 uppercase mb-1 tracking-widest">
                        Kuota Harian
                      </p>
                      <p className="text-slate-800 font-black text-base">
                        {g.kuota_harian_total}{" "}
                        <span className="text-[10px] opacity-40">PAX</span>
                      </p>
                    </div>
                  </div>

                  <div className="mt-auto flex flex-col gap-3">
                    <button
                      onClick={() =>
                        handleUpdate(g.id, {
                          status_jalur: isClosed ? "Buka" : "Tutup",
                        })
                      }
                      className={`w-full py-4 rounded-[20px] font-black text-[11px] uppercase tracking-widest shadow-xl transition-all active:scale-95 ${isClosed ? "bg-emerald-600 text-white shadow-emerald-200/50 hover:bg-emerald-700" : "bg-rose-600 text-white shadow-rose-200/50 hover:bg-rose-700"}`}
                    >
                      {isClosed ? "🟢 Aktifkan Jalur" : "🔴 Nonaktifkan Jalur"}
                    </button>
                    <button
                      onClick={() => setEditingMountain(g)}
                      className="w-full py-4 bg-slate-900 text-white rounded-[20px] font-black text-[11px] uppercase tracking-widest shadow-xl hover:bg-slate-800 transition-all active:scale-95 flex items-center justify-center gap-2"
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
                        <path d="M12 20h9" />
                        <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />
                      </svg>
                      Edit Detail
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </main>

      {(editingMountain || isAdding) && (
        <div className="fixed inset-0 bg-slate-900/90 backdrop-blur-xl z-[100] flex items-center justify-center p-6 overflow-y-auto animate-in fade-in duration-300">
          <div className="bg-white rounded-[48px] p-10 md:p-14 max-w-3xl w-full shadow-2xl my-8 border border-white/20 relative animate-in zoom-in duration-300">
            <button
              onClick={() => {
                setEditingMountain(null);
                setIsAdding(false);
              }}
              className="absolute top-8 right-8 w-12 h-12 bg-slate-100 rounded-full flex items-center justify-center text-slate-400 hover:text-slate-900 hover:rotate-90 transition-all text-xl shadow-inner"
            >
              ✕
            </button>

            <h3 className="text-3xl font-black text-slate-800 uppercase tracking-tighter mb-2 italic">
              {isAdding ? "Entry Baru" : "Update Data"}
            </h3>
            <p className="text-slate-400 text-[10px] font-bold uppercase tracking-[0.2em] mb-10 pb-4 border-b border-slate-100">
              {isAdding
                ? "Tambahkan destinasi pendakian baru"
                : `Konfigurasi data ${editingMountain?.nama_gunung}`}
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div className="space-y-2">
                <label className="text-[10px] font-black uppercase text-emerald-700 tracking-widest ml-1">
                  Nama Gunung
                </label>
                <input
                  type="text"
                  defaultValue={editingMountain?.nama_gunung}
                  id="f_name"
                  className="w-full bg-slate-50 border-2 border-slate-100 rounded-[24px] p-5 font-black outline-none focus:border-emerald-500 focus:bg-white transition-all text-slate-800 uppercase tracking-tight"
                  placeholder="Contoh: Merbabu"
                />
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-black uppercase text-emerald-700 tracking-widest ml-1">
                  URL Image Foto
                </label>
                <input
                  type="text"
                  defaultValue={editingMountain?.foto_url}
                  id="f_url"
                  className="w-full bg-slate-50 border-2 border-slate-100 rounded-[24px] p-5 font-bold text-xs outline-none focus:border-emerald-500 focus:bg-white transition-all text-slate-600"
                  placeholder="https://..."
                />
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-black uppercase text-emerald-700 tracking-widest ml-1">
                  Lokasi / Wilayah
                </label>
                <input
                  type="text"
                  defaultValue={editingMountain?.lokasi}
                  id="f_loc"
                  className="w-full bg-slate-50 border-2 border-slate-100 rounded-[24px] p-5 font-black outline-none focus:border-emerald-500 focus:bg-white transition-all"
                  placeholder="Contoh: Jawa Tengah"
                />
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-black uppercase text-emerald-700 tracking-widest ml-1">
                  Ketinggian (MDPL)
                </label>
                <input
                  type="number"
                  defaultValue={editingMountain?.ketinggian}
                  id="f_height"
                  className="w-full bg-slate-50 border-2 border-slate-100 rounded-[24px] p-5 font-black outline-none focus:border-emerald-500 focus:bg-white transition-all"
                />
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-black uppercase text-emerald-700 tracking-widest ml-1">
                  Harga SIMAKSI (Rp)
                </label>
                <input
                  type="number"
                  defaultValue={editingMountain?.harga_simaksi}
                  id="f_price"
                  className="w-full bg-slate-50 border-2 border-slate-100 rounded-[24px] p-5 font-black outline-none focus:border-emerald-500 focus:bg-white transition-all text-emerald-700"
                />
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-black uppercase text-emerald-700 tracking-widest ml-1">
                  Total Kuota Harian
                </label>
                <input
                  type="number"
                  defaultValue={editingMountain?.kuota_harian_total}
                  id="f_quota"
                  className="w-full bg-slate-50 border-2 border-slate-100 rounded-[24px] p-5 font-black outline-none focus:border-emerald-500 focus:bg-white transition-all"
                />
              </div>
              <div className="col-span-2 space-y-2">
                <label className="text-[10px] font-black uppercase text-emerald-700 tracking-widest ml-1">
                  Jalur Pendakian (Pisahkan dengan koma)
                </label>
                <input
                  type="text"
                  defaultValue={editingMountain?.jalur_utama}
                  id="f_path"
                  className="w-full bg-slate-50 border-2 border-slate-100 rounded-[24px] p-5 font-bold outline-none focus:border-emerald-500 focus:bg-white transition-all"
                  placeholder="Selo, Suwanting, Wekas..."
                />
              </div>
              <div className="col-span-2 space-y-2">
                <label className="text-[10px] font-black uppercase text-emerald-700 tracking-widest ml-1">
                  Narasi Deskripsi
                </label>
                <textarea
                  id="f_desc"
                  defaultValue={editingMountain?.deskripsi}
                  className="w-full bg-slate-50 border-2 border-slate-100 rounded-[32px] p-6 font-medium text-sm min-h-[140px] outline-none focus:border-emerald-500 focus:bg-white transition-all leading-relaxed"
                  placeholder="Tuliskan deskripsi singkat mengenai gunung ini..."
                ></textarea>
              </div>
            </div>

            <div className="mt-12 flex gap-4">
              <button
                onClick={() => {
                  setEditingMountain(null);
                  setIsAdding(false);
                }}
                className="flex-1 font-black text-slate-400 uppercase text-xs tracking-widest hover:text-slate-800 transition-colors"
              >
                Batal
              </button>
              <button
                onClick={() => {
                  const data = {
                    nama_gunung: (
                      document.getElementById("f_name") as HTMLInputElement
                    ).value,
                    foto_url: (
                      document.getElementById("f_url") as HTMLInputElement
                    ).value,
                    lokasi: (
                      document.getElementById("f_loc") as HTMLInputElement
                    ).value,
                    ketinggian: parseInt(
                      (document.getElementById("f_height") as HTMLInputElement)
                        .value,
                    ),
                    harga_simaksi: parseInt(
                      (document.getElementById("f_price") as HTMLInputElement)
                        .value,
                    ),
                    kuota_harian_total: parseInt(
                      (document.getElementById("f_quota") as HTMLInputElement)
                        .value,
                    ),
                    jalur_utama: (
                      document.getElementById("f_path") as HTMLInputElement
                    ).value,
                    deskripsi: (
                      document.getElementById("f_desc") as HTMLTextAreaElement
                    ).value,
                    status_jalur: isAdding
                      ? "Buka"
                      : editingMountain.status_jalur,
                    sisa_kuota: isAdding
                      ? parseInt(
                          (
                            document.getElementById(
                              "f_quota",
                            ) as HTMLInputElement
                          ).value,
                        )
                      : editingMountain.sisa_kuota,
                  };
                  if (isAdding) handleAddMountain(data);
                  else handleUpdate(editingMountain.id, data);
                }}
                className="flex-[2] bg-slate-900 text-white py-5 rounded-[24px] font-black uppercase text-xs tracking-[0.2em] shadow-2xl shadow-slate-300 hover:bg-slate-800 transition-all active:scale-95 flex items-center justify-center gap-2"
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
                  <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z" />
                  <polyline points="17 21 17 13 7 13 7 21" />
                  <polyline points="7 3 7 8 15 8" />
                </svg>
                {isAdding ? "Submit Data" : "Update Database"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
