'use client';

import { formatDate, formatWeekday } from '@/lib/format';
import { Activity } from '@/lib/types';
import { SegmentBadge, Spinner, StatusBadge } from './ui';

interface Props {
  activities: Activity[] | null;
  loading: boolean;
  error: string | null;
  showSales: boolean;
  hasFilters: boolean;
  pendingId: string | null;
  onRetry: () => void;
  onResetFilters: () => void;
  onToggleStatus: (activity: Activity) => void;
  onAdd: () => void;
}

export function ActivityTable(props: Props) {
  const { activities, loading, error, showSales } = props;
  const refreshing = loading && activities !== null;

  return (
    <section aria-label="Daftar rencana kunjungan" aria-busy={loading} className="relative overflow-hidden rounded-xl border border-line bg-white">
      {refreshing && <div className="progress-bar absolute inset-x-0 top-0 h-0.5 overflow-hidden bg-brand-soft" aria-hidden />}

      {error ? (
        <ErrorState message={error} onRetry={props.onRetry} />
      ) : activities === null ? (
        <LoadingRows showSales={showSales} />
      ) : activities.length === 0 ? (
        <EmptyState hasFilters={props.hasFilters} onReset={props.onResetFilters} onAdd={props.onAdd} />
      ) : (
        <>
          {/* Desktop */}
          <div className="hidden md:block">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-line bg-canvas/60 text-xs uppercase tracking-wide text-ink-soft">
                <tr>
                  <th className="px-4 py-3 font-medium">Entitas</th>
                  <th className="px-4 py-3 font-medium">Segmen</th>
                  <th className="px-4 py-3 font-medium">Wilayah</th>
                  <th className="px-4 py-3 font-medium">Tanggal kunjungan</th>
                  {showSales && <th className="px-4 py-3 font-medium">Sales</th>}
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 text-right font-medium">Hasil kunjungan</th>
                </tr>
              </thead>
              <tbody className={`divide-y divide-line ${refreshing ? 'opacity-60' : ''}`}>
                {activities.map((a) => (
                  <tr key={a.id} className="hover:bg-canvas/50">
                    <td className="px-4 py-3">
                      <p className="font-medium">{a.entityName}</p>
                      <p className="text-xs text-ink-soft">{a.entityType}</p>
                    </td>
                    <td className="px-4 py-3"><SegmentBadge segment={a.segment} /></td>
                    <td className="px-4 py-3 text-ink-soft">{a.region}</td>
                    <td className="px-4 py-3">
                      <p className="whitespace-nowrap">{formatDate(a.visitDate)}</p>
                      <p className="text-xs capitalize text-ink-soft">{formatWeekday(a.visitDate)}</p>
                    </td>
                    {showSales && <td className="px-4 py-3">{a.sales.name}</td>}
                    <td className="px-4 py-3"><StatusBadge status={a.status} /></td>
                    <td className="px-4 py-3 text-right">
                      <ToggleButton activity={a} pending={props.pendingId === a.id} disabled={props.pendingId !== null} onClick={props.onToggleStatus} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile */}
          <ul className={`divide-y divide-line md:hidden ${refreshing ? 'opacity-60' : ''}`}>
            {activities.map((a) => (
              <li key={a.id} className="space-y-2 px-4 py-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-medium">{a.entityName}</p>
                    <p className="text-xs text-ink-soft">{a.entityType} · {a.region}</p>
                  </div>
                  <SegmentBadge segment={a.segment} />
                </div>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-soft">
                  <span>{formatDate(a.visitDate)}</span>
                  {showSales && <span>· {a.sales.name}</span>}
                  <StatusBadge status={a.status} />
                </div>
                <ToggleButton activity={a} pending={props.pendingId === a.id} disabled={props.pendingId !== null} onClick={props.onToggleStatus} full />
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}

function ToggleButton({
  activity,
  pending,
  disabled,
  onClick,
  full,
}: {
  activity: Activity;
  pending: boolean;
  disabled: boolean;
  onClick: (a: Activity) => void;
  full?: boolean;
}) {
  const visited = activity.status === 'VISITED';
  return (
    <button
      onClick={() => onClick(activity)}
      disabled={disabled}
      className={`inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
        full ? 'w-full' : ''
      } ${visited ? 'border border-line text-ink-soft hover:bg-canvas' : 'bg-brand text-white hover:bg-brand-dark'}`}
    >
      {pending && <Spinner className="h-3.5 w-3.5" />}
      {visited ? 'Tandai belum dikunjungi' : 'Tandai sudah dikunjungi'}
    </button>
  );
}

function LoadingRows({ showSales }: { showSales: boolean }) {
  return (
    <div className="divide-y divide-line" role="status" aria-label="Memuat data kunjungan">
      {Array.from({ length: 6 }).map((_, i) => (
        <div key={i} className="flex items-center gap-4 px-4 py-4">
          <div className="flex-1 space-y-2">
            <div className="skeleton h-4 w-2/5" />
            <div className="skeleton h-3 w-1/5" />
          </div>
          <div className="skeleton hidden h-5 w-10 md:block" />
          <div className="skeleton hidden h-4 w-20 md:block" />
          {showSales && <div className="skeleton hidden h-4 w-24 md:block" />}
          <div className="skeleton h-6 w-28 rounded-full" />
        </div>
      ))}
      <span className="sr-only">Memuat…</span>
    </div>
  );
}

function EmptyState({ hasFilters, onReset, onAdd }: { hasFilters: boolean; onReset: () => void; onAdd: () => void }) {
  return (
    <div className="flex flex-col items-center px-6 py-16 text-center">
      <span className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-brand-soft text-brand">
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden>
          <rect x="4" y="5" width="16" height="15" rx="2" stroke="currentColor" strokeWidth="2" />
          <path d="M8 3v4M16 3v4M4 10h16" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
      </span>
      {hasFilters ? (
        <>
          <h3 className="font-semibold">Tidak ada kunjungan yang cocok dengan filter</h3>
          <p className="mt-1 max-w-sm text-sm text-ink-soft">
            Coba ubah kata kunci, segmen, status, atau perlebar rentang tanggal.
          </p>
          <button onClick={onReset} className="mt-4 rounded-lg border border-line px-4 py-2 text-sm font-medium hover:bg-canvas">
            Reset semua filter
          </button>
        </>
      ) : (
        <>
          <h3 className="font-semibold">Belum ada rencana kunjungan</h3>
          <p className="mt-1 max-w-sm text-sm text-ink-soft">Mulai dengan menambahkan rencana kunjungan pertama.</p>
          <button onClick={onAdd} className="mt-4 rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-white hover:bg-brand-dark">
            Tambah rencana
          </button>
        </>
      )}
    </div>
  );
}

function ErrorState({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div role="alert" className="flex flex-col items-center px-6 py-16 text-center">
      <span className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-red-50 text-red-600">
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden>
          <path d="M12 8v5M12 16.5v.01" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="2" />
        </svg>
      </span>
      <h3 className="font-semibold">Gagal memuat data kunjungan</h3>
      <p className="mt-1 max-w-sm text-sm text-ink-soft">{message}</p>
      <button onClick={onRetry} className="mt-4 rounded-lg border border-line px-4 py-2 text-sm font-medium hover:bg-canvas">
        Coba lagi
      </button>
    </div>
  );
}
