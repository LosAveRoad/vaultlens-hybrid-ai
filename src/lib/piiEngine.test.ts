import { describe, expect, it } from 'vitest';
import { FIELD_SCENARIOS } from '../data/scenarios';
import {
  assertZeroRawPiiLeak,
  findLeakedRawPii,
  redactTextLocally,
  rehydrateTextLocally,
  segmentTextForRehydration,
} from './piiEngine';

describe('Local Privacy Shield PII Engine', () => {
  it('strips all sensitive PII across every field scenario with 0 raw PII leaked', () => {
    for (const scenario of FIELD_SCENARIOS) {
      const result = redactTextLocally(scenario.content);
      expect(result.spans.length).toBeGreaterThanOrEqual(5);
      expect(result.verifiedZeroLeak).toBe(true);
      expect(result.rawBytesStripped).toBeGreaterThan(0);

      const rawValues = result.spans.map((s) => s.originalValue);
      expect(findLeakedRawPii(result.sanitizedText, rawValues)).toEqual([]);
      expect(() =>
        assertZeroRawPiiLeak(result.sanitizedText, rawValues),
      ).not.toThrow();
    }
  });

  it('specifically redacts patient name, SSN, MRN, phone, address, DOB, and email in Rural ER Triage', () => {
    const er = FIELD_SCENARIOS[0];
    const result = redactTextLocally(er.content);

    expect(result.sanitizedText).not.toContain('Elena Vasquez-Morales');
    expect(result.sanitizedText).not.toContain('412-88-9034');
    expect(result.sanitizedText).not.toContain('MRN-8842109');
    expect(result.sanitizedText).not.toContain('04/19/1962');
    expect(result.sanitizedText).not.toContain('(505) 555-0194');
    expect(result.sanitizedText).not.toContain('m.vasquez.nm@example.org');
    expect(result.sanitizedText).not.toContain('1482 Arroyo Seco Rd');
    expect(result.sanitizedText).toContain('Patient Name: [PERSON_1]');
    expect(result.sanitizedText).toContain('SSN: [SSN_1]');
    expect(result.sanitizedText).toContain('MRN: [MRN_1]');
    // Preserves critical medical clinical substance for triage
    expect(result.sanitizedText).toContain('ST-elevation in leads V2-V4');
    expect(result.sanitizedText).toContain('Warfarin 5mg daily');
  });

  it('merges extra Gemini Nano on-device PII detections without overlapping spans', () => {
    const raw =
      'Patient Name: Elena Vasquez-Morales spoke with Dr. Carlos Mendoza regarding clinic chart.';
    const result = redactTextLocally(raw, [
      { category: 'PERSON', value: 'Dr. Carlos Mendoza' },
    ]);

    expect(result.sanitizedText).not.toContain('Elena Vasquez-Morales');
    expect(result.sanitizedText).not.toContain('Dr. Carlos Mendoza');
    expect(
      result.spans.some(
        (s) =>
          s.originalValue === 'Dr. Carlos Mendoza' &&
          s.detector === 'ON_DEVICE_NANO',
      ),
    ).toBe(true);
  });

  it('throws PRIVACY_SHIELD_BLOCKED if raw PII survives in an outbound payload', () => {
    expect(() =>
      assertZeroRawPiiLeak(
        'Cloud prompt accidentally includes 412-88-9034 and Elena Vasquez-Morales',
        ['412-88-9034', 'Elena Vasquez-Morales'],
      ),
    ).toThrow(/PRIVACY_SHIELD_BLOCKED/);
  });

  it('re-hydrates anonymized cloud text locally in RAM without modifying source payload', () => {
    const er = FIELD_SCENARIOS[0];
    const result = redactTextLocally(er.content);
    const cloudAdvice =
      'Avoid empiric aspirin for [PERSON_1] given documented hypersensitivity; verify INR on arrival.';
    const rehydrated = rehydrateTextLocally(cloudAdvice, result.vaultMap);

    expect(rehydrated).toContain('Elena Vasquez-Morales');
    expect(rehydrated).not.toContain('[PERSON_1]');
    expect(cloudAdvice).toContain('[PERSON_1]');

    const segments = segmentTextForRehydration(cloudAdvice, result.vaultMap);
    expect(
      segments.some(
        (seg) =>
          seg.type === 'token' &&
          seg.token === '[PERSON_1]' &&
          seg.originalValue === 'Elena Vasquez-Morales',
      ),
    ).toBe(true);
  });
});
