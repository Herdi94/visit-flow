import { ActivitySummary } from '@/lib/types';

/** Ringkasan diambil dari respons API yang sama dengan daftar → selalu konsisten dengan tabel. */
export function SummaryCards({ summary, loading }: { summary: ActivitySummary | null; loading: boolean }) {
  const pct = summary && summary.total ? Math.round((summary.visited / summary.total) * 100) : 0;
  const items = [
    { label: 'Total rencana', value: summary?.total, accent: 'text-ink' },
    { label: 'Sudah dikunjungi', value: summary?.visited, accent: 'text-emerald-700' },
    { label: 'Belum dikunjungi', value: summary?.notVisited, accent: 'text-slate-600' },
  ];
  return (
    <section aria-label="Ringkasan kunjungan sesuai filter" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {items.map((it) => (
        <div key={it.label} className="rounded-xl border border-line bg-white px-4 py-3">
          <p className="text-xs font-medium text-ink-soft">{it.label}</p>
          {summary === null && loading ? (
            <div className="skeleton mt-2 h-7 w-12" />
          ) : (
            <p className={`mt-1 text-2xl font-semibold ${it.accent}`}>{it.value ?? 0}</p>
          )}
        </div>
      ))}
      <div className="rounded-xl border border-line bg-white px-4 py-3">
        <p className="text-xs font-medium text-ink-soft">Realisasi kunjungan</p>
        {summary === null && loading ? (
          <div className="skeleton mt-2 h-7 w-16" />
        ) : (
          <>
            <p className="mt-1 text-2xl font-semibold text-brand">{pct}%</p>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-canvas">
              <div className="h-full rounded-full bg-brand transition-[width] duration-500" style={{ width: `${pct}%` }} />
            </div>
          </>
        )}
      </div>
    </section>
  );
}
