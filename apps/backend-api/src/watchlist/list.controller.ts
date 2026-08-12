import { Body, Controller, Delete, Get, Param, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AuthGuard } from '@nestjs/passport';
import { Roles } from '../common/roles.decorator';
import { RolesGuard } from '../common/roles.guard';
import { PrismaService } from '../prisma/prisma.service';

@ApiBearerAuth()
@ApiTags('Watchlist and blacklist')
@UseGuards(AuthGuard('jwt'), RolesGuard)
@Roles('ADMIN')
@Controller()
export class ListController {
  constructor(private readonly prisma: PrismaService) {}

  @Get('watchlist')
  watchlist() {
    return this.prisma.watchlistEntry.findMany({ where: { deletedAt: null }, orderBy: { createdAt: 'desc' } });
  }

  @Post('watchlist')
  addWatch(@Body() dto: Record<string, string | number>) {
    return this.prisma.watchlistEntry.create({ data: dto as never });
  }

  @Delete('watchlist/:id')
  deleteWatch(@Param('id') id: string) {
    return this.prisma.watchlistEntry.update({ where: { id }, data: { deletedAt: new Date() } });
  }

  @Get('blacklist')
  blacklist() {
    return this.prisma.blacklistEntry.findMany({ where: { deletedAt: null }, orderBy: { createdAt: 'desc' } });
  }

  @Post('blacklist')
  addBlack(@Body() dto: Record<string, string | number>) {
    return this.prisma.blacklistEntry.create({ data: dto as never });
  }

  @Delete('blacklist/:id')
  deleteBlack(@Param('id') id: string) {
    return this.prisma.blacklistEntry.update({ where: { id }, data: { deletedAt: new Date() } });
  }
}
