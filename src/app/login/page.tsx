"use client";

import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabase";
import { useRouter } from "next/navigation";
import Link from "next/link";

export default function LoginPage() {
  const router = useRouter();

  // State Mode: login | register | forgot
  const [view, setView] = useState<"login" | "register" | "forgot">("login");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [mounted, setMounted] = useState(false);

  // Solusi Hydration: Memastikan komponen sudah terpasang di client
  useEffect(() => {
    setMounted(true);
  }, []);

  // Form Data
  const [formData, setFormData] = useState({
    email: "",
    password: "",
    fullName: "",
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  // 1. LOGIKA REGISTER
  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMessage(null);

    const cleanEmail = formData.email.trim();
    if (!cleanEmail.includes("@")) {
      setMessage("Format email tidak valid.");
      setLoading(false);
      return;
    }

    const { error } = await supabase.auth.signUp({
      email: cleanEmail,
      password: formData.password,
      options: {
        data: { full_name: formData.fullName },
        // Pastikan redirect setelah konfirmasi email kembali ke login
        emailRedirectTo: `${window.location.origin}/login`,
      },
    });

    if (error) setMessage(`Gagal Daftar: ${error.message}`);
    else {
      setMessage(
        "Pendaftaran Berhasil! Silakan cek email Anda untuk konfirmasi.",
      );
      setView("login");
    }
    setLoading(false);
  };

  // 2. LOGIKA LOGIN (SINKRONISASI SERVER-SIDE DIPERKUAT)
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMessage(null);

    const cleanEmail = formData.email.trim();

    // Login ke Supabase
    const { data, error } = await supabase.auth.signInWithPassword({
      email: cleanEmail,
      password: formData.password,
    });

    if (error) {
      setMessage(`Gagal Login: ${error.message}`);
      setLoading(false);
    } else {
      // PENTING: Paksa router refresh agar cookie sesi terbaru tertanam di browser.
      // Ini krusial agar pengecekan getUser() di server-side page.tsx berhasil.
      await router.refresh();

      // Memberikan jeda teknis singkat agar sistem penulisan cookie Next.js selesai sepenuhnya
      setTimeout(() => {
        // Redireksi berdasarkan email admin secara eksplisit
        if (data.user?.email?.toLowerCase() === "admin@trailmate.com") {
          router.push("/admin");
        } else {
          router.push("/");
        }
      }, 800); // Jeda sedikit lebih lama untuk memastikan cookie stabil
    }
  };

  // 3. LOGIKA LUPA PASSWORD
  const handleForgot = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMessage(null);

    const cleanEmail = formData.email.trim();

    const { error } = await supabase.auth.resetPasswordForEmail(cleanEmail, {
      redirectTo: `${window.location.origin}/update-password`,
    });

    if (error) {
      setMessage(`Gagal: ${error.message}`);
    } else {
      setMessage(
        "Link reset password telah dikirim! Silakan cek kotak masuk atau spam email Anda.",
      );
      setView("login");
    }
    setLoading(false);
  };

  // Cegah render sebelum mounted untuk menghindari hydration mismatch
  if (!mounted) return null;

  return (
    <div className="min-h-screen bg-gradient-to-br from-emerald-50 via-teal-100 to-cyan-100 font-sans text-slate-900 flex items-center justify-center p-4">
      {/* Background Orbs */}
      <div className="fixed top-0 left-0 w-full h-full overflow-hidden -z-10 pointer-events-none">
        <div className="absolute top-[-10%] left-[-10%] w-[500px] h-[500px] bg-emerald-400/30 rounded-full blur-[100px]" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[600px] h-[600px] bg-cyan-400/30 rounded-full blur-[120px]" />
      </div>

      <div className="max-w-md w-full">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-slate-500 hover:text-emerald-700 font-bold mb-6 text-sm no-underline transition-colors"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="m15 18-6-6 6-6" />
          </svg>
          Kembali ke Beranda
        </Link>

        <div className="bg-white/40 backdrop-blur-xl border border-white/60 p-8 rounded-3xl shadow-2xl">
          <div className="text-center mb-8">
            <h1 className="text-3xl font-black text-slate-900 mb-2 uppercase">
              {view === "login"
                ? "Selamat Datang"
                : view === "register"
                  ? "Buat Akun Baru"
                  : "Lupa Password?"}
            </h1>
            <p className="text-slate-500 text-sm font-medium">
              {view === "login"
                ? "Masuk untuk mulai merencanakan pendakianmu."
                : view === "register"
                  ? "Bergabunglah dengan komunitas pendaki TrailMate."
                  : "Masukkan email untuk menerima link reset password."}
            </p>
          </div>

          {message && (
            <div
              className={`p-4 rounded-xl mb-6 text-sm font-bold border ${message.includes("Berhasil") || message.includes("dikirim") ? "bg-emerald-100 text-emerald-800 border-emerald-200" : "bg-rose-100 text-rose-800 border-rose-200"}`}
            >
              {message}
            </div>
          )}

          <form
            onSubmit={
              view === "login"
                ? handleLogin
                : view === "register"
                  ? handleRegister
                  : handleForgot
            }
            className="space-y-4"
          >
            {view === "register" && (
              <div className="space-y-1">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1">
                  Nama Lengkap
                </label>
                <input
                  type="text"
                  name="fullName"
                  required
                  placeholder="Contoh: Budi Santoso"
                  onChange={handleChange}
                  className="w-full bg-white/60 border border-white/60 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-emerald-400 transition font-bold"
                />
              </div>
            )}

            <div className="space-y-1">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1">
                Email
              </label>
              <input
                type="email"
                name="email"
                required
                placeholder="nama@email.com"
                onChange={handleChange}
                className="w-full bg-white/60 border border-white/60 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-emerald-400 transition font-bold"
              />
            </div>

            {view !== "forgot" && (
              <div className="space-y-1">
                <div className="flex justify-between px-1">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
                    Password
                  </label>
                  {view === "login" && (
                    <button
                      type="button"
                      onClick={() => {
                        setView("forgot");
                        setMessage(null);
                      }}
                      className="text-[10px] font-black text-emerald-600 uppercase tracking-widest hover:underline"
                    >
                      Lupa Password?
                    </button>
                  )}
                </div>
                <div className="relative">
                  <input
                    type={showPassword ? "text" : "password"}
                    name="password"
                    required
                    placeholder="••••••••"
                    onChange={handleChange}
                    className="w-full bg-white/60 border border-white/60 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-emerald-400 transition pr-12 font-bold"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-emerald-600 transition p-1"
                  >
                    {showPassword ? (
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
                        <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z" />
                        <circle cx="12" cy="12" r="3" />
                      </svg>
                    ) : (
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
                        <path d="M9.88 9.88a3 3 0 1 0 4.24 4.24" />
                        <path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68" />
                        <path d="M6.61 6.61A13.526 13.526 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61" />
                        <line x1="2" x2="22" y1="2" y2="22" />
                      </svg>
                    )}
                  </button>
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-slate-900 text-white font-black uppercase tracking-widest py-4 rounded-xl shadow-lg hover:bg-slate-800 transition-all transform hover:-translate-y-1 mt-6 flex justify-center items-center gap-2 text-xs"
            >
              {loading
                ? "Memproses..."
                : view === "login"
                  ? "Masuk Sekarang"
                  : view === "register"
                    ? "Daftar Akun"
                    : "Kirim Link Reset"}
            </button>
          </form>

          <div className="mt-8 text-center pt-6 border-t border-slate-200/50">
            <p className="text-xs font-bold text-slate-500">
              {view === "login" ? (
                <>
                  Belum punya akun?{" "}
                  <button
                    onClick={() => {
                      setView("register");
                      setMessage(null);
                    }}
                    className="font-black text-emerald-600 hover:text-emerald-800 underline uppercase"
                  >
                    Daftar di sini
                  </button>
                </>
              ) : (
                <>
                  Sudah punya akun?{" "}
                  <button
                    onClick={() => {
                      setView("login");
                      setMessage(null);
                    }}
                    className="font-black text-emerald-600 hover:text-emerald-800 underline uppercase"
                  >
                    Login di sini
                  </button>
                </>
              )}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
