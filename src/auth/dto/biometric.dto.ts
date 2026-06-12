import { IsString } from 'class-validator';

export class BiometricRegisterDto {
  @IsString()
  token: string;
}

export class BiometricLoginDto {
  @IsString()
  token: string;
}
