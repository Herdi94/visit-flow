import 'dotenv/config';
import 'reflect-metadata';
import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { configureApp } from './bootstrap';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  configureApp(app, process.env.FRONTEND_ORIGIN);
  const port = Number(process.env.PORT ?? 4000);
  await app.listen(port);
  Logger.log(`Visit Flow API berjalan di http://localhost:${port}/api`, 'Bootstrap');
}
bootstrap();
