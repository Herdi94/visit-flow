import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { Request } from 'express';
import { AuthUser, Role } from '../common/types';
import { DatabaseService } from '../database/database.service';
import { AUTH_COOKIE } from './auth.constants';
import { IS_PUBLIC_KEY, ROLES_KEY } from './auth.decorators';

/**
 * Guard global: setiap endpoint wajib login kecuali yang diberi @Public().
 * Token hanya dibaca dari cookie httpOnly atau header Authorization — tidak pernah dari URL,
 * sehingga sesi tidak bisa disisipkan/dimanipulasi lewat query string.
 * Role & identitas user selalu diambil ulang dari database, bukan dari isi token saja.
 */
@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly jwt: JwtService,
    private readonly database: DatabaseService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const targets = [context.getHandler(), context.getClass()];
    if (this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, targets)) {
      return true;
    }

    const req = context.switchToHttp().getRequest<Request & { user?: AuthUser }>();
    const token = this.extractToken(req);
    if (!token) {
      throw new UnauthorizedException('Sesi tidak ditemukan. Silakan login terlebih dahulu.');
    }

    let payload: { sub: string };
    try {
      payload = await this.jwt.verifyAsync(token);
    } catch {
      throw new UnauthorizedException('Sesi sudah berakhir atau tidak valid. Silakan login ulang.');
    }

    const user = this.database.db
      .prepare('SELECT id, username, name, role FROM users WHERE id = ?')
      .get(payload.sub) as AuthUser | undefined;
    if (!user) {
      throw new UnauthorizedException('Akun tidak ditemukan. Silakan login ulang.');
    }
    req.user = user;

    const roles = this.reflector.getAllAndOverride<Role[] | undefined>(ROLES_KEY, targets);
    if (roles && !roles.includes(user.role)) {
      throw new ForbiddenException('Anda tidak memiliki akses ke fitur ini.');
    }
    return true;
  }

  private extractToken(req: Request): string | undefined {
    const fromCookie = req.cookies?.[AUTH_COOKIE];
    if (typeof fromCookie === 'string' && fromCookie) return fromCookie;
    const header = req.headers.authorization;
    if (header?.startsWith('Bearer ')) return header.slice(7);
    return undefined;
  }
}
