export type UserRole = 'CUSTOMER' | 'FRAUD_ANALYST' | 'ADMIN';
export type TransactionStatus =
  | 'PENDING'
  | 'PROCESSING'
  | 'REQUIRE_OTP'
  | 'UNDER_REVIEW'
  | 'COMPLETED'
  | 'BLOCKED'
  | 'FAILED'
  | 'CANCELLED';
export type RiskLevel = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
export type RiskDecision = 'APPROVE' | 'REQUIRE_OTP' | 'HOLD' | 'BLOCK';
export type RuleSeverity = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
export type RuleAction = 'NONE' | 'OTP' | 'HOLD' | 'BLOCK';

export interface LocationPayload {
  country: string;
  city: string;
  latitude?: number;
  longitude?: number;
}

export interface EnrichedTransactionFeatures {
  amountMinor: number;
  averageTransactionAmountMinor: number;
  amountRatio: number;
  transactionsLast1Minute: number;
  transactionsLast5Minutes: number;
  transactionsLast1Hour: number;
  totalAmountLast24HoursMinor: number;
  isNewDevice: boolean;
  deviceAgeDays: number;
  failedLoginCountLast1Hour: number;
  isNewBeneficiary: boolean;
  beneficiaryTransactionCount: number;
  isReceiverBlacklisted: boolean;
  isReceiverWatchlisted: boolean;
  receiverRiskScore: number;
  isUnusualTime: boolean;
  distanceFromLastLocationKm: number;
  timeSinceLastTransactionSeconds: number;
  accountAgeDays: number;
  customerPreviousAlertCount: number;
  deviceCustomerCountLast1Hour: number;
}

export interface TriggeredRule {
  ruleId: string;
  code: string;
  name: string;
  score: number;
  severity: RuleSeverity;
  reason: string;
  recommendedAction?: RuleAction;
}

export interface FraudRiskResult {
  transactionId: string;
  ruleScore: number;
  behaviorScore: number;
  mlScore: number;
  finalRiskScore: number;
  riskLevel: RiskLevel;
  decision: RiskDecision;
  reasons: string[];
  triggeredRules: TriggeredRule[];
  modelVersion?: string;
  modelPrediction?: {
    fraudProbability: number;
    modelVersion: string;
    topFeatures: Array<{ feature: string; importance: number }>;
    latencyMs: number;
  };
  processingTimeMs: number;
}
