import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { createTestApp, loginAs } from './helpers';

describe('API Visit Flow (e2e)', () => {
  let app: INestApplication;
  let adminCookie: string[];
  let rinaCookie: string[];

  beforeAll(async () => {
    app = await createTestApp();
    adminCookie = await loginAs(app, 'admin', 'Admin#2026');
    rinaCookie = await loginAs(app, 'rina', 'Sales#2026');
  });
  afterAll(() => app.close());

  const http = () => request(app.getHttpServer());

  describe('autentikasi', () => {
    it('menolak akses tanpa login', async () => {
      await http().get('/api/activities').expect(401);
      await http().get('/api/entities').expect(401);
      await http().post('/api/activities').send({}).expect(401);
    });

    it('menolak password salah', async () => {
      await http().post('/api/auth/login').send({ username: 'admin', password: 'salah' }).expect(401);
    });

    it('login menyetel cookie httpOnly', async () => {
      const cookie = adminCookie.join(';');
      expect(cookie).toMatch(/vf_token=/);
      expect(cookie).toMatch(/HttpOnly/i);
    });

    it('token di query string tidak diterima', async () => {
      const token = /vf_token=([^;]+)/.exec(adminCookie.join(';'))![1];
      await http().get(`/api/activities?token=${token}`).expect(401);
    });

    it('endpoint khusus admin ditolak untuk sales', async () => {
      await http().get('/api/users/sales').set('Cookie', rinaCookie).expect(403);
      await http().get('/api/users/sales').set('Cookie', adminCookie).expect(200);
    });
  });

  describe('GET /api/activities', () => {
    it('mendukung kontrak filter dari soal', async () => {
      const res = await http()
        .get('/api/activities?segment=B2G&status=VISITED&from=2026-03-01&to=2026-03-31&search=melati')
        .set('Cookie', adminCookie)
        .expect(200);
      expect(res.body.data.length).toBeGreaterThan(0);
      expect(res.body.summary.total).toBe(res.body.data.length);
    });

    it('menolak nilai filter tidak valid dan parameter tak dikenal dengan pesan jelas', async () => {
      const res = await http().get('/api/activities?segment=B2C&role=ADMIN').set('Cookie', rinaCookie).expect(400);
      expect(res.body.errors.segment).toBe('Segmen harus B2G atau B2B.');
      expect(res.body.errors.role).toMatch(/tidak dikenali/);
    });

    it('menolak tanggal tidak valid', async () => {
      await http().get('/api/activities?from=2026-02-30').set('Cookie', adminCookie).expect(400);
    });

    it('sales tidak bisa melihat data sales lain dengan mengubah salesId di URL', async () => {
      await http().get('/api/activities?salesId=usr-budi').set('Cookie', rinaCookie).expect(403);
    });
  });

  describe('POST & PATCH /api/activities', () => {
    it('validasi input wajib dengan pesan per-field', async () => {
      const res = await http().post('/api/activities').set('Cookie', rinaCookie).send({}).expect(400);
      expect(Object.keys(res.body.errors)).toEqual(expect.arrayContaining(['entityId', 'segment', 'visitDate']));
    });

    it('membuat rencana lalu menandai VISITED, perubahan terlihat di daftar', async () => {
      const created = await http()
        .post('/api/activities')
        .set('Cookie', rinaCookie)
        .send({ entityId: 'ent-001', segment: 'B2G', visitDate: '2027-03-15' })
        .expect(201);
      const id = created.body.data.id;
      expect(created.body.data.status).toBe('NOT_VISITED');

      await http().patch(`/api/activities/${id}`).set('Cookie', rinaCookie).send({ status: 'VISITED' }).expect(200);

      const list = await http()
        .get('/api/activities?from=2027-03-15&to=2027-03-15')
        .set('Cookie', rinaCookie)
        .expect(200);
      expect(list.body.data.find((a: { id: string }) => a.id === id).status).toBe('VISITED');
    });

    it('sales tidak bisa mengubah kunjungan sales lain (404)', async () => {
      const budi = await loginAs(app, 'budi', 'Sales#2026');
      const budiList = await http().get('/api/activities').set('Cookie', budi).expect(200);
      const budiId = budiList.body.data[0].id;
      await http().patch(`/api/activities/${budiId}`).set('Cookie', rinaCookie).send({ status: 'VISITED' }).expect(404);
    });

    it('menolak status di luar VISITED/NOT_VISITED', async () => {
      const list = await http().get('/api/activities').set('Cookie', rinaCookie);
      await http()
        .patch(`/api/activities/${list.body.data[0].id}`)
        .set('Cookie', rinaCookie)
        .send({ status: 'DONE' })
        .expect(400);
    });
  });
});
