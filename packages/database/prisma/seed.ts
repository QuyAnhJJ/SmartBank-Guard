import { Prisma, PrismaClient, UserRole, ListEntryType, TransactionStatus, RiskLevel, FraudCaseStatus } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { defaultFraudRules } from '@smartbank/fraud-rules';

const prisma = new PrismaClient();
const passwordHash = await bcrypt.hash('Password123!', 10);

async function main() {
  await prisma.auditLog.deleteMany();
  await prisma.fraudCaseNote.deleteMany();
  await prisma.fraudCase.deleteMany();
  await prisma.fraudAlert.deleteMany();
  await prisma.modelPrediction.deleteMany();
  await prisma.transactionRiskResult.deleteMany();
  await prisma.fraudRuleEvaluation.deleteMany();
  await prisma.otpRequest.deleteMany();
  await prisma.ledgerEntry.deleteMany();
  await prisma.ledgerTransaction.deleteMany();
  await prisma.transaction.deleteMany();
  await prisma.beneficiary.deleteMany();
  await prisma.customerBehaviorProfile.deleteMany();
  await prisma.device.deleteMany();
  await prisma.loginSession.deleteMany();
  await prisma.bankAccount.deleteMany();
  await prisma.customerProfile.deleteMany();
  await prisma.employeeProfile.deleteMany();
  await prisma.user.deleteMany();
  await prisma.watchlistEntry.deleteMany();
  await prisma.blacklistEntry.deleteMany();
  await prisma.fraudRule.deleteMany();

  const [customer1User, customer2User, analystUser, adminUser] = await Promise.all([
    prisma.user.create({
      data: { email: 'customer1@smartbank.local', passwordHash, role: UserRole.CUSTOMER, displayName: 'Nguyen An' }
    }),
    prisma.user.create({
      data: { email: 'customer2@smartbank.local', passwordHash, role: UserRole.CUSTOMER, displayName: 'Tran Binh' }
    }),
    prisma.user.create({
      data: { email: 'analyst@smartbank.local', passwordHash, role: UserRole.FRAUD_ANALYST, displayName: 'Fraud Analyst' }
    }),
    prisma.user.create({
      data: { email: 'admin@smartbank.local', passwordHash, role: UserRole.ADMIN, displayName: 'System Admin' }
    })
  ]);

  const [customer1, customer2] = await Promise.all([
    prisma.customerProfile.create({ data: { userId: customer1User.id, customerNumber: 'CUS-001', riskScore: 18 } }),
    prisma.customerProfile.create({ data: { userId: customer2User.id, customerNumber: 'CUS-002', riskScore: 11 } }),
    prisma.employeeProfile.create({ data: { userId: analystUser.id, employeeNo: 'EMP-001', title: 'Fraud Analyst' } }),
    prisma.employeeProfile.create({ data: { userId: adminUser.id, employeeNo: 'EMP-002', title: 'Administrator' } })
  ]);

  const [mainAccount, savingsAccount, receiverAccount, payrollAccount] = await Promise.all([
    prisma.bankAccount.create({
      data: { customerId: customer1.id, accountNumber: '1000000001', accountName: 'SmartBank Payment', balance: 250000000 }
    }),
    prisma.bankAccount.create({
      data: { customerId: customer1.id, accountNumber: '1000000002', accountName: 'SmartBank Savings', balance: 500000000 }
    }),
    prisma.bankAccount.create({
      data: { customerId: customer2.id, accountNumber: '1000000201', accountName: 'Tran Binh Payment', balance: 70000000 }
    }),
    prisma.bankAccount.create({
      data: { customerId: customer2.id, accountNumber: '1000000202', accountName: 'Tran Binh Salary', balance: 150000000 }
    })
  ]);

  await Promise.all([
    prisma.bankAccount.create({
      data: { customerId: customer2.id, accountNumber: '1000000998', accountName: 'Watchlisted Receiver', balance: 1000000 }
    }),
    prisma.bankAccount.create({
      data: { customerId: customer2.id, accountNumber: '1000000999', accountName: 'Blacklisted Receiver', balance: 1000000 }
    }),
    prisma.watchlistEntry.create({
      data: { entryType: ListEntryType.ACCOUNT, value: '1000000998', reason: 'High-risk receiver in demo scenarios', riskScore: 75 }
    }),
    prisma.blacklistEntry.create({
      data: { entryType: ListEntryType.ACCOUNT, value: '1000000999', reason: 'Confirmed mule account in demo scenarios', riskScore: 100 }
    }),
    prisma.device.create({
      data: { userId: customer1User.id, deviceId: 'device-known-001', label: 'MacBook Pro', trusted: true }
    }),
    prisma.beneficiary.create({
      data: { customerId: customer1.id, accountId: receiverAccount.id, accountNumber: receiverAccount.accountNumber, nickname: 'Tran Binh', transactionCount: 24 }
    })
  ]);

  for (const rule of defaultFraudRules) {
    await prisma.fraudRule.create({
      data: {
        code: rule.code,
        name: rule.name,
        description: rule.description,
        condition: rule.condition as unknown as Prisma.InputJsonValue,
        score: rule.score,
        severity: rule.severity,
        action: rule.action ?? 'NONE',
        enabled: rule.enabled,
        priority: rule.priority
      }
    });
  }

  await prisma.customerBehaviorProfile.create({
    data: {
      customerId: customer1.id,
      averageTransactionAmount: 4000000,
      medianTransactionAmount: 3000000,
      standardDeviationAmount: 2500000,
      averageDailyTransactionCount: 3,
      typicalStartHour: 8,
      typicalEndHour: 22,
      commonDeviceIds: ['device-known-001'],
      commonBeneficiaryIds: [receiverAccount.accountNumber],
      commonCities: ['Ho Chi Minh City', 'Ha Noi']
    }
  });

  for (let i = 0; i < 100; i += 1) {
    const amount = i % 17 === 0 ? 25000000 : 1000000 + (i % 9) * 500000;
    const createdAt = new Date(Date.now() - (100 - i) * 60 * 60 * 1000);
    await prisma.transaction.create({
      data: {
        transactionCode: `TXN-HIST-${String(i + 1).padStart(4, '0')}`,
        customerId: customer1.id,
        senderAccountId: i % 2 === 0 ? mainAccount.id : savingsAccount.id,
        receiverAccountId: receiverAccount.id,
        receiverAccountNumber: receiverAccount.accountNumber,
        amount,
        currency: 'VND',
        description: i % 17 === 0 ? 'Large historical transfer' : 'Historical transfer',
        channel: 'WEB',
        status: TransactionStatus.COMPLETED,
        idempotencyKey: `seed-${i}`,
        deviceId: 'device-known-001',
        ipAddress: '203.0.113.20',
        country: 'VN',
        city: i % 11 === 0 ? 'Ha Noi' : 'Ho Chi Minh City',
        createdAt,
        updatedAt: createdAt,
        completedAt: createdAt
      }
    });
  }

  const suspicious = await prisma.transaction.create({
    data: {
      transactionCode: 'TXN-DEMO-HOLD-0001',
      customerId: customer1.id,
      senderAccountId: mainAccount.id,
      receiverAccountId: payrollAccount.id,
      receiverAccountNumber: payrollAccount.accountNumber,
      amount: 80000000,
      description: 'Suspicious demo transfer',
      status: TransactionStatus.UNDER_REVIEW,
      idempotencyKey: 'seed-hold',
      deviceId: 'device-new-001',
      city: 'Da Nang'
    }
  });

  const alert = await prisma.fraudAlert.create({
    data: {
      transactionId: suspicious.id,
      customerId: customer1.id,
      title: 'High-risk transfer under review',
      description: 'Large amount from a new device to a new beneficiary.',
      riskLevel: RiskLevel.HIGH
    }
  });

  await prisma.fraudCase.createMany({
    data: [
      { alertId: alert.id, customerId: customer1.id, title: 'Investigate high value transfer', summary: 'Demo case for analyst workflow.', status: FraudCaseStatus.INVESTIGATING },
      { customerId: customer1.id, title: 'Resolved false positive sample', summary: 'Historical case for reports.', status: FraudCaseStatus.FALSE_POSITIVE }
    ]
  });

  await prisma.auditLog.create({
    data: {
      actorUserId: adminUser.id,
      action: 'SEED_DATABASE',
      entityType: 'System',
      entityId: 'seed',
      metadata: { accounts: ['customer1@smartbank.local', 'analyst@smartbank.local', 'admin@smartbank.local'] }
    }
  });
}

main()
  .then(async () => prisma.$disconnect())
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
