import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class LoginDto {
  @IsString({ message: 'Username wajib diisi.' })
  @IsNotEmpty({ message: 'Username wajib diisi.' })
  @MaxLength(50, { message: 'Username terlalu panjang.' })
  username: string;

  @IsString({ message: 'Password wajib diisi.' })
  @IsNotEmpty({ message: 'Password wajib diisi.' })
  @MaxLength(100, { message: 'Password terlalu panjang.' })
  password: string;
}
