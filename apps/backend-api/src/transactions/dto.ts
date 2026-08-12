import { IsInt, IsObject, IsOptional, IsString, MaxLength, Min } from 'class-validator';

export class CreateTransactionDto {
  @IsString()
  senderAccountId!: string;

  @IsString()
  receiverAccountNumber!: string;

  @IsInt()
  @Min(1000)
  amountMinor!: number;

  @IsString()
  @MaxLength(140)
  description!: string;

  @IsString()
  idempotencyKey!: string;

  @IsString()
  @IsOptional()
  deviceId?: string;

  @IsString()
  @IsOptional()
  ipAddress?: string;

  @IsObject()
  @IsOptional()
  location?: { country: string; city: string; latitude?: number; longitude?: number };
}

export class VerifyOtpDto {
  @IsString()
  otp!: string;
}
