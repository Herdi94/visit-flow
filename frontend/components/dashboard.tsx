'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { api, ApiError, toQuery } from '@/lib/api';
import { formatDate, todayLocal } from '@/lib/format';
import { Activity, ActivityFilters, ActivitySummary, EMPTY_FILTERS, SalesOption, User } from '@/lib/types';
import { useDebounce } from '@/lib/use-debounce';
import { ActivityTable } from './activity-table';
import { AddVisitDialog } from './add-visit-dialog';
import { FilterBar } from './filter-bar';
import { Logo } from './logo';
import { SummaryCards } from './summary-cards';
import { Spinner, Toast, ToastState } from './ui';

export function Dashboard() {
  const [user, setUser] = useState<User | null>(null);
  const [userError, setUserError] = useState<string | null>(null);
  const [salesOptions, setSalesOptions] = useState<SalesOption[] | null>(null);

  const [filters, setFilters] = useState<ActivityFilters>(EMPTY_FILTERS);
  const debouncedSearch = useDebounce(filters.search, 300);
  const [activities, setActivities] = useState<Activity[] | null>(null);
  const [summary, setSummary] = useState<ActivitySummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filterErrors, setFilterErrors] = useState<Record<string, string>>({});
  const [reloadKey, setReloadKey] = useState(0);

  const [pendingId, setPendingId] = useState<string | null>(null);
  const [addOpen, setAddOpen] = useState(false);
  const [toast, setToast] = useState<ToastState | null>(null);
  const notify = (kind: ToastState['kind'], text: string) => setToast({ id: Date.now(), kind, text });

  // Sesi & data pendukung
  useEffect(() => {
    api<{ user: User }>('/auth/me')
      .then(({ user }) => {
        setUser(user);
        if (user.role === 'ADMIN') {
          api<{ data: SalesOption[] }>('/users/sales').then((r) => setSalesOptions(r.data)).catch(() => setSalesOptions([]));
        }
      })
      .catch((err: ApiError) => setUserError(err.message));
  }, []);

  // Query ke backend: filter diterapkan di server, bukan disaring di tampilan.
  const query = useMemo(
    () => ({ ...filters, search: debouncedSearch.trim() }),
    [filters.segment, filters.status, filters.from, filters.to, filters.salesId, debouncedSearch], // eslint-disable-line react-hooks/exhaustive-deps
  );
  const invalidRange = Boolean(query.from && query.to && query.from > query.to);

  useEffect(() => {
    if (!user || invalidRange) return;
    const ctrl = new AbortController();
    setLoading(true);
    setError(null);
    api<{ data: Activity[]; summary: ActivitySummary }>(`/activities${toQuery(query)}`, { signal: ctrl.signal })
      .then((res) => {
        setActivities(res.data);
        setSummary(res.summary);
        setFilterErrors({});
      })
      .catch((err) => {
        if ((err as Error).name === 'AbortError') return;
        const apiErr = err as ApiError;
        if (apiErr.status === 400 && Object.keys(apiErr.fieldErrors).length) {
          setFilterErrors(apiErr.fieldErrors);
          setActivities([]);
          setSummary({ total: 0, visited: 0, notVisited: 0 });
        } else {
          setError(apiErr.message);
        }
      })
      .finally(() => !ctrl.signal.aborted && setLoading(false));
    return () => ctrl.abort();
  }, [user, query, invalidRange, reloadKey]);

  const reload = useCallback(() => setReloadKey((k) => k + 1), []);

  async function toggleStatus(activity: Activity) {
    const status = activity.status === 'VISITED' ? 'NOT_VISITED' : 'VISITED';
    setPendingId(activity.id);
    try {
      await api(`/activities/${activity.id}`, { method: 'PATCH', json: { status } });
      notify(
        'success',
        status === 'VISITED'
          ? `${activity.entityName} ditandai sudah dikunjungi.`
          : `${activity.entityName} ditandai belum dikunjungi.`,
      );
      reload(); // ambil ulang dari backend agar daftar, filter, & ringkasan tetap konsisten
    } catch (err) {
      notify('error', (err as ApiError).message);
    } finally {
      setPendingId(null);
    }
  }

  async function logout() {
    await api('/auth/logout', { method: 'POST' }).catch(() => undefined);
    window.location.href = '/login';
  }

  if (userError) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 px-4 text-center">
        <p className="font-semibold">Tidak dapat memuat sesi</p>
        <p className="text-sm text-ink-soft">{userError}</p>
        <button onClick={() => window.location.reload()} className="rounded-lg border border-line px-4 py-2 text-sm font-medium hover:bg-white">Coba lagi</button>
      </div>
    );
  }
  if (!user) {
    return (
      <div className="flex min-h-screen items-center justify-center gap-2 text-sm text-ink-soft">
        <Spinner /> Memuat sesi…
      </div>
    );
  }

  const isAdmin = user.role === 'ADMIN';
  const hasFilters = Object.values(filters).some((v) => v !== '');

  return (
    <div className="min-h-screen">
      <header className="border-b border-line bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <Logo />
            <div>
              <p className="font-semibold tracking-tight">Visit Flow</p>
              <p className="text-xs text-ink-soft">{formatDate(todayLocal())}</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="hidden text-right sm:block">
              <p className="text-sm font-medium">{user.name}</p>
              <p className="text-xs text-ink-soft">{isAdmin ? 'Admin · semua sales' : 'Sales'}</p>
            </div>
            <button onClick={logout} className="rounded-lg border border-line px-3 py-1.5 text-sm font-medium hover:bg-canvas">Keluar</button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-4 px-4 py-6 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-xl font-semibold tracking-tight">Rencana kunjungan</h1>
            <p className="text-sm text-ink-soft">
              {isAdmin ? 'Pantau rencana & hasil kunjungan seluruh tim lapangan.' : 'Rencana & hasil kunjungan Anda.'}
            </p>
          </div>
          <button onClick={() => setAddOpen(true)} className="inline-flex items-center gap-2 rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-brand-dark">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden><path d="M12 5v14M5 12h14" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" /></svg>
            Tambah rencana
          </button>
        </div>

        <SummaryCards summary={summary} loading={loading} />
        <FilterBar value={filters} onChange={setFilters} salesOptions={isAdmin ? salesOptions ?? [] : null} errors={filterErrors} />

        <div className="flex items-center justify-between text-xs text-ink-soft">
          <span aria-live="polite">
            {loading ? 'Memuat…' : summary ? `Menampilkan ${summary.total} rencana kunjungan` : ''}
          </span>
        </div>

        <ActivityTable
          activities={invalidRange ? [] : activities}
          loading={loading && !invalidRange}
          error={error}
          showSales={isAdmin}
          hasFilters={hasFilters}
          pendingId={pendingId}
          onRetry={reload}
          onResetFilters={() => setFilters(EMPTY_FILTERS)}
          onToggleStatus={toggleStatus}
          onAdd={() => setAddOpen(true)}
        />
      </main>

      <AddVisitDialog
        open={addOpen}
        user={user}
        salesOptions={salesOptions}
        onClose={() => setAddOpen(false)}
        onCreated={(a) => {
          setAddOpen(false);
          notify('success', `Rencana kunjungan ke ${a.entityName} tersimpan.`);
          reload();
        }}
      />
      <Toast toast={toast} onDone={() => setToast(null)} />
    </div>
  );
}
