import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AuthGuard } from '@nestjs/passport';
import { CurrentUser, type CurrentUser as CurrentUserPayload } from '../common/current-user.decorator';
import { TransactionsService } from './transactions.service';
import { CreateTransactionDto, VerifyOtpDto } from './dto';

@ApiBearerAuth()
@ApiTags('Transactions')
@UseGuards(AuthGuard('jwt'))
@Controller('transactions')
export class TransactionsController {
  constructor(private readonly transactions: TransactionsService) {}

  @Post()
  create(@CurrentUser() user: CurrentUserPayload, @Body() dto: CreateTransactionDto) {
    return this.transactions.create(user, dto);
  }

  @Get()
  list(@CurrentUser() user: CurrentUserPayload) {
    return this.transactions.list(user);
  }

  @Get(':id')
  get(@CurrentUser() user: CurrentUserPayload, @Param('id') id: string) {
    return this.transactions.get(user, id);
  }

  @Post(':id/verify-otp')
  verifyOtp(@CurrentUser() user: CurrentUserPayload, @Param('id') id: string, @Body() dto: VerifyOtpDto) {
    return this.transactions.verifyOtp(user, id, dto.otp);
  }

  @Post(':id/cancel')
  cancel(@CurrentUser() user: CurrentUserPayload, @Param('id') id: string) {
    return this.transactions.cancel(user, id);
  }
}
