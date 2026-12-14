import { entityKey } from '../src/common/entity-key';
import { DatabaseService } from '../src/database/database.service';
import { EntitiesService } from '../src/entities/entities.service';
import { freshDatabase } from './helpers';

describe('EntitiesService — master data & fallback riwayat', () => {
  let db: DatabaseService;
  let service: EntitiesService;

  beforeEach(() => {
    db = freshDatabase();
    service = new EntitiesService(db);
  });
  afterEach(() => db.onModuleDestroy());

  it('memakai master data bila ada pilihan yang relevan', () => {
    const res = service.findOptions({ segment: 'B2G', search: 'melati' });
    expect(res.source).toBe('master');
    expect(res.data.map((e) => e.id)).toContain('ent-001');
    expect(res.data.every((e) => e.segment === 'B2G')).toBe(true);
  });

  it('fallback ke riwayat kunjungan bila master tidak punya pilihan', () => {
    const res = service.findOptions({ segment: 'B2G', search: 'anggrek' });
    expect(res.source).toBe('history');
    expect(res.data).toHaveLength(1);
    expect(res.data[0].id).toMatch(/^hist-/);
  });

  it('riwayat dengan variasi penulisan nama digabung (tanpa duplikat)', () => {
    // Seed berisi "Puskesmas Anggrek Raya" dan "  puskesmas  anggrek raya " (jenis sama)
    const res = service.findOptions({ search: 'puskesmas' });
    expect(res.data).toHaveLength(1);
    expect(res.data[0].name).toBe('Puskesmas Anggrek Raya');
  });

  it('nama serupa dibedakan dengan jenis entitas pada label', () => {
    const res = service.findOptions({ search: 'Kantor Layanan Melati' });
    const labels = res.data.map((e) => e.label);
    expect(labels).toContain('Kantor Layanan Melati (Instansi)');
    expect(labels).toContain('Kantor Layanan Melati (Perusahaan)');
  });

  it('tidak ada pilihan duplikat (nama + jenis) di hasil mana pun', () => {
    for (const query of [{}, { segment: 'B2B' as const }, { search: 'toko' }, { search: 'koperasi' }]) {
      const keys = service.findOptions(query).data.map((e) => entityKey(e.name, e.type));
      expect(new Set(keys).size).toBe(keys.length);
    }
  });

  it('id entitas riwayat dapat di-resolve kembali untuk membuat rencana', () => {
    const option = service.findOptions({ search: 'koperasi mekar' }).data[0];
    expect(service.resolve(option.id)).toMatchObject({ name: 'Koperasi Mekar Wangi', source: 'history' });
  });

  it('mengembalikan source "none" bila master & riwayat sama-sama kosong', () => {
    expect(service.findOptions({ search: 'zzz-tidak-ada' })).toEqual({ data: [], source: 'none' });
  });
});
