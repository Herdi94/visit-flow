import { Controller, Get } from '@nestjs/common';
import { Roles } from '../auth/auth.decorators';
import { DatabaseService } from '../database/database.service';

@Controller('users')
export class UsersController {
  constructor(private readonly database: DatabaseService) {}

  /** GET /api/users/sales — daftar sales untuk filter & penugasan (khusus ADMIN). */
  @Get('sales')
  @Roles('ADMIN')
  listSales() {
    const data = this.database.db
      .prepare("SELECT id, name FROM users WHERE role = 'SALES' ORDER BY name")
      .all();
    return { data };
  }
}
