import { describe, expect, it } from 'vitest';

function decision(score: number, hardBlock = false) {
  if (hardBlock) return 'BLOCK';
  if (score <= 29) return 'APPROVE';
  if (score <= 59) return 'REQUIRE_OTP';
  if (score <= 79) return 'HOLD';
  return 'BLOCK';
}

describe('decision thresholds', () => {
  it('maps scores to decisions', () => {
    expect(decision(12)).toBe('APPROVE');
    expect(decision(40)).toBe('REQUIRE_OTP');
    expect(decision(70)).toBe('HOLD');
    expect(decision(90)).toBe('BLOCK');
  });

  it('hard-block overrides score', () => {
    expect(decision(12, true)).toBe('BLOCK');
  });
});
