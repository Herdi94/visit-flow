import { INestApplication } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/bootstrap';
import { AuthUser } from '../src/common/types';
import { DatabaseService } from '../src/database/database.service';

process.env.DB_PATH = ':memory:';
process.env.JWT_SECRET = 'test-secret';

/** Database SQLite in-memory baru yang sudah berisi data seed. */
export function freshDatabase(): DatabaseService {
  const config = { get: (k: string) => (k === 'DB_PATH' ? ':memory:' : undefined) } as unknown as ConfigService;
  return new DatabaseService(config);
}

export const ADMIN: AuthUser = { id: 'usr-admin', username: 'admin', name: 'Admin Visit Flow', role: 'ADMIN' };
export const RINA: AuthUser = { id: 'usr-rina', username: 'rina', name: 'Rina Wulandari', role: 'SALES' };
export const BUDI: AuthUser = { id: 'usr-budi', username: 'budi', name: 'Budi Santoso', role: 'SALES' };

export async function createTestApp(): Promise<INestApplication> {
  const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
  const app = configureApp(moduleRef.createNestApplication());
  await app.init();
  return app;
}

/** Login dan kembalikan cookie sesi. */
export async function loginAs(app: INestApplication, username: string, password: string): Promise<string[]> {
  const res = await request(app.getHttpServer()).post('/api/auth/login').send({ username, password }).expect(200);
  return res.headers['set-cookie'] as unknown as string[];
}
