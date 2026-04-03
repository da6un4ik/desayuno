import Link from 'next/link';
import { generateRecipe } from '@/lib/generateRecipe';

interface ResultPageProps {
  searchParams?: {
    mode?: string;
  };
}

export const dynamic = 'force-dynamic';

const modeLabels: Record<string, string> = {
  'weight-loss': 'Похудение',
  protein: 'Белок',
  kids: 'Детский',
  hearty: 'Сытный',
  requirements: 'Требования'
};

export default async function ResultPage({ searchParams }: ResultPageProps) {
  const mode = searchParams?.mode ?? 'protein';
  const modeLabel = modeLabels[mode] ?? 'Режим';

  try {
    const recipe = await generateRecipe(mode);

    return (
      <main className="flex min-h-screen items-center justify-center bg-white px-6 py-10">
        <section className="w-full max-w-2xl rounded-3xl border border-slate-200 bg-white p-8 shadow-card sm:p-12">
          <p className="text-sm uppercase tracking-[0.2em] text-slate-400">{modeLabel}</p>
          <h1 className="mt-3 text-4xl font-semibold tracking-tight text-slate-900">{recipe.title}</h1>

          <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <StatCard label="Ккал" value={String(recipe.calories)} />
            <StatCard label="Белки" value={`${recipe.protein} г`} />
            <StatCard label="Жиры" value={`${recipe.fat} г`} />
            <StatCard label="Углеводы" value={`${recipe.carbs} г`} />
          </div>

          <p className="mt-5 text-base text-slate-500">Время приготовления: {recipe.time}</p>

          <div className="mt-8">
            <h2 className="text-lg font-medium text-slate-900">Шаги</h2>
            <ol className="mt-3 space-y-3 text-slate-700">
              {recipe.steps.map((step, index) => (
                <li key={`${step}-${index}`} className="rounded-2xl bg-slate-50 p-4">
                  <span className="mr-2 font-semibold text-slate-500">{index + 1}.</span>
                  {step}
                </li>
              ))}
            </ol>
          </div>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Link
              href={`/result?mode=${encodeURIComponent(mode)}&refresh=${Date.now()}`}
              className="inline-flex items-center justify-center rounded-2xl bg-slate-900 px-6 py-3 text-base font-medium text-white transition hover:bg-slate-700"
            >
              Другой рецепт
            </Link>
            <Link
              href="/"
              className="inline-flex items-center justify-center rounded-2xl border border-slate-300 px-6 py-3 text-base font-medium text-slate-700 transition hover:bg-slate-50"
            >
              Назад
            </Link>
          </div>
        </section>
      </main>
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Не удалось получить рецепт';

    return (
      <main className="flex min-h-screen items-center justify-center bg-white px-6 py-10">
        <section className="w-full max-w-xl rounded-3xl border border-slate-200 bg-white p-10 text-center shadow-card">
          <p className="text-sm uppercase tracking-[0.2em] text-slate-400">Ошибка</p>
          <h1 className="mt-4 text-2xl font-semibold tracking-tight text-slate-900">
            Не удалось загрузить рецепт
          </h1>
          <p className="mt-3 text-slate-500">{message}</p>
          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center">
            <Link
              href={`/result?mode=${encodeURIComponent(mode)}&retry=${Date.now()}`}
              className="inline-flex items-center justify-center rounded-2xl bg-slate-900 px-6 py-3 text-base font-medium text-white transition hover:bg-slate-700"
            >
              Другой рецепт
            </Link>
            <Link
              href="/"
              className="inline-flex items-center justify-center rounded-2xl border border-slate-300 px-6 py-3 text-base font-medium text-slate-700 transition hover:bg-slate-50"
            >
              Назад
            </Link>
          </div>
        </section>
      </main>
    );
  }
}

function StatCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl bg-slate-50 p-4 text-center">
      <p className="text-sm text-slate-500">{label}</p>
      <p className="mt-1 text-lg font-semibold text-slate-900">{value}</p>
    </div>
  );
}
