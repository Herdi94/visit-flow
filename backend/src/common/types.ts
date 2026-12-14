export const SEGMENTS = ['B2G', 'B2B'] as const;
export type Segment = (typeof SEGMENTS)[number];

export const VISIT_STATUSES = ['NOT_VISITED', 'VISITED'] as const;
export type VisitStatus = (typeof VISIT_STATUSES)[number];

export const ROLES = ['ADMIN', 'SALES'] as const;
export type Role = (typeof ROLES)[number];

/** Data user yang ditempel ke request setelah token diverifikasi. */
export interface AuthUser {
  id: string;
  username: string;
  name: string;
  role: Role;
}

export interface EntityOption {
  id: string;
  name: string;
  type: string;
  segment: Segment;
  region: string;
  /** "master" = dari tabel master entitas, "history" = diturunkan dari riwayat kunjungan. */
  source: 'master' | 'history';
  /** Label siap tampil, berisi jenis entitas bila ada nama yang serupa. */
  label: string;
}
