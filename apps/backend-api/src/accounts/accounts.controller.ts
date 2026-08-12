import { Controller, Get, Param, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AuthGuard } from '@nestjs/passport';
import { CurrentUser, type CurrentUser as CurrentUserPayload } from '../common/current-user.decorator';
import { AccountsService } from './accounts.service';

@ApiBearerAuth()
@ApiTags('Accounts')
@UseGuards(AuthGuard('jwt'))
@Controller('accounts')
export class AccountsController {
  constructor(private readonly accounts: AccountsService) {}

  @Get()
  list(@CurrentUser() user: CurrentUserPayload) {
    return this.accounts.listForCustomer(user);
  }

  @Get(':id')
  get(@CurrentUser() user: CurrentUserPayload, @Param('id') id: string) {
    return this.accounts.getForCustomer(user, id);
  }

  @Get(':id/balance')
  balance(@CurrentUser() user: CurrentUserPayload, @Param('id') id: string) {
    return this.accounts.balance(user, id);
  }
}
