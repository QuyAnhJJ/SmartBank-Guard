import { describe, expect, it } from 'vitest';
import { defaultFraudRules, evaluateRules } from './index';
import type { EnrichedTransactionFeatures } from '@smartbank/shared-types';

const baseFacts: EnrichedTransactionFeatures = {
  amountMinor: 2000000,
  averageTransactionAmountMinor: 2000000,
  amountRatio: 1,
  transactionsLast1Minute: 0,
  transactionsLast5Minutes: 0,
  transactionsLast1Hour: 0,
  totalAmountLast24HoursMinor: 0,
  isNewDevice: false,
  deviceAgeDays: 400,
  failedLoginCountLast1Hour: 0,
  isNewBeneficiary: false,
  beneficiaryTransactionCount: 5,
  isReceiverBlacklisted: false,
  isReceiverWatchlisted: false,
  receiverRiskScore: 0,
  isUnusualTime: false,
  distanceFromLastLocationKm: 0,
  timeSinceLastTransactionSeconds: 3600,
  accountAgeDays: 600,
  customerPreviousAlertCount: 0,
  deviceCustomerCountLast1Hour: 1
};

describe('rule engine', () => {
  it('blocks blacklisted receiver', () => {
    const result = evaluateRules(defaultFraudRules, { ...baseFacts, isReceiverBlacklisted: true });
    expect(result.ruleScore).toBe(100);
    expect(result.triggeredRules.some((rule) => rule.code === 'RECEIVER_BLACKLIST')).toBe(true);
  });

  it('does not trigger rules for a normal transfer', () => {
    const result = evaluateRules(defaultFraudRules, baseFacts);
    expect(result.ruleScore).toBe(0);
    expect(result.triggeredRules).toHaveLength(0);
  });
});
