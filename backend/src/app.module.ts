import { Controller, Get, Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ActivitiesModule } from './activities/activities.module';
import { Public } from './auth/auth.decorators';
import { AuthModule } from './auth/auth.module';
import { DatabaseModule } from './database/database.module';
import { EntitiesModule } from './entities/entities.module';
import { UsersController } from './users/users.controller';

@Controller('health')
class HealthController {
  @Public()
  @Get()
  health() {
    return { status: 'ok' };
  }
}

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, envFilePath: ['.env'] }),
    DatabaseModule,
    AuthModule,
    EntitiesModule,
    ActivitiesModule,
  ],
  controllers: [HealthController, UsersController],
})
export class AppModule {}
