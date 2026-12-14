import Database from 'better-sqlite3';
import { hashSync } from 'bcryptjs';
import { randomUUID } from 'crypto';
import { SEED_ACTIVITIES, SEED_ENTITIES, SEED_USERS } from './seed-data';

/** Mengosongkan lalu mengisi ulang database dengan data seed fiktif. */
export function seedDatabase(db: Database.Database): void {
  const now = new Date().toISOString();

  const run = db.transaction(() => {
    db.exec('DELETE FROM activities; DELETE FROM entities; DELETE FROM users;');

    const insertUser = db.prepare(
      'INSERT INTO users (id, username, password_hash, name, role) VALUES (?, ?, ?, ?, ?)',
    );
    for (const u of SEED_USERS) {
      insertUser.run(u.id, u.username, hashSync(u.password, 10), u.name, u.role);
    }

    const insertEntity = db.prepare(
      'INSERT INTO entities (id, name, type, segment, region) VALUES (?, ?, ?, ?, ?)',
    );
    for (const e of SEED_ENTITIES) {
      insertEntity.run(e.id, e.name, e.type, e.segment, e.region);
    }

    const insertActivity = db.prepare(`
      INSERT INTO activities
        (id, entity_id, entity_name, entity_type, segment, region, visit_date, status, sales_id, visited_at, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`);
    for (const a of SEED_ACTIVITIES) {
      const master = a.entityId ? SEED_ENTITIES.find((e) => e.id === a.entityId) : undefined;
      const ent = master ?? a.historyEntity;
      if (!ent) throw new Error('Seed aktivitas tanpa entitas');
      insertActivity.run(
        randomUUID(),
        master ? master.id : null,
        ent.name,
        ent.type,
        ent.segment,
        ent.region,
        a.visitDate,
        a.status,
        a.salesId,
        a.status === 'VISITED' ? `${a.visitDate}T10:00:00.000Z` : null,
        now,
        now,
      );
    }
  });

  run();
}
