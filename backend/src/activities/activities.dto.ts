import { Transform } from 'class-transformer';
import { IsIn, IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';
import { IsDateOnly } from '../common/date-only';
import { Segment, SEGMENTS, VISIT_STATUSES, VisitStatus } from '../common/types';

const trim = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);
/** Parameter query kosong ("?segment=") diperlakukan sama dengan tidak dikirim. */
const emptyToUndefined = ({ value }: { value: unknown }) =>
  typeof value === 'string' && value.trim() === '' ? undefined : typeof value === 'string' ? value.trim() : value;

export class ActivityQueryDto {
  @IsOptional()
  @Transform(emptyToUndefined)
  @IsIn(SEGMENTS, { message: 'Segmen harus B2G atau B2B.' })
  segment?: Segment;

  @IsOptional()
  @Transform(emptyToUndefined)
  @IsIn(VISIT_STATUSES, { message: 'Status harus VISITED atau NOT_VISITED.' })
  status?: VisitStatus;

  @IsOptional()
  @Transform(emptyToUndefined)
  @IsDateOnly({ message: 'Tanggal mulai harus berformat YYYY-MM-DD dan tanggal yang valid.' })
  from?: string;

  @IsOptional()
  @Transform(emptyToUndefined)
  @IsDateOnly({ message: 'Tanggal akhir harus berformat YYYY-MM-DD dan tanggal yang valid.' })
  to?: string;

  @IsOptional()
  @Transform(emptyToUndefined)
  @IsString()
  @MaxLength(100, { message: 'Kata kunci pencarian maksimal 100 karakter.' })
  search?: string;

  /** Hanya untuk ADMIN: filter berdasarkan sales. */
  @IsOptional()
  @Transform(emptyToUndefined)
  @IsString()
  @MaxLength(50)
  salesId?: string;
}

export class CreateActivityDto {
  @Transform(trim)
  @IsString({ message: 'Entitas wajib dipilih.' })
  @IsNotEmpty({ message: 'Entitas wajib dipilih.' })
  @MaxLength(50)
  entityId: string;

  @IsIn(SEGMENTS, { message: 'Segmen wajib dipilih (B2G atau B2B).' })
  segment: Segment;

  @IsDateOnly({ message: 'Tanggal kunjungan wajib diisi dengan format YYYY-MM-DD yang valid.' })
  visitDate: string;

  /** Wajib untuk ADMIN (menugaskan sales). Untuk SALES diabaikan & otomatis diisi dirinya sendiri. */
  @IsOptional()
  @Transform(emptyToUndefined)
  @IsString()
  @MaxLength(50)
  salesId?: string;
}

export class UpdateActivityStatusDto {
  @IsIn(VISIT_STATUSES, { message: 'Status harus VISITED atau NOT_VISITED.' })
  status: VisitStatus;
}
