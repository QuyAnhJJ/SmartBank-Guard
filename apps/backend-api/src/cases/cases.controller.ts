import { Body, Controller, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AuthGuard } from '@nestjs/passport';
import { IsOptional, IsString } from 'class-validator';
import { Roles } from '../common/roles.decorator';
import { RolesGuard } from '../common/roles.guard';
import { CurrentUser, type CurrentUser as CurrentUserPayload } from '../common/current-user.decorator';
import { PrismaService } from '../prisma/prisma.service';

class CaseDto {
  @IsString()
  customerId!: string;
  @IsString()
  title!: string;
  @IsString()
  summary!: string;
  @IsString()
  @IsOptional()
  alertId?: string;
}

class NoteDto {
  @IsString()
  body!: string;
}

@ApiBearerAuth()
@ApiTags('Fraud cases')
@UseGuards(AuthGuard('jwt'), RolesGuard)
@Roles('FRAUD_ANALYST', 'ADMIN')
@Controller('fraud-cases')
export class CasesController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  list() {
    return this.prisma.fraudCase.findMany({ include: { customer: { include: { user: true } }, alert: true }, orderBy: { createdAt: 'desc' } });
  }

  @Post()
  create(@CurrentUser() user: CurrentUserPayload, @Body() dto: CaseDto) {
    return this.prisma.fraudCase.create({ data: dto });
  }

  @Get(':id')
  get(@Param('id') id: string) {
    return this.prisma.fraudCase.findUnique({ where: { id }, include: { notes: true, alert: true, customer: { include: { user: true } } } });
  }

  @Post(':id/notes')
  note(@CurrentUser() user: CurrentUserPayload, @Param('id') id: string, @Body() dto: NoteDto) {
    return this.prisma.fraudCaseNote.create({ data: { fraudCaseId: id, authorId: user.sub, body: dto.body } });
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: Record<string, string>) {
    return this.prisma.fraudCase.update({ where: { id }, data: dto });
  }
}
