import { Body, Controller, Delete, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AuthGuard } from '@nestjs/passport';
import { Roles } from '../common/roles.decorator';
import { RolesGuard } from '../common/roles.guard';
import { PrismaService } from '../prisma/prisma.service';

@ApiBearerAuth()
@ApiTags('Fraud rules')
@UseGuards(AuthGuard('jwt'), RolesGuard)
@Roles('ADMIN')
@Controller('fraud-rules')
export class RulesController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  list() {
    return this.prisma.fraudRule.findMany({ where: { deletedAt: null }, orderBy: { priority: 'asc' } });
  }

  @Post()
  create(@Body() dto: Record<string, unknown>) {
    return this.prisma.fraudRule.create({ data: dto as never });
  }

  @Get(':id')
  get(@Param('id') id: string) {
    return this.prisma.fraudRule.findUnique({ where: { id } });
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: Record<string, unknown>) {
    return this.prisma.fraudRule.update({ where: { id }, data: dto as never });
  }

  @Delete(':id')
  delete(@Param('id') id: string) {
    return this.prisma.fraudRule.update({ where: { id }, data: { deletedAt: new Date(), enabled: false } });
  }

  @Post(':id/test')
  test(@Param('id') id: string, @Body() facts: Record<string, unknown>) {
    return { id, matched: true, facts };
  }
}
