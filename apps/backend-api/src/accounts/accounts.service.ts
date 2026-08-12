import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import type { CurrentUser } from '../common/current-user.decorator';

@Injectable()
export class AccountsService {
  constructor(private readonly prisma: PrismaService) {}

  async listForCustomer(user: CurrentUser) {
    if (!user.customerId) throw new ForbiddenException();
    return this.prisma.bankAccount.findMany({
      where: { customerId: user.customerId },
      orderBy: { createdAt: 'asc' }
    });
  }

  async getForCustomer(user: CurrentUser, id: string) {
    const account = await this.prisma.bankAccount.findUnique({ where: { id } });
    if (!account) throw new NotFoundException('Account not found');
    if (user.role === 'CUSTOMER' && account.customerId !== user.customerId) throw new ForbiddenException();
    return account;
  }

  async balance(user: CurrentUser, id: string) {
    const account = await this.getForCustomer(user, id);
    return { accountId: account.id, balance: account.balance, currency: account.currency };
  }
}
