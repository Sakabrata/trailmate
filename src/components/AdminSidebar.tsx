"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

export default function AdminSidebar() {
  const pathname = usePathname();

  const menus = [
    { name: "Dashboard", href: "/admin", icon: "📊" },
    { name: "Manajemen Manifest", href: "/admin/manifest", icon: "📋" },
    { name: "Kontrol Gunung", href: "/admin/operasional", icon: "⛰️" },
  ];

  return (
    <aside className="w-64 min-h-screen bg-white/60 backdrop-blur-xl border-r border-white flex flex-col p-6 fixed left-0 top-0 z-40">
      <div className="flex items-center gap-3 mb-10 px-2">
        <div className="w-8 h-8 bg-emerald-600 rounded-lg flex items-center justify-center text-white font-bold">
          P
        </div>
        <h1 className="text-lg font-black tracking-tight uppercase text-slate-800">
          Panel Petugas
        </h1>
      </div>

      <nav className="flex-1 space-y-2">
        {menus.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className={`flex items-center gap-3 px-4 py-3 rounded-2xl font-bold text-sm transition-all ${
              pathname === item.href
                ? "bg-emerald-600 text-white shadow-lg shadow-emerald-200"
                : "text-slate-500 hover:bg-white hover:text-emerald-600"
            }`}
          >
            <span>{item.icon}</span>
            {item.name}
          </Link>
        ))}
      </nav>

      <div className="pt-6 border-t border-slate-100">
        <Link
          href="/"
          className="text-xs font-black text-slate-400 hover:text-rose-500 uppercase tracking-widest px-4"
        >
          ⬅ Kembali ke Web
        </Link>
      </div>
    </aside>
  );
}
