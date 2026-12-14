import { BadRequestException, ValidationError, ValidationPipe } from '@nestjs/common';

/**
 * ValidationPipe global:
 * - whitelist + forbidNonWhitelisted → field/parameter tak dikenal ditolak (tidak diam-diam diabaikan).
 * - Error dibentuk menjadi { message, errors: { field: pesan } } agar frontend bisa menampilkan
 *   pesan per-field yang mudah dipahami.
 */
export function createValidationPipe() {
  return new ValidationPipe({
    whitelist: true,
    forbidNonWhitelisted: true,
    transform: true,
    exceptionFactory: (errors: ValidationError[]) => {
      const fieldErrors: Record<string, string> = {};
      for (const err of errors) {
        const messages = Object.values(err.constraints ?? {});
        if (err.constraints?.whitelistValidation) {
          fieldErrors[err.property] = `Parameter "${err.property}" tidak dikenali.`;
        } else if (messages.length) {
          fieldErrors[err.property] = messages[messages.length - 1];
        }
      }
      return new BadRequestException({
        statusCode: 400,
        message: 'Data yang dikirim belum valid. Periksa kembali isian Anda.',
        errors: fieldErrors,
      });
    },
  });
}
