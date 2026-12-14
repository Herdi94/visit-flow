import { HttpException, HttpStatus, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { compareSync } from 'bcryptjs';
import { AuthUser } from '../common/types';
import { DatabaseService } from '../database/database.service';

const MAX_FAILED = 5;
const LOCK_MS = 5 * 60 * 1000;

@Injectable()
export class AuthService {
  /** Pencatat percobaan login gagal per username (in-memory, cukup untuk prototype). */
  private readonly failed = new Map<string, { count: number; until: number }>();

  constructor(
    private readonly database: DatabaseService,
    private readonly jwt: JwtService,
  ) {}

  async login(username: string, password: string): Promise<{ user: AuthUser; token: string }> {
    const key = username.trim().toLowerCase();
    const lock = this.failed.get(key);
    if (lock && lock.count >= MAX_FAILED && lock.until > Date.now()) {
      throw new HttpException(
        'Terlalu banyak percobaan login gagal. Coba lagi dalam beberapa menit.',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    const row = this.database.db
      .prepare('SELECT id, username, name, role, password_hash FROM users WHERE username = ?')
      .get(key) as (AuthUser & { password_hash: string }) | undefined;

    if (!row || !compareSync(password, row.password_hash)) {
      const prev = this.failed.get(key);
      const count = prev && prev.until > Date.now() ? prev.count + 1 : 1;
      this.failed.set(key, { count, until: Date.now() + LOCK_MS });
      throw new UnauthorizedException('Username atau password salah.');
    }

    this.failed.delete(key);
    const user: AuthUser = { id: row.id, username: row.username, name: row.name, role: row.role };
    const token = await this.jwt.signAsync({ sub: user.id, role: user.role });
    return { user, token };
  }
}
