'use client';

import { useEffect, useRef, useState } from 'react';
import { api, ApiError, toQuery } from '@/lib/api';
import { EntityOption, Segment } from '@/lib/types';
import { useDebounce } from '@/lib/use-debounce';
import { fieldCls, Spinner } from './ui';

interface Props {
  segment: '' | Segment;
  value: EntityOption | null;
  onChange: (entity: EntityOption | null) => void;
  error?: string;
}

/** Combobox pemilihan entitas: mencari ke GET /api/entities sesuai segmen yang dipilih. */
export function EntityPicker({ segment, value, onChange, error }: Props) {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [options, setOptions] = useState<EntityOption[]>([]);
  const [source, setSource] = useState<'master' | 'history' | 'none'>('master');
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [active, setActive] = useState(0);
  const debounced = useDebounce(query, 250);
  const boxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open || !segment) return;
    const ctrl = new AbortController();
    setLoading(true);
    setLoadError(null);
    api<{ data: EntityOption[]; source: 'master' | 'history' | 'none' }>(
      `/entities${toQuery({ segment, search: debounced.trim() })}`,
      { signal: ctrl.signal },
    )
      .then((res) => {
        setOptions(res.data);
        setSource(res.source);
        setActive(0);
      })
      .catch((err) => {
        if ((err as Error).name !== 'AbortError') setLoadError((err as ApiError).message);
      })
      .finally(() => !ctrl.signal.aborted && setLoading(false));
    return () => ctrl.abort();
  }, [open, segment, debounced]);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, []);

  function pick(option: EntityOption) {
    onChange(option);
    setOpen(false);
    setQuery('');
  }

  if (!segment) {
    return (
      <input disabled placeholder="Pilih segmen terlebih dahulu" className={`${fieldCls(error)} cursor-not-allowed bg-canvas`} />
    );
  }

  if (value) {
    return (
      <div className="flex items-center justify-between gap-3 rounded-lg border border-brand/40 bg-brand-soft px-3 py-2">
        <div className="min-w-0">
          <p className="truncate text-sm font-medium">{value.name}</p>
          <p className="text-xs text-ink-soft">
            {value.type} · {value.region}
            {value.source === 'history' && ' · dari riwayat kunjungan'}
          </p>
        </div>
        <button type="button" onClick={() => { onChange(null); setOpen(true); }} className="shrink-0 text-sm font-medium text-brand hover:underline">
          Ganti
        </button>
      </div>
    );
  }

  return (
    <div ref={boxRef} className="relative">
      <input
        id="entity"
        role="combobox"
        aria-expanded={open}
        aria-controls="entity-listbox"
        aria-invalid={Boolean(error)}
        autoComplete="off"
        placeholder="Ketik untuk mencari entitas…"
        value={query}
        onFocus={() => setOpen(true)}
        onChange={(e) => { setQuery(e.target.value); setOpen(true); }}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown') { e.preventDefault(); setActive((i) => Math.min(i + 1, options.length - 1)); }
          if (e.key === 'ArrowUp') { e.preventDefault(); setActive((i) => Math.max(i - 1, 0)); }
          if (e.key === 'Enter' && open && options[active]) { e.preventDefault(); pick(options[active]); }
        }}
        className={fieldCls(error)}
      />
      {loading && <Spinner className="absolute right-3 top-2.5 h-4 w-4 text-ink-soft" />}

      {open && (
        <div className="absolute z-10 mt-1 max-h-64 w-full overflow-auto rounded-lg border border-line bg-white shadow-lg">
          {source === 'history' && options.length > 0 && (
            <p className="border-b border-line bg-amber-50 px-3 py-2 text-xs text-amber-800">
              Tidak ditemukan di master data — menampilkan entitas dari riwayat kunjungan.
            </p>
          )}
          {loadError ? (
            <p className="px-3 py-3 text-sm text-red-600">{loadError}</p>
          ) : !loading && options.length === 0 ? (
            <p className="px-3 py-3 text-sm text-ink-soft">
              Tidak ada entitas {segment} yang cocok{query ? ` dengan “${query}”` : ''}, baik di master data maupun riwayat.
            </p>
          ) : (
            <ul id="entity-listbox" role="listbox">
              {options.map((o, i) => (
                <li
                  key={o.id}
                  role="option"
                  aria-selected={i === active}
                  onMouseEnter={() => setActive(i)}
                  onMouseDown={(e) => { e.preventDefault(); pick(o); }}
                  className={`cursor-pointer px-3 py-2 ${i === active ? 'bg-brand-soft' : ''}`}
                >
                  <p className="text-sm font-medium">{o.label}</p>
                  <p className="text-xs text-ink-soft">
                    {o.type} · {o.region}
                    {o.source === 'history' && <span className="ml-1 rounded bg-amber-100 px-1 text-amber-800">riwayat</span>}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
