import { Controller, Get, Param, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AuthGuard } from '@nestjs/passport';
import { Roles } from '../common/roles.decorator';
import { RolesGuard } from '../common/roles.guard';
import { PrismaService } from '../prisma/prisma.service';

@ApiBearerAuth()
@ApiTags('Customers')
@UseGuards(AuthGuard('jwt'), RolesGuard)
@Roles('FRAUD_ANALYST', 'ADMIN')
@Controller('customers')
export class CustomersController {
  constructor(private readonly prisma: PrismaService) {}

  @Get(':id')
  get(@Param('id') id: string) {
    return this.prisma.customerProfile.findUnique({
      where: { id },
      include: { user: true, accounts: true, profile: true, alerts: { orderBy: { createdAt: 'desc' }, take: 20 } }
    });
  }
}
