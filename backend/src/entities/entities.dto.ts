import { IsIn, IsOptional, IsString, MaxLength } from 'class-validator';
import { Segment, SEGMENTS } from '../common/types';

export class EntityQueryDto {
  @IsOptional()
  @IsIn(SEGMENTS, { message: 'Segmen harus B2G atau B2B.' })
  segment?: Segment;

  @IsOptional()
  @IsString()
  @MaxLength(100, { message: 'Kata kunci pencarian maksimal 100 karakter.' })
  search?: string;
}
