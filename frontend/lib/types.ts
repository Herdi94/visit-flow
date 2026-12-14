export type Segment = 'B2G' | 'B2B';
export type VisitStatus = 'NOT_VISITED' | 'VISITED';
export type Role = 'ADMIN' | 'SALES';

export interface User {
  id: string;
  username: string;
  name: string;
  role: Role;
}

export interface Activity {
  id: string;
  entityId: string | null;
  entityName: string;
  entityType: string;
  segment: Segment;
  region: string;
  visitDate: string;
  status: VisitStatus;
  sales: { id: string; name: string };
  visitedAt: string | null;
}

export interface ActivitySummary {
  total: number;
  visited: number;
  notVisited: number;
}

export interface EntityOption {
  id: string;
  name: string;
  type: string;
  segment: Segment;
  region: string;
  source: 'master' | 'history';
  label: string;
}

export interface SalesOption {
  id: string;
  name: string;
}

export interface ActivityFilters {
  search: string;
  segment: '' | Segment;
  status: '' | VisitStatus;
  from: string;
  to: string;
  salesId: string;
}

export const EMPTY_FILTERS: ActivityFilters = { search: '', segment: '', status: '', from: '', to: '', salesId: '' };

export const STATUS_LABEL: Record<VisitStatus, string> = {
  VISITED: 'Sudah dikunjungi',
  NOT_VISITED: 'Belum dikunjungi',
};
