import { Controller, Get, Query } from '@nestjs/common';
import { EntityQueryDto } from './entities.dto';
import { EntitiesService } from './entities.service';

@Controller('entities')
export class EntitiesController {
  constructor(private readonly entities: EntitiesService) {}

  /** GET /api/entities?segment=B2G&search=melati */
  @Get()
  list(@Query() query: EntityQueryDto) {
    return this.entities.findOptions(query);
  }
}
