import { Body, Controller, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AuthGuard } from '@nestjs/passport';
import { IsString } from 'class-validator';
import { CurrentUser, type CurrentUser as CurrentUserPayload } from '../common/current-user.decorator';
import { Roles } from '../common/roles.decorator';
import { RolesGuard } from '../common/roles.guard';
import { AlertsService } from './alerts.service';

class StatusDto {
  @IsString()
  status!: string;
}

@ApiBearerAuth()
@ApiTags('Fraud alerts')
@UseGuards(AuthGuard('jwt'), RolesGuard)
@Roles('FRAUD_ANALYST', 'ADMIN')
@Controller('fraud-alerts')
export class AlertsController {
  constructor(private readonly alerts: AlertsService) {}

  @Get()
  list() {
    return this.alerts.list();
  }

  @Get(':id')
  get(@Param('id') id: string) {
    return this.alerts.get(id);
  }

  @Patch(':id/status')
  status(@CurrentUser() user: CurrentUserPayload, @Param('id') id: string, @Body() dto: StatusDto) {
    return this.alerts.updateStatus(user, id, dto.status);
  }

  @Post(':id/approve')
  approve(@CurrentUser() user: CurrentUserPayload, @Param('id') id: string) {
    return this.alerts.approve(user, id);
  }

  @Post(':id/block')
  block(@CurrentUser() user: CurrentUserPayload, @Param('id') id: string) {
    return this.alerts.block(user, id);
  }

  @Post(':id/mark-fraud')
  markFraud(@CurrentUser() user: CurrentUserPayload, @Param('id') id: string) {
    return this.alerts.mark(user, id, 'MARK_FRAUD');
  }

  @Post(':id/mark-false-positive')
  markFalsePositive(@CurrentUser() user: CurrentUserPayload, @Param('id') id: string) {
    return this.alerts.mark(user, id, 'MARK_FALSE_POSITIVE');
  }
}
