'use client';

import { FormEvent, useEffect, useState } from 'react';
import { api, ApiError } from '@/lib/api';
import { todayLocal } from '@/lib/format';
import { Activity, EntityOption, SalesOption, Segment, User } from '@/lib/types';
import { EntityPicker } from './entity-picker';
import { fieldCls, Modal, Spinner } from './ui';

interface Props {
  open: boolean;
  user: User;
  salesOptions: SalesOption[] | null;
  onClose: () => void;
  onCreated: (activity: Activity) => void;
}

export function AddVisitDialog({ open, user, salesOptions, onClose, onCreated }: Props) {
  const isAdmin = user.role === 'ADMIN';
  const [segment, setSegment] = useState<'' | Segment>('');
  const [entity, setEntity] = useState<EntityOption | null>(null);
  const [visitDate, setVisitDate] = useState('');
  const [salesId, setSalesId] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open) {
      setSegment('');
      setEntity(null);
      setVisitDate(todayLocal());
      setSalesId('');
      setErrors({});
      setFormError(null);
    }
  }, [open]);

  function validate() {
    const next: Record<string, string> = {};
    if (!segment) next.segment = 'Segmen wajib dipilih.';
    if (!entity) next.entityId = segment ? 'Entitas wajib dipilih dari daftar.' : 'Pilih segmen, lalu pilih entitas.';
    if (!visitDate) next.visitDate = 'Tanggal kunjungan wajib diisi.';
    if (isAdmin && !salesId) next.salesId = 'Pilih sales yang akan berkunjung.';
    return next;
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    const next = validate();
    setErrors(next);
    setFormError(null);
    if (Object.keys(next).length) return;

    setSubmitting(true);
    try {
      const res = await api<{ data: Activity }>('/activities', {
        method: 'POST',
        json: { entityId: entity!.id, segment, visitDate, ...(isAdmin ? { salesId } : {}) },
      });
      onCreated(res.data);
    } catch (err) {
      const apiErr = err as ApiError;
      setErrors(apiErr.fieldErrors);
      setFormError(apiErr.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal open={open} title="Tambah rencana kunjungan" onClose={onClose}>
      <form onSubmit={onSubmit} noValidate>
        <div className="space-y-4 px-5 py-5">
          {formError && (
            <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{formError}</div>
          )}

          <div>
            <label htmlFor="segment" className="mb-1 block text-sm font-medium">Segmen <span className="text-red-600">*</span></label>
            <div id="segment" role="radiogroup" className="grid grid-cols-2 gap-2">
              {(['B2G', 'B2B'] as const).map((s) => (
                <button
                  key={s}
                  type="button"
                  role="radio"
                  aria-checked={segment === s}
                  onClick={() => { if (segment !== s) { setSegment(s); setEntity(null); } setErrors((e) => ({ ...e, segment: '', entityId: '' })); }}
                  className={`rounded-lg border px-3 py-2 text-left text-sm transition-colors ${
                    segment === s ? 'border-brand bg-brand-soft font-semibold text-brand-dark' : errors.segment ? 'border-red-400' : 'border-line hover:bg-canvas'
                  }`}
                >
                  {s}
                  <span className="block text-xs font-normal text-ink-soft">{s === 'B2G' ? 'Instansi pemerintah' : 'Perusahaan / swasta'}</span>
                </button>
              ))}
            </div>
            {errors.segment && <p className="mt-1 text-xs text-red-600">{errors.segment}</p>}
          </div>

          <div>
            <label htmlFor="entity" className="mb-1 block text-sm font-medium">Entitas <span className="text-red-600">*</span></label>
            <EntityPicker segment={segment} value={entity} onChange={(v) => { setEntity(v); setErrors((e) => ({ ...e, entityId: '' })); }} error={errors.entityId} />
            {errors.entityId && <p className="mt-1 text-xs text-red-600">{errors.entityId}</p>}
          </div>

          <div className={isAdmin ? 'grid grid-cols-1 gap-4 sm:grid-cols-2' : ''}>
            <div>
              <label htmlFor="visitDate" className="mb-1 block text-sm font-medium">Tanggal kunjungan <span className="text-red-600">*</span></label>
              <input id="visitDate" type="date" value={visitDate} onChange={(e) => { setVisitDate(e.target.value); setErrors((er) => ({ ...er, visitDate: '' })); }} className={fieldCls(errors.visitDate)} />
              {errors.visitDate && <p className="mt-1 text-xs text-red-600">{errors.visitDate}</p>}
            </div>

            {isAdmin ? (
              <div>
                <label htmlFor="salesId" className="mb-1 block text-sm font-medium">Sales <span className="text-red-600">*</span></label>
                <select id="salesId" value={salesId} onChange={(e) => { setSalesId(e.target.value); setErrors((er) => ({ ...er, salesId: '' })); }} className={fieldCls(errors.salesId)}>
                  <option value="">Pilih sales…</option>
                  {(salesOptions ?? []).map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
                {errors.salesId && <p className="mt-1 text-xs text-red-600">{errors.salesId}</p>}
              </div>
            ) : (
              <p className="mt-2 text-xs text-ink-soft">Sales: <span className="font-medium text-ink">{user.name}</span></p>
            )}
          </div>
        </div>

        <div className="flex justify-end gap-2 border-t border-line px-5 py-4">
          <button type="button" onClick={onClose} className="rounded-lg border border-line px-4 py-2 text-sm font-medium hover:bg-canvas">Batal</button>
          <button type="submit" disabled={submitting} className="inline-flex items-center gap-2 rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-white hover:bg-brand-dark disabled:opacity-60">
            {submitting && <Spinner />}
            Simpan rencana
          </button>
        </div>
      </form>
    </Modal>
  );
}
