import { Injectable } from '@nestjs/common';
import { entityKey, historyEntityId, normalizeName } from '../common/entity-key';
import { likeContains } from '../common/sql';
import { EntityOption, Segment } from '../common/types';
import { DatabaseService } from '../database/database.service';

interface EntityQuery {
  segment?: Segment;
  search?: string;
}

interface HistoryRow {
  entity_name: string;
  entity_type: string;
  segment: Segment;
  region: string;
}

const LIMIT = 50;

@Injectable()
export class EntitiesService {
  constructor(private readonly database: DatabaseService) {}

  /**
   * Pilihan entitas untuk form "Tambah rencana".
   * 1. Cari di master data.
   * 2. Bila master tidak punya pilihan yang relevan (hasil kosong), pakai entitas dari riwayat kunjungan.
   * Hasil selalu bebas duplikat (kunci = nama ternormalisasi + jenis). Nama serupa dibedakan lewat jenis.
   */
  findOptions(query: EntityQuery): { data: EntityOption[]; source: 'master' | 'history' | 'none' } {
    const master = this.findMaster(query);
    if (master.length > 0) {
      return { data: withLabels(master), source: 'master' };
    }
    const history = this.findHistory(query);
    return { data: withLabels(history), source: history.length ? 'history' : 'none' };
  }

  /** Mencari entitas berdasarkan id master ("ent-…") atau id riwayat ("hist-…"). */
  resolve(id: string): Omit<EntityOption, 'label'> | undefined {
    if (id.startsWith('hist-')) {
      return this.allHistory().find((e) => e.id === id);
    }
    const row = this.database.db
      .prepare('SELECT id, name, type, segment, region FROM entities WHERE id = ?')
      .get(id) as Omit<EntityOption, 'label' | 'source'> | undefined;
    return row ? { ...row, source: 'master' } : undefined;
  }

  private findMaster({ segment, search }: EntityQuery): Omit<EntityOption, 'label'>[] {
    const where: string[] = [];
    const params: unknown[] = [];
    if (segment) {
      where.push('segment = ?');
      params.push(segment);
    }
    if (search?.trim()) {
      where.push("name LIKE ? ESCAPE '\\'");
      params.push(likeContains(search.trim()));
    }
    const rows = this.database.db
      .prepare(
        `SELECT id, name, type, segment, region FROM entities
         ${where.length ? 'WHERE ' + where.join(' AND ') : ''}
         ORDER BY name COLLATE NOCASE, type LIMIT ${LIMIT}`,
      )
      .all(...params) as Omit<EntityOption, 'label' | 'source'>[];

    // Jaga-jaga bila master data sendiri berisi duplikat (nama+jenis sama).
    const seen = new Set<string>();
    return rows
      .filter((r) => {
        const k = entityKey(r.name, r.type);
        if (seen.has(k)) return false;
        seen.add(k);
        return true;
      })
      .map((r) => ({ ...r, source: 'master' as const }));
  }

  private findHistory({ segment, search }: EntityQuery): Omit<EntityOption, 'label'>[] {
    const term = search ? normalizeName(search) : '';
    return this.allHistory()
      .filter((e) => !segment || e.segment === segment)
      .filter((e) => !term || normalizeName(e.name).includes(term))
      .slice(0, LIMIT);
  }

  /**
   * Entitas unik dari riwayat kunjungan yang tidak ada di master.
   * Variasi penulisan ("Puskesmas  Anggrek" vs "puskesmas anggrek") digabung menjadi satu.
   */
  private allHistory(): Omit<EntityOption, 'label'>[] {
    const masterKeys = new Set(
      (this.database.db.prepare('SELECT name, type FROM entities').all() as { name: string; type: string }[]).map(
        (e) => entityKey(e.name, e.type),
      ),
    );
    const rows = this.database.db
      .prepare(
        `SELECT entity_name, entity_type, segment, region FROM activities
         ORDER BY visit_date ASC, created_at ASC`,
      )
      .all() as HistoryRow[];

    const byKey = new Map<string, Omit<EntityOption, 'label'>>();
    for (const r of rows) {
      const k = entityKey(r.entity_name, r.entity_type);
      if (masterKeys.has(k) || byKey.has(k)) continue;
      byKey.set(k, {
        id: historyEntityId(r.entity_name, r.entity_type),
        name: r.entity_name.trim().replace(/\s+/g, ' '),
        type: r.entity_type.trim(),
        segment: r.segment,
        region: r.region,
        source: 'history',
      });
    }
    return [...byKey.values()].sort((a, b) => a.name.localeCompare(b.name, 'id'));
  }
}

/** Menambahkan label; bila ada nama serupa dalam hasil, jenis entitas ditampilkan untuk membedakan. */
function withLabels(options: Omit<EntityOption, 'label'>[]): EntityOption[] {
  const nameCount = new Map<string, number>();
  for (const o of options) {
    const n = normalizeName(o.name);
    nameCount.set(n, (nameCount.get(n) ?? 0) + 1);
  }
  return options.map((o) => ({
    ...o,
    label: (nameCount.get(normalizeName(o.name)) ?? 0) > 1 ? `${o.name} (${o.type})` : o.name,
  }));
}
