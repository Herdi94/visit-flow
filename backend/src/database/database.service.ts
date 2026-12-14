import { Injectable, Logger, OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Database from 'better-sqlite3';
import { mkdirSync } from 'fs';
import { dirname, resolve } from 'path';
import { SCHEMA } from './schema';
import { seedDatabase } from './seed';


@Injectable()
export class DatabaseService implements OnModuleDestroy {
  private readonly logger = new Logger(DatabaseService.name);
  readonly db: Database.Database;

  constructor(config: ConfigService) {
    const path = config.get<string>('DB_PATH') ?? './data/visit-flow.db';
    if (path !== ':memory:') {
      mkdirSync(dirname(resolve(path)), { recursive: true });
    }
    this.db = new Database(path);
    this.db.pragma('journal_mode = WAL');
    this.db.pragma('foreign_keys = ON');
    this.db.exec(SCHEMA);

    const { count } = this.db.prepare('SELECT COUNT(*) AS count FROM users').get() as { count: number };
    if (count === 0) {
      seedDatabase(this.db);
      if (process.env.NODE_ENV !== 'test') this.logger.log(`Database kosong, data seed fiktif dimuat (${path}).`);
    }
  }

  onModuleDestroy() {
    this.db.close();
  }
}
