/**
 * Data seed FIKTIF untuk prototype Visit Flow.
 * Semua nama entitas, orang, dan wilayah dibuat sendiri dan tidak mewakili data nyata.
 */
import { Role, Segment, VisitStatus } from '../common/types';

export interface SeedUser {
  id: string;
  username: string;
  password: string;
  name: string;
  role: Role;
}

export interface SeedEntity {
  id: string;
  name: string;
  type: string;
  segment: Segment;
  region: string;
}

export interface SeedActivity {
  /** Diisi bila entitas ada di master. */
  entityId?: string;
  /** Diisi bila entitas hanya ada di riwayat (tidak ada di master). */
  historyEntity?: { name: string; type: string; segment: Segment; region: string };
  visitDate: string;
  status: VisitStatus;
  salesId: string;
}

export const SEED_USERS: SeedUser[] = [
  { id: 'usr-admin', username: 'admin', password: 'Admin#2026', name: 'Admin Visit Flow', role: 'ADMIN' },
  { id: 'usr-rina', username: 'rina', password: 'Sales#2026', name: 'Rina Wulandari', role: 'SALES' },
  { id: 'usr-budi', username: 'budi', password: 'Sales#2026', name: 'Budi Santoso', role: 'SALES' },
];

export const SEED_ENTITIES: SeedEntity[] = [
  { id: 'ent-001', name: 'Kantor Layanan Melati', type: 'Instansi', segment: 'B2G', region: 'Bandung' },
  { id: 'ent-002', name: 'Toko Sinar Jaya', type: 'Perusahaan', segment: 'B2B', region: 'Jakarta' },
  // Nama serupa dengan ent-001 tetapi jenis berbeda → dibedakan lewat jenis entitas.
  { id: 'ent-003', name: 'Kantor Layanan Melati', type: 'Perusahaan', segment: 'B2B', region: 'Cimahi' },
  { id: 'ent-004', name: 'Dinas Tata Kota Cendana', type: 'Instansi', segment: 'B2G', region: 'Bekasi' },
  { id: 'ent-005', name: 'Badan Arsip Teratai', type: 'Instansi', segment: 'B2G', region: 'Bogor' },
  { id: 'ent-006', name: 'Kecamatan Sukamelati', type: 'Instansi', segment: 'B2G', region: 'Bandung' },
  { id: 'ent-007', name: 'CV Maju Bersama Logistik', type: 'Perusahaan', segment: 'B2B', region: 'Surabaya' },
  { id: 'ent-008', name: 'PT Angkasa Rasa Nusantara', type: 'Perusahaan', segment: 'B2B', region: 'Bandung' },
  { id: 'ent-009', name: 'Apotek Sehat Sentosa', type: 'Perusahaan', segment: 'B2B', region: 'Semarang' },
  { id: 'ent-010', name: 'Kelurahan Cempaka Indah', type: 'Instansi', segment: 'B2G', region: 'Depok' },
  { id: 'ent-011', name: 'Toko Sinar Jaya', type: 'Koperasi', segment: 'B2B', region: 'Garut' },
  { id: 'ent-012', name: 'Unit Pelayanan Pajak Kenanga', type: 'Instansi', segment: 'B2G', region: 'Tasikmalaya' },
];

/**
 * Entitas yang hanya muncul di riwayat kunjungan (tidak ada di master).
 * Dipakai untuk mendemokan fallback GET /api/entities.
 */
const HIST_PUSKESMAS = { name: 'Puskesmas Anggrek Raya', type: 'Fasilitas Kesehatan', segment: 'B2G' as const, region: 'Cirebon' };
const HIST_PUSKESMAS_VARIAN = { name: '  puskesmas  anggrek raya ', type: 'Fasilitas Kesehatan', segment: 'B2G' as const, region: 'Cirebon' };
const HIST_KOPERASI = { name: 'Koperasi Mekar Wangi', type: 'Koperasi', segment: 'B2B' as const, region: 'Sumedang' };
const HIST_SEKOLAH = { name: 'SMK Bina Karya Mandiri', type: 'Sekolah', segment: 'B2G' as const, region: 'Garut' };

export const SEED_ACTIVITIES: SeedActivity[] = [
  // Maret 2026 — sesuai contoh kontrak API
  { entityId: 'ent-001', visitDate: '2026-03-01', status: 'VISITED', salesId: 'usr-rina' },
  { entityId: 'ent-002', visitDate: '2026-03-03', status: 'VISITED', salesId: 'usr-budi' },
  { entityId: 'ent-004', visitDate: '2026-03-05', status: 'NOT_VISITED', salesId: 'usr-rina' },
  { entityId: 'ent-003', visitDate: '2026-03-10', status: 'NOT_VISITED', salesId: 'usr-budi' },
  { entityId: 'ent-006', visitDate: '2026-03-15', status: 'VISITED', salesId: 'usr-rina' },
  { historyEntity: HIST_PUSKESMAS, visitDate: '2026-03-18', status: 'VISITED', salesId: 'usr-rina' },
  { entityId: 'ent-007', visitDate: '2026-03-22', status: 'VISITED', salesId: 'usr-budi' },
  { entityId: 'ent-001', visitDate: '2026-03-31', status: 'NOT_VISITED', salesId: 'usr-budi' },
  // April – Juni 2026
  { entityId: 'ent-005', visitDate: '2026-04-02', status: 'VISITED', salesId: 'usr-rina' },
  { historyEntity: HIST_KOPERASI, visitDate: '2026-04-09', status: 'VISITED', salesId: 'usr-budi' },
  { entityId: 'ent-008', visitDate: '2026-04-16', status: 'NOT_VISITED', salesId: 'usr-budi' },
  { entityId: 'ent-010', visitDate: '2026-05-04', status: 'VISITED', salesId: 'usr-rina' },
  { historyEntity: HIST_PUSKESMAS_VARIAN, visitDate: '2026-05-12', status: 'NOT_VISITED', salesId: 'usr-budi' },
  { entityId: 'ent-009', visitDate: '2026-05-20', status: 'VISITED', salesId: 'usr-budi' },
  { entityId: 'ent-012', visitDate: '2026-06-08', status: 'NOT_VISITED', salesId: 'usr-rina' },
  { historyEntity: HIST_SEKOLAH, visitDate: '2026-06-15', status: 'VISITED', salesId: 'usr-rina' },
  // Akhir 2026 – awal 2027
  { entityId: 'ent-011', visitDate: '2026-11-25', status: 'VISITED', salesId: 'usr-budi' },
  { entityId: 'ent-002', visitDate: '2026-12-07', status: 'VISITED', salesId: 'usr-rina' },
  { entityId: 'ent-004', visitDate: '2026-12-14', status: 'NOT_VISITED', salesId: 'usr-rina' },
  { entityId: 'ent-006', visitDate: '2026-12-16', status: 'NOT_VISITED', salesId: 'usr-budi' },
  { entityId: 'ent-008', visitDate: '2026-12-21', status: 'NOT_VISITED', salesId: 'usr-rina' },
  { entityId: 'ent-003', visitDate: '2027-01-05', status: 'NOT_VISITED', salesId: 'usr-rina' },
  { entityId: 'ent-010', visitDate: '2027-01-12', status: 'NOT_VISITED', salesId: 'usr-budi' },
  { historyEntity: HIST_KOPERASI, visitDate: '2027-01-19', status: 'NOT_VISITED', salesId: 'usr-rina' },
];
