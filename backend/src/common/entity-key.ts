import { createHash } from 'crypto';

/** Normalisasi nama untuk perbandingan: huruf kecil, spasi dirapikan. */
export function normalizeName(value: string): string {
  return value.trim().replace(/\s+/g, ' ').toLowerCase();
}

/** Kunci unik entitas = nama ternormalisasi + jenis entitas. */
export function entityKey(name: string, type: string): string {
  return `${normalizeName(name)}|${normalizeName(type)}`;
}

/** ID stabil untuk entitas yang hanya ada di riwayat kunjungan (bukan master). */
export function historyEntityId(name: string, type: string): string {
  return 'hist-' + createHash('sha1').update(entityKey(name, type)).digest('hex').slice(0, 12);
}
