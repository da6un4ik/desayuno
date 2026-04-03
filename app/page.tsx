import { ModeCard } from '@/components/ModeCard';
import { MODES } from '@/lib/modes';

export default function HomePage() {
  return (
    <main className="flex min-h-screen items-center justify-center px-6 py-12">
      <section className="w-full max-w-3xl space-y-12 text-center">
        <header className="space-y-4">
          <h1 className="text-4xl font-semibold tracking-tight text-slate-900 sm:text-6xl">
            Твой завтрак за 10 секунд
          </h1>
          <p className="text-lg text-slate-500 sm:text-2xl">Без мук выбора.</p>
        </header>

        <div className="grid gap-4 sm:grid-cols-2">
          {MODES.map((item) => (
            <ModeCard key={item.mode} mode={item.mode} label={item.label} />
          ))}
        </div>
      </section>
    </main>
  );
}
