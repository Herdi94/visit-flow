import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post, Query } from '@nestjs/common';
import { CurrentUser } from '../auth/auth.decorators';
import { AuthUser } from '../common/types';
import { ActivityQueryDto, CreateActivityDto, UpdateActivityStatusDto } from './activities.dto';
import { ActivitiesService } from './activities.service';

@Controller('activities')
export class ActivitiesController {
  constructor(private readonly activities: ActivitiesService) {}

  /** GET /api/activities?segment=B2G&status=VISITED&from=2026-03-01&to=2026-03-31&search=melati */
  @Get()
  list(@CurrentUser() user: AuthUser, @Query() query: ActivityQueryDto) {
    return this.activities.list(user, query);
  }

  /** POST /api/activities { entityId, segment, visitDate, salesId? } */
  @Post()
  create(@CurrentUser() user: AuthUser, @Body() dto: CreateActivityDto) {
    return { data: this.activities.create(user, dto) };
  }

  /** PATCH /api/activities/:id { status } */
  @Patch(':id')
  updateStatus(
    @CurrentUser() user: AuthUser,
    @Param('id', new ParseUUIDPipe({ errorHttpStatusCode: 404 })) id: string,
    @Body() dto: UpdateActivityStatusDto,
  ) {
    return { data: this.activities.updateStatus(user, id, dto.status) };
  }
}
