import type { EnrichedTransactionFeatures, RuleAction, RuleSeverity, TriggeredRule } from '@smartbank/shared-types';
import { clampScore } from '@smartbank/shared-utils';

export type ConditionNode =
  | { all: ConditionNode[] }
  | { any: ConditionNode[] }
  | {
      fact: keyof EnrichedTransactionFeatures;
      operator:
        | 'equal'
        | 'notEqual'
        | 'greaterThan'
        | 'greaterThanOrEqual'
        | 'lessThan'
        | 'lessThanOrEqual'
        | 'in'
        | 'notIn'
        | 'contains';
      value: unknown;
    };

export interface FraudRuleDefinition {
  id: string;
  code: string;
  name: string;
  description: string;
  condition: ConditionNode;
  score: number;
  severity: RuleSeverity;
  action?: RuleAction;
  enabled: boolean;
  priority: number;
}

export interface RuleEvaluationResult {
  ruleScore: number;
  triggeredRules: TriggeredRule[];
}

function compare(actual: unknown, operator: string, expected: unknown): boolean {
  switch (operator) {
    case 'equal':
      return actual === expected;
    case 'notEqual':
      return actual !== expected;
    case 'greaterThan':
      return Number(actual) > Number(expected);
    case 'greaterThanOrEqual':
      return Number(actual) >= Number(expected);
    case 'lessThan':
      return Number(actual) < Number(expected);
    case 'lessThanOrEqual':
      return Number(actual) <= Number(expected);
    case 'in':
      return Array.isArray(expected) && expected.includes(actual);
    case 'notIn':
      return Array.isArray(expected) && !expected.includes(actual);
    case 'contains':
      return Array.isArray(actual) ? actual.includes(expected) : String(actual ?? '').includes(String(expected));
    default:
      return false;
  }
}

export function evaluateCondition(condition: ConditionNode, facts: EnrichedTransactionFeatures): boolean {
  if ('all' in condition) return condition.all.every((node) => evaluateCondition(node, facts));
  if ('any' in condition) return condition.any.some((node) => evaluateCondition(node, facts));
  return compare(facts[condition.fact], condition.operator, condition.value);
}

export function evaluateRules(rules: FraudRuleDefinition[], facts: EnrichedTransactionFeatures): RuleEvaluationResult {
  const triggeredRules = rules
    .filter((rule) => rule.enabled)
    .sort((a, b) => a.priority - b.priority)
    .filter((rule) => evaluateCondition(rule.condition, facts))
    .map((rule) => ({
      ruleId: rule.id,
      code: rule.code,
      name: rule.name,
      score: rule.score,
      severity: rule.severity,
      reason: rule.description,
      recommendedAction: rule.action
    }));

  const rawScore = triggeredRules.reduce((sum, rule) => sum + rule.score, 0);
  return { ruleScore: clampScore(rawScore), triggeredRules };
}

export const defaultFraudRules: FraudRuleDefinition[] = [
  {
    id: 'rule-new-device',
    code: 'NEW_DEVICE',
    name: 'Thiet bi moi',
    description: 'Thiet bi chua tung duoc su dung',
    condition: { fact: 'isNewDevice', operator: 'equal', value: true },
    score: 12,
    severity: 'MEDIUM',
    action: 'OTP',
    enabled: true,
    priority: 10
  },
  {
    id: 'rule-amount-5x',
    code: 'AMOUNT_5X_AVG',
    name: 'So tien lon hon trung binh 5 lan',
    description: 'So tien cao hon 5 lan muc trung binh cua khach hang',
    condition: { fact: 'amountRatio', operator: 'greaterThanOrEqual', value: 5 },
    score: 14,
    severity: 'MEDIUM',
    action: 'OTP',
    enabled: true,
    priority: 20
  },
  {
    id: 'rule-amount-10x',
    code: 'AMOUNT_10X_AVG',
    name: 'So tien lon hon trung binh 10 lan',
    description: 'So tien cao hon 10 lan muc trung binh cua khach hang',
    condition: { fact: 'amountRatio', operator: 'greaterThanOrEqual', value: 10 },
    score: 22,
    severity: 'HIGH',
    action: 'HOLD',
    enabled: true,
    priority: 30
  },
  {
    id: 'rule-velocity-5m',
    code: 'VELOCITY_5M',
    name: 'Tan suat giao dich cao',
    description: 'Co hon 5 giao dich trong 5 phut',
    condition: { fact: 'transactionsLast5Minutes', operator: 'greaterThan', value: 5 },
    score: 18,
    severity: 'HIGH',
    action: 'HOLD',
    enabled: true,
    priority: 40
  },
  {
    id: 'rule-total-24h',
    code: 'DAILY_AMOUNT_LIMIT',
    name: 'Tong tien 24 gio vuot nguong',
    description: 'Tong gia tri giao dich 24 gio vuot nguong demo',
    condition: { fact: 'totalAmountLast24HoursMinor', operator: 'greaterThan', value: 120000000 },
    score: 16,
    severity: 'HIGH',
    action: 'HOLD',
    enabled: true,
    priority: 50
  },
  {
    id: 'rule-blacklist',
    code: 'RECEIVER_BLACKLIST',
    name: 'Nguoi nhan trong blacklist',
    description: 'Tai khoan nhan thuoc danh sach den',
    condition: { fact: 'isReceiverBlacklisted', operator: 'equal', value: true },
    score: 100,
    severity: 'CRITICAL',
    action: 'BLOCK',
    enabled: true,
    priority: 1
  },
  {
    id: 'rule-watchlist',
    code: 'RECEIVER_WATCHLIST',
    name: 'Nguoi nhan trong watchlist',
    description: 'Tai khoan nhan thuoc danh sach theo doi',
    condition: { fact: 'isReceiverWatchlisted', operator: 'equal', value: true },
    score: 20,
    severity: 'HIGH',
    action: 'HOLD',
    enabled: true,
    priority: 60
  },
  {
    id: 'rule-unusual-time',
    code: 'UNUSUAL_TIME',
    name: 'Thoi gian bat thuong',
    description: 'Giao dich vao khung gio it gap voi khach hang',
    condition: { fact: 'isUnusualTime', operator: 'equal', value: true },
    score: 10,
    severity: 'MEDIUM',
    action: 'OTP',
    enabled: true,
    priority: 70
  },
  {
    id: 'rule-impossible-distance',
    code: 'IMPOSSIBLE_DISTANCE',
    name: 'Khoang cach vi tri bat kha thi',
    description: 'Vi tri giao dich cach xa bat thuong so voi lan gan nhat',
    condition: { fact: 'distanceFromLastLocationKm', operator: 'greaterThan', value: 500 },
    score: 24,
    severity: 'HIGH',
    action: 'HOLD',
    enabled: true,
    priority: 80
  },
  {
    id: 'rule-failed-login',
    code: 'FAILED_LOGIN_SPIKE',
    name: 'Nhieu lan dang nhap that bai',
    description: 'Co nhieu lan dang nhap that bai trong 1 gio',
    condition: { fact: 'failedLoginCountLast1Hour', operator: 'greaterThanOrEqual', value: 3 },
    score: 18,
    severity: 'HIGH',
    action: 'HOLD',
    enabled: true,
    priority: 90
  },
  {
    id: 'rule-new-beneficiary-large',
    code: 'NEW_BENEFICIARY_LARGE_AMOUNT',
    name: 'Nguoi nhan moi va so tien lon',
    description: 'Nguoi nhan moi ket hop voi so tien lon',
    condition: {
      all: [
        { fact: 'isNewBeneficiary', operator: 'equal', value: true },
        { fact: 'amountMinor', operator: 'greaterThanOrEqual', value: 50000000 }
      ]
    },
    score: 20,
    severity: 'HIGH',
    action: 'HOLD',
    enabled: true,
    priority: 100
  },
  {
    id: 'rule-device-many-customers',
    code: 'DEVICE_MANY_CUSTOMERS',
    name: 'Mot thiet bi truy cap nhieu khach hang',
    description: 'Thiet bi co lien ket voi nhieu khach hang trong thoi gian ngan',
    condition: { fact: 'deviceCustomerCountLast1Hour', operator: 'greaterThanOrEqual', value: 3 },
    score: 18,
    severity: 'HIGH',
    action: 'HOLD',
    enabled: true,
    priority: 110
  }
];
