'use client';

import { useRouter } from 'next/navigation';

interface ModeCardProps {
  mode: string;
  label: string;
}

export function ModeCard({ mode, label }: ModeCardProps) {
  const router = useRouter();

  return (
    <button
      type="button"
      onClick={() => router.push(`/result?mode=${encodeURIComponent(mode)}`)}
      className="w-full rounded-3xl border border-slate-200/80 bg-white p-8 text-left text-xl font-medium tracking-tight text-slate-800 shadow-card transition-all duration-300 hover:-translate-y-1 hover:shadow-2xl hover:border-slate-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-300"
    >
      {label}
    </button>
  );
}
