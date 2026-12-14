import { INestApplication } from '@nestjs/common';
import cookieParser from 'cookie-parser';
import { createValidationPipe } from './common/validation';

/** Konfigurasi bersama untuk server dan pengujian e2e. */
export function configureApp(app: INestApplication, frontendOrigin?: string) {
  app.setGlobalPrefix('api');
  app.use(cookieParser());
  app.useGlobalPipes(createValidationPipe());
  if (frontendOrigin) {
    app.enableCors({ origin: frontendOrigin, credentials: true });
  }
  return app;
}
