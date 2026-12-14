'use client';

import { ActivityFilters, EMPTY_FILTERS, SalesOption } from '@/lib/types';
import { fieldCls } from './ui';

interface Props {
  value: ActivityFilters;
  onChange: (next: ActivityFilters) => void;
  salesOptions: SalesOption[] | null;
  errors: Record<string, string>;
}

export function FilterBar({ value, onChange, salesOptions, errors }: Props) {
  const set = <K extends keyof ActivityFilters>(key: K, v: ActivityFilters[K]) => onChange({ ...value, [key]: v });
  const activeCount = (Object.keys(value) as (keyof ActivityFilters)[]).filter((k) => value[k] !== '').length;
  const rangeError = value.from && value.to && value.from > value.to ? 'Tanggal mulai tidak boleh setelah tanggal akhir.' : '';
  const dateError = rangeError || errors.from || errors.to;

  return (
    <section aria-label="Filter kunjungan" className="rounded-xl border border-line bg-white p-4">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-12">
        <div className="sm:col-span-2 lg:col-span-4">
          <label htmlFor="f-search" className="mb-1 block text-xs font-medium text-ink-soft">Cari nama entitas</label>
          <div className="relative">
            <svg className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-soft" width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden>
              <circle cx="11" cy="11" r="7" stroke="currentColor" strokeWidth="2" />
              <path d="m20 20-3.5-3.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
            <input
              id="f-search"
              type="search"
              placeholder="mis. Melati"
              value={value.search}
              onChange={(e) => set('search', e.target.value)}
              className={`${fieldCls(errors.search)} pl-9`}
            />
          </div>
        </div>

        <div className="lg:col-span-2">
          <label htmlFor="f-segment" className="mb-1 block text-xs font-medium text-ink-soft">Segmen</label>
          <select id="f-segment" value={value.segment} onChange={(e) => set('segment', e.target.value as ActivityFilters['segment'])} className={fieldCls()}>
            <option value="">Semua segmen</option>
            <option value="B2G">B2G</option>
            <option value="B2B">B2B</option>
          </select>
        </div>

        <div className="lg:col-span-2">
          <label htmlFor="f-status" className="mb-1 block text-xs font-medium text-ink-soft">Status</label>
          <select id="f-status" value={value.status} onChange={(e) => set('status', e.target.value as ActivityFilters['status'])} className={fieldCls()}>
            <option value="">Semua status</option>
            <option value="NOT_VISITED">Belum dikunjungi</option>
            <option value="VISITED">Sudah dikunjungi</option>
          </select>
        </div>

        <div className="lg:col-span-2">
          <label htmlFor="f-from" className="mb-1 block text-xs font-medium text-ink-soft">Dari tanggal</label>
          <input id="f-from" type="date" value={value.from} max={value.to || undefined} onChange={(e) => set('from', e.target.value)} className={fieldCls(dateError)} />
        </div>

        <div className="lg:col-span-2">
          <label htmlFor="f-to" className="mb-1 block text-xs font-medium text-ink-soft">Sampai tanggal</label>
          <input id="f-to" type="date" value={value.to} min={value.from || undefined} onChange={(e) => set('to', e.target.value)} className={fieldCls(dateError)} />
        </div>

        {salesOptions && (
          <div className="lg:col-span-4">
            <label htmlFor="f-sales" className="mb-1 block text-xs font-medium text-ink-soft">Sales</label>
            <select id="f-sales" value={value.salesId} onChange={(e) => set('salesId', e.target.value)} className={fieldCls()}>
              <option value="">Semua sales</option>
              {salesOptions.map((s) => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>
          </div>
        )}
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-ink-soft">
          {dateError ? (
            <span className="text-red-600">{dateError}</span>
          ) : (
            'Rentang tanggal mencakup tanggal awal dan akhir. Semua filter dapat digabung.'
          )}
        </p>
        {activeCount > 0 && (
          <button onClick={() => onChange(EMPTY_FILTERS)} className="text-sm font-medium text-brand hover:underline">
            Reset filter ({activeCount})
          </button>
        )}
      </div>
    </section>
  );
}
