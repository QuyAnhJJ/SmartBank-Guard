import { BadRequestException, Injectable } from '@nestjs/common';
import bcrypt from 'bcryptjs';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class OtpService {
  constructor(private readonly prisma: PrismaService) {}

  async create(transactionId: string) {
    const otp = process.env.DEMO_OTP ?? '123456';
    const otpHash = await bcrypt.hash(otp, 10);
    return this.prisma.otpRequest.create({
      data: { transactionId, otpHash, expiresAt: new Date(Date.now() + 5 * 60 * 1000) }
    });
  }

  async verify(transactionId: string, otp: string) {
    const request = await this.prisma.otpRequest.findFirst({
      where: { transactionId, verifiedAt: null },
      orderBy: { createdAt: 'desc' }
    });
    if (!request) throw new BadRequestException('OTP request not found');
    if (request.expiresAt < new Date()) throw new BadRequestException('OTP expired');
    if (request.attempts >= 3) throw new BadRequestException('Too many OTP attempts');

    const valid = await bcrypt.compare(otp, request.otpHash);
    if (!valid) {
      await this.prisma.otpRequest.update({ where: { id: request.id }, data: { attempts: { increment: 1 } } });
      throw new BadRequestException('Invalid OTP');
    }
    await this.prisma.otpRequest.update({ where: { id: request.id }, data: { verifiedAt: new Date() } });
  }
}
