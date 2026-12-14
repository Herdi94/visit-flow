/**
 * Reset database ke data seed fiktif: `npm run seed`.
 */
import 'dotenv/config';
import Database from 'better-sqlite3';
import { mkdirSync } from 'fs';
import { dirname, resolve } from 'path';
import { SCHEMA } from './schema';
import { seedDatabase } from './seed';

const path = process.env.DB_PATH ?? './data/visit-flow.db';
mkdirSync(dirname(resolve(path)), { recursive: true });
const db = new Database(path);
db.pragma('foreign_keys = ON');
db.exec(SCHEMA);
seedDatabase(db);
db.close();
console.log(`Seed ulang selesai: ${path}`);
