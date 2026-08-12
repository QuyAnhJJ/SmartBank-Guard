import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { ThrottlerModule } from '@nestjs/throttler';
import { AccountsModule } from './accounts/accounts.module';
import { AlertsModule } from './alerts/alerts.module';
import { AuditModule } from './audit/audit.module';
import { AuthModule } from './auth/auth.module';
import { CasesModule } from './cases/cases.module';
import { FraudModule } from './fraud/fraud.module';
import { HealthModule } from './health/health.module';
import { NotificationsModule } from './notifications/notifications.module';
import { PrismaModule } from './prisma/prisma.module';
import { RealtimeModule } from './realtime/realtime.module';
import { ReportsModule } from './reports/reports.module';
import { RulesModule } from './rules/rules.module';
import { TransactionsModule } from './transactions/transactions.module';
import { UsersModule } from './users/users.module';
import { ListModule } from './watchlist/list.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    JwtModule.register({ global: true, secret: process.env.JWT_ACCESS_SECRET ?? 'dev-access-secret-change-me', signOptions: { expiresIn: '15m' } }),
    ThrottlerModule.forRoot([{ ttl: 60000, limit: 120 }]),
    PrismaModule,
    RealtimeModule,
    AuthModule,
    UsersModule,
    AccountsModule,
    FraudModule,
    TransactionsModule,
    AlertsModule,
    CasesModule,
    RulesModule,
    ListModule,
    NotificationsModule,
    ReportsModule,
    AuditModule,
    HealthModule
  ]
})
export class AppModule {}
