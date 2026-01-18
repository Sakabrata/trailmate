"use client";

import { useEffect, useState, useRef } from "react";
import { supabase } from "@/lib/supabase";
import Link from "next/link";
import { useRouter, usePathname } from "next/navigation";

export default function AuthNavbar() {
  const router = useRouter();
  const pathname = usePathname();
  const [user, setUser] = useState<any>(null);
  const [mounted, setMounted] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // LOGIKA PENGECEKAN ADMIN: Diperbarui agar sesuai dengan email admin@trailmate.com
  const isAdmin =
    user?.email === "admin@trailmate.com" || pathname.startsWith("/admin");

  useEffect(() => {
    setMounted(true);

    // Ambil session awal saat komponen dimuat
    const getUser = async () => {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      setUser(session?.user ?? null);
    };
    getUser();

    // Listen perubahan auth (login/logout) secara realtime
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      setUser(session?.user ?? null);

      // Jika terjadi login atau logout, paksa refresh router agar data server-side (di page.tsx) sinkron
      if (event === "SIGNED_IN" || event === "SIGNED_OUT") {
        router.refresh();
      }
    });

    const handleClickOutside = (event: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);

    return () => {
      subscription.unsubscribe();
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [router]);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    setIsOpen(false);
    router.push("/login");
    router.refresh(); // Memastikan status navbar dan tombol di home kembali ke mode publik
  };

  if (!mounted) return null;

  return (
    <div className="flex items-center justify-between w-full">
      {/* 1. SISI KIRI: LOGO (Link dinamis berdasarkan status admin) */}
      <div className="flex-1 flex justify-start">
        <Link
          href={isAdmin ? "/admin" : "/"}
          className="flex items-center gap-3 group no-underline"
        >
          <img
            src="/logo.png"
            alt="TrailMate Logo"
            className="w-10 h-10 object-contain"
          />
          <h1 className="text-xl font-extrabold tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-emerald-800 to-teal-700 hidden lg:block">
            TrailMate
          </h1>
        </Link>
      </div>

      {/* 2. POSISI TENGAH: NAVIGASI (Dikosongkan jika Admin) */}
      <div className="hidden md:flex items-center gap-8 flex-[2] justify-center">
        {!isAdmin && (
          <>
            <Link
              href="/"
              className="text-sm font-semibold text-slate-600 hover:text-emerald-600 transition-all no-underline"
            >
              Beranda
            </Link>
            <Link
              href="#jelajah"
              className="text-sm font-semibold text-slate-600 hover:text-emerald-600 transition-all no-underline"
            >
              Daftar Gunung
            </Link>
            <Link
              href="/tiket"
              className="text-sm font-semibold text-slate-600 hover:text-emerald-600 transition-all no-underline"
            >
              Cek Tiket
            </Link>
          </>
        )}
      </div>

      {/* 3. SISI KANAN: AUTH STATUS */}
      <div className="flex-1 flex justify-end">
        {user ? (
          <div className="flex items-center gap-4 relative" ref={dropdownRef}>
            <div className="hidden xl:flex flex-col text-right">
              <span className="text-[10px] text-slate-400 font-bold uppercase leading-tight">
                {isAdmin ? "Administrator" : "Halo, Pendaki"}
              </span>
              <span className="text-sm font-semibold text-slate-700 leading-tight line-clamp-1 max-w-[120px]">
                {user.email?.split("@")[0]}
              </span>
            </div>

            <button
              onClick={() => setIsOpen(!isOpen)}
              className="w-10 h-10 bg-gradient-to-br from-emerald-100 to-teal-50 rounded-full flex items-center justify-center border-2 border-white shadow-sm hover:scale-105 transition-all"
            >
              <span className="text-emerald-700 font-bold text-sm">
                {user.email?.[0].toUpperCase()}
              </span>
            </button>

            {/* Dropdown Menu */}
            {isOpen && (
              <div className="absolute top-full right-0 mt-3 w-48 bg-white/90 backdrop-blur-xl rounded-[20px] border border-white shadow-2xl py-2 z-[100] animate-in fade-in zoom-in duration-200 origin-top-right">
                <button
                  onClick={handleLogout}
                  className="w-full text-left px-5 py-3 text-sm font-bold text-rose-500 hover:bg-rose-50 transition-all border-none bg-transparent"
                >
                  👋 Keluar Akun
                </button>
              </div>
            )}
          </div>
        ) : (
          <Link
            href="/login"
            className="bg-slate-900 hover:bg-slate-800 text-white px-6 py-2.5 rounded-full text-sm font-semibold transition-all shadow-lg no-underline"
          >
            Masuk
          </Link>
        )}
      </div>
    </div>
  );
}
