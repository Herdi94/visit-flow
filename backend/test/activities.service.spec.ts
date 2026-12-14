import { BadRequestException, ConflictException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { ActivitiesService } from '../src/activities/activities.service';
import { DatabaseService } from '../src/database/database.service';
import { EntitiesService } from '../src/entities/entities.service';
import { ADMIN, BUDI, freshDatabase, RINA } from './helpers';

describe('ActivitiesService — aturan bisnis', () => {
  let db: DatabaseService;
  let service: ActivitiesService;

  beforeEach(() => {
    db = freshDatabase();
    service = new ActivitiesService(db, new EntitiesService(db));
  });
  afterEach(() => db.onModuleDestroy());

  describe('filter', () => {
    it('rentang tanggal inklusif: data tepat di tanggal awal & akhir ikut terambil', () => {
      const { data } = service.list(ADMIN, { from: '2026-03-01', to: '2026-03-31' });
      const dates = data.map((a) => a.visitDate);
      expect(dates).toContain('2026-03-01');
      expect(dates).toContain('2026-03-31');
      expect(dates.every((d) => d >= '2026-03-01' && d <= '2026-03-31')).toBe(true);
    });

    it('from = to hanya mengambil kunjungan di hari itu', () => {
      const { data } = service.list(ADMIN, { from: '2026-03-15', to: '2026-03-15' });
      expect(data.length).toBeGreaterThan(0);
      expect(data.every((a) => a.visitDate === '2026-03-15')).toBe(true);
    });

    it('beberapa filter dapat dipakai sekaligus (segmen + status + tanggal + pencarian)', () => {
      const { data } = service.list(ADMIN, {
        segment: 'B2G',
        status: 'VISITED',
        from: '2026-03-01',
        to: '2026-03-31',
        search: 'melati',
      });
      expect(data.length).toBeGreaterThan(0);
      for (const a of data) {
        expect(a.segment).toBe('B2G');
        expect(a.status).toBe('VISITED');
        expect(a.entityName.toLowerCase()).toContain('melati');
        expect(a.visitDate >= '2026-03-01' && a.visitDate <= '2026-03-31').toBe(true);
      }
    });

    it('pencarian tidak case-sensitive dan wildcard SQL diperlakukan sebagai teks', () => {
      expect(service.list(ADMIN, { search: 'SINAR jaya' }).data.length).toBeGreaterThan(0);
      expect(service.list(ADMIN, { search: '%' }).data).toHaveLength(0);
    });

    it('menolak tanggal mulai setelah tanggal akhir', () => {
      expect(() => service.list(ADMIN, { from: '2026-04-01', to: '2026-03-01' })).toThrow(BadRequestException);
    });

    it('hasil kosong mengembalikan daftar kosong dan ringkasan nol', () => {
      const res = service.list(ADMIN, { search: 'tidak-ada-entitas-ini' });
      expect(res.data).toEqual([]);
      expect(res.summary).toEqual({ total: 0, visited: 0, notVisited: 0 });
    });
  });

  describe('ringkasan konsisten dengan daftar', () => {
    const cases = [{}, { segment: 'B2B' as const }, { status: 'VISITED' as const }, { from: '2026-12-01', to: '2027-01-31' }];
    it.each(cases)('filter %j', (query) => {
      const { data, summary } = service.list(ADMIN, query);
      expect(summary.total).toBe(data.length);
      expect(summary.visited).toBe(data.filter((a) => a.status === 'VISITED').length);
      expect(summary.notVisited).toBe(data.filter((a) => a.status === 'NOT_VISITED').length);
    });
  });

  describe('hak akses sales', () => {
    it('sales hanya melihat kunjungannya sendiri', () => {
      const { data } = service.list(RINA, {});
      expect(data.length).toBeGreaterThan(0);
      expect(data.every((a) => a.sales.id === RINA.id)).toBe(true);
    });

    it('sales tidak bisa mengintip data sales lain lewat parameter salesId', () => {
      expect(() => service.list(RINA, { salesId: BUDI.id })).toThrow(ForbiddenException);
    });

    it('sales tidak bisa mengubah status kunjungan milik sales lain', () => {
      const budiActivity = service.list(BUDI, {}).data[0];
      expect(() => service.updateStatus(RINA, budiActivity.id, 'VISITED')).toThrow(NotFoundException);
    });
  });

  describe('tambah & ubah status', () => {
    it('sales membuat rencana untuk dirinya sendiri dengan status awal NOT_VISITED', () => {
      const created = service.create(RINA, { entityId: 'ent-002', segment: 'B2B', visitDate: '2027-02-10' });
      expect(created.status).toBe('NOT_VISITED');
      expect(created.sales.id).toBe(RINA.id);
      expect(created.entityName).toBe('Toko Sinar Jaya');
    });

    it('admin wajib memilih sales', () => {
      expect(() => service.create(ADMIN, { entityId: 'ent-002', segment: 'B2B', visitDate: '2027-02-10' })).toThrow(
        BadRequestException,
      );
    });

    it('menolak segmen yang tidak sesuai dengan entitas', () => {
      expect(() => service.create(RINA, { entityId: 'ent-002', segment: 'B2G', visitDate: '2027-02-10' })).toThrow(
        /Segmen tidak sesuai/,
      );
    });

    it('menolak rencana ganda (entitas + tanggal + sales sama)', () => {
      const dto = { entityId: 'ent-005', segment: 'B2G' as const, visitDate: '2027-02-11' };
      service.create(RINA, dto);
      expect(() => service.create(RINA, dto)).toThrow(ConflictException);
    });

    it('dapat membuat rencana dari entitas riwayat (fallback)', () => {
      const hist = new EntitiesService(db).findOptions({ search: 'anggrek' }).data[0];
      const created = service.create(BUDI, { entityId: hist.id, segment: hist.segment, visitDate: '2027-02-12' });
      expect(created.entityId).toBeNull();
      expect(created.entityName).toBe('Puskesmas Anggrek Raya');
    });

    it('perubahan status tersimpan dan terlihat saat daftar diambil ulang', () => {
      const target = service.list(RINA, { status: 'NOT_VISITED' }).data[0];
      service.updateStatus(RINA, target.id, 'VISITED');
      const after = service.list(RINA, {}).data.find((a) => a.id === target.id)!;
      expect(after.status).toBe('VISITED');
      expect(after.visitedAt).not.toBeNull();

      service.updateStatus(RINA, target.id, 'NOT_VISITED');
      const reverted = service.list(RINA, {}).data.find((a) => a.id === target.id)!;
      expect(reverted.status).toBe('NOT_VISITED');
      expect(reverted.visitedAt).toBeNull();
    });
  });
});
