import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { randomUUID } from 'crypto';
import { entityKey } from '../common/entity-key';
import { likeContains } from '../common/sql';
import { AuthUser, Segment, VisitStatus } from '../common/types';
import { DatabaseService } from '../database/database.service';
import { EntitiesService } from '../entities/entities.service';
import { ActivityQueryDto, CreateActivityDto } from './activities.dto';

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
  createdAt: string;
  updatedAt: string;
}

export interface ActivitySummary {
  total: number;
  visited: number;
  notVisited: number;
}

interface ActivityRow {
  id: string;
  entity_id: string | null;
  entity_name: string;
  entity_type: string;
  segment: Segment;
  region: string;
  visit_date: string;
  status: VisitStatus;
  sales_id: string;
  sales_name: string;
  visited_at: string | null;
  created_at: string;
  updated_at: string;
}

const SELECT_ACTIVITY = `
  SELECT a.*, u.name AS sales_name
  FROM activities a
  JOIN users u ON u.id = a.sales_id`;

@Injectable()
export class ActivitiesService {
  constructor(
    private readonly database: DatabaseService,
    private readonly entities: EntitiesService,
  ) {}

  /**
   * Daftar aktivitas + ringkasan. Filter diterapkan di query SQL (bukan di tampilan),
   * dan ringkasan memakai WHERE yang sama persis sehingga jumlahnya selalu konsisten dengan daftar.
   */
  list(user: AuthUser, query: ActivityQueryDto): { data: Activity[]; summary: ActivitySummary } {
    if (query.from && query.to && query.from > query.to) {
      throw new BadRequestException({
        statusCode: 400,
        message: 'Tanggal mulai tidak boleh setelah tanggal akhir.',
        errors: { from: 'Tanggal mulai tidak boleh setelah tanggal akhir.' },
      });
    }

    const where: string[] = [];
    const params: unknown[] = [];

    // Sales hanya boleh melihat kunjungannya sendiri — ditegakkan di server, bukan di UI.
    if (user.role === 'SALES') {
      if (query.salesId && query.salesId !== user.id) {
        throw new ForbiddenException('Anda hanya dapat melihat kunjungan milik Anda sendiri.');
      }
      where.push('a.sales_id = ?');
      params.push(user.id);
    } else if (query.salesId) {
      where.push('a.sales_id = ?');
      params.push(query.salesId);
    }

    if (query.segment) {
      where.push('a.segment = ?');
      params.push(query.segment);
    }
    if (query.status) {
      where.push('a.status = ?');
      params.push(query.status);
    }
    // Rentang tanggal inklusif: visit_date disimpan sebagai 'YYYY-MM-DD' sehingga >= dan <= mencakup kedua ujung.
    if (query.from) {
      where.push('a.visit_date >= ?');
      params.push(query.from);
    }
    if (query.to) {
      where.push('a.visit_date <= ?');
      params.push(query.to);
    }
    if (query.search) {
      where.push("a.entity_name LIKE ? ESCAPE '\\'");
      params.push(likeContains(query.search));
    }

    const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
    const rows = this.database.db
      .prepare(`${SELECT_ACTIVITY} ${whereSql} ORDER BY a.visit_date ASC, a.entity_name COLLATE NOCASE ASC`)
      .all(...params) as ActivityRow[];

    const summaryRow = this.database.db
      .prepare(
        `SELECT COUNT(*) AS total,
                COALESCE(SUM(CASE WHEN a.status = 'VISITED' THEN 1 ELSE 0 END), 0) AS visited
         FROM activities a ${whereSql}`,
      )
      .get(...params) as { total: number; visited: number };

    return {
      data: rows.map(toActivity),
      summary: {
        total: summaryRow.total,
        visited: summaryRow.visited,
        notVisited: summaryRow.total - summaryRow.visited,
      },
    };
  }

  create(user: AuthUser, dto: CreateActivityDto): Activity {
    const entity = this.entities.resolve(dto.entityId);
    if (!entity) {
      throw fieldError('entityId', 'Entitas tidak ditemukan. Pilih entitas dari daftar yang tersedia.');
    }
    if (entity.segment !== dto.segment) {
      throw fieldError(
        'segment',
        `Segmen tidak sesuai: ${entity.name} terdaftar sebagai ${entity.segment}, bukan ${dto.segment}.`,
      );
    }

    let salesId: string;
    if (user.role === 'SALES') {
      // Sales tidak bisa membuat rencana atas nama orang lain, apa pun isi body-nya.
      if (dto.salesId && dto.salesId !== user.id) {
        throw new ForbiddenException('Anda hanya dapat membuat rencana kunjungan untuk diri sendiri.');
      }
      salesId = user.id;
    } else {
      if (!dto.salesId) throw fieldError('salesId', 'Sales wajib dipilih.');
      const sales = this.database.db
        .prepare("SELECT id FROM users WHERE id = ? AND role = 'SALES'")
        .get(dto.salesId);
      if (!sales) throw fieldError('salesId', 'Sales tidak ditemukan.');
      salesId = dto.salesId;
    }

    // Cegah rencana ganda: entitas yang sama, tanggal sama, sales sama.
    const sameDay = this.database.db
      .prepare('SELECT entity_name, entity_type FROM activities WHERE visit_date = ? AND sales_id = ?')
      .all(dto.visitDate, salesId) as { entity_name: string; entity_type: string }[];
    const key = entityKey(entity.name, entity.type);
    if (sameDay.some((r) => entityKey(r.entity_name, r.entity_type) === key)) {
      throw new ConflictException({
        statusCode: 409,
        message: `Rencana kunjungan ke ${entity.name} pada ${dto.visitDate} untuk sales ini sudah ada.`,
        errors: { visitDate: 'Rencana dengan entitas dan tanggal ini sudah ada.' },
      });
    }

    const now = new Date().toISOString();
    const id = randomUUID();
    this.database.db
      .prepare(
        `INSERT INTO activities
          (id, entity_id, entity_name, entity_type, segment, region, visit_date, status, sales_id, visited_at, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, 'NOT_VISITED', ?, NULL, ?, ?)`,
      )
      .run(
        id,
        entity.source === 'master' ? entity.id : null,
        entity.name,
        entity.type,
        entity.segment,
        entity.region,
        dto.visitDate,
        salesId,
        now,
        now,
      );
    return this.getById(id)!;
  }

  updateStatus(user: AuthUser, id: string, status: VisitStatus): Activity {
    const existing = this.getById(id);
    // Sales yang mencoba mengubah milik orang lain mendapat 404, agar keberadaan data lain tidak bocor.
    if (!existing || (user.role === 'SALES' && existing.sales.id !== user.id)) {
      throw new NotFoundException('Rencana kunjungan tidak ditemukan.');
    }
    const now = new Date().toISOString();
    this.database.db
      .prepare('UPDATE activities SET status = ?, visited_at = ?, updated_at = ? WHERE id = ?')
      .run(status, status === 'VISITED' ? (existing.visitedAt ?? now) : null, now, id);
    return this.getById(id)!;
  }

  private getById(id: string): Activity | undefined {
    const row = this.database.db.prepare(`${SELECT_ACTIVITY} WHERE a.id = ?`).get(id) as ActivityRow | undefined;
    return row ? toActivity(row) : undefined;
  }
}

function toActivity(r: ActivityRow): Activity {
  return {
    id: r.id,
    entityId: r.entity_id,
    entityName: r.entity_name.trim().replace(/\s+/g, ' '),
    entityType: r.entity_type,
    segment: r.segment,
    region: r.region,
    visitDate: r.visit_date,
    status: r.status,
    sales: { id: r.sales_id, name: r.sales_name },
    visitedAt: r.visited_at,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  };
}

function fieldError(field: string, message: string) {
  return new BadRequestException({ statusCode: 400, message, errors: { [field]: message } });
}
