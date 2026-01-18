"use client";

import { useRouter } from "next/navigation";

export default function BookingButton({ gunungId }: { gunungId: string }) {
  const router = useRouter();

  const handleClick = () => {
    // LANGSUNG arahkan ke halaman booking tanpa cek status user
    router.push(`/booking/${gunungId}`);
  };

  return (
    <button
      onClick={handleClick}
      className="w-full py-3 rounded-xl font-bold text-sm text-white shadow-md bg-slate-900 hover:bg-slate-800 transition-all transform hover:-translate-y-1 flex items-center justify-center gap-2"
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
        <rect x="2" y="4" width="20" height="16" rx="2" />
        <path d="M7 15h0" />
        <path d="M7 9h0" />
      </svg>
    </button>
  );
}
