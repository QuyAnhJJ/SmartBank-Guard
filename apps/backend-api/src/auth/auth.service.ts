import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import bcrypt from 'bcryptjs';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService
  ) {}

  async login(email: string, password: string, deviceId: string) {
    const user = await this.prisma.user.findUnique({
      where: { email },
      include: { customerProfile: true }
    });
    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      throw new UnauthorizedException('Invalid email or password');
    }
    const payload = { sub: user.id, email: user.email, role: user.role, customerId: user.customerProfile?.id };
    const accessToken = await this.jwt.signAsync(payload);
    await this.prisma.device.upsert({
      where: { userId_deviceId: { userId: user.id, deviceId } },
      update: { lastSeenAt: new Date() },
      create: { userId: user.id, deviceId, label: deviceId, trusted: deviceId.includes('known') }
    });
    await this.prisma.auditLog.create({
      data: { actorUserId: user.id, action: 'LOGIN', entityType: 'User', entityId: user.id }
    });
    return { accessToken, user: { id: user.id, email: user.email, role: user.role, displayName: user.displayName, customerId: user.customerProfile?.id } };
  }
}
