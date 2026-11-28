import { afterEach, describe, expect, it, vi } from 'vitest';
import * as firebaseAi from 'firebase/ai';
import { FIELD_SCENARIOS } from '../data/scenarios';
import {
  detectChromeBuiltInAi,
  mapFirebaseInferenceSource,
  runAdaptiveHybridTriage,
  runPrivacyShieldOnlyOnDevice,
  runRedactedCloudEscalation,
  type FirebaseRuntimeHandles,
} from './hybridAi';

vi.mock('firebase/ai', async () => {
  const actual = await vi.importActual<typeof import('firebase/ai')>('firebase/ai');
  return {
    ...actual,
    getGenerativeModel: vi.fn(),
  };
});

describe('Firebase AI Logic Hybrid Router', () => {
  afterEach(() => {
    vi.clearAllMocks();
    delete window.LanguageModel;
    delete window.ai;
  });

  it('maps Firebase InferenceSource values accurately', () => {
    expect(mapFirebaseInferenceSource(firebaseAi.InferenceSource.ON_DEVICE)).toBe(
      'ON_DEVICE',
    );
    expect(mapFirebaseInferenceSource(firebaseAi.InferenceSource.IN_CLOUD)).toBe(
      'IN_CLOUD',
    );
  });

  it('uses Chrome Built-in AI (Gemini Nano) directly in ONLY_ON_DEVICE mode with 0 outbound bytes', async () => {
    const promptMock = vi
      .fn()
      .mockResolvedValueOnce(
        JSON.stringify({ entities: [{ category: 'PERSON', value: 'Marco Vasquez' }] }),
      )
      .mockResolvedValueOnce(
        JSON.stringify({
          priority: 'P1_CRITICAL',
          headline: 'Anterior STEMI with Warfarin INR 3.4',
          summary: '[PERSON_1] requires immediate air-evac PCI transfer.',
          redFlags: ['ST-elevation V2-V4', 'INR 3.4'],
          immediateActions: ['Hold aspirin', 'Activate cath lab'],
          escalationRecommended: true,
          escalationReason: 'Verify P2Y12 alternative',
        }),
      );

    window.LanguageModel = {
      availability: vi.fn().mockResolvedValue('available'),
      create: vi.fn().mockResolvedValue({
        prompt: promptMock,
        destroy: vi.fn(),
      }),
    };

    const probe = await detectChromeBuiltInAi();
    expect(probe.availability).toBe('AVAILABLE');

    const { redaction, assessment } = await runPrivacyShieldOnlyOnDevice({
      rawText: FIELD_SCENARIOS[0].content,
      domain: 'CLINICAL',
      runtime: null,
    });

    expect(redaction.verifiedZeroLeak).toBe(true);
    expect(assessment.inferenceSource).toBe('ON_DEVICE');
    expect(assessment.outboundBytes).toBe(0);
    expect(assessment.rawPiiBytesTransmitted).toBe(0);
    expect(assessment.priority).toBe('P1_CRITICAL');
    expect(assessment.sdkLabel).toContain('CHROME_BUILT_IN_AI');
  });

  it('invokes firebase/ai getGenerativeModel with InferenceMode.PREFER_ON_DEVICE and zero raw PII in prompt', async () => {
    const generateContentMock = vi.fn().mockResolvedValue({
      response: {
        inferenceSource: firebaseAi.InferenceSource.IN_CLOUD,
        text: () =>
          JSON.stringify({
            priority: 'P1_CRITICAL',
            headline: 'Cloud Fallback STEMI Assessment',
            summary: '[PERSON_1] triaged via Cloud Gemini fallback safely.',
            redFlags: ['ST-elevation'],
            immediateActions: ['Transfer immediately'],
            escalationRecommended: true,
            escalationReason: 'Need cardiology consult',
          }),
      },
    });

    vi.mocked(firebaseAi.getGenerativeModel).mockReturnValue({
      generateContent: generateContentMock,
    } as unknown as ReturnType<typeof firebaseAi.getGenerativeModel>);

    const fakeRuntime = {
      ai: {} as firebaseAi.AI,
      config: {
        apiKey: 'test-key',
        authDomain: 'test.firebaseapp.com',
        projectId: 'vaultlens-test',
        appId: '1:123:web:abc',
        cloudModel: 'gemini-2.5-flash',
      },
      app: {} as FirebaseRuntimeHandles['app'],
      appCheck: null,
      firestore: null,
      appCheckDetail: 'test',
      firestoreOfflineCacheActive: false,
    };

    const { assessment } = await runAdaptiveHybridTriage({
      rawText: FIELD_SCENARIOS[0].content,
      domain: 'CLINICAL',
      runtime: fakeRuntime,
      effectiveOffline: false,
    });

    expect(firebaseAi.getGenerativeModel).toHaveBeenCalledWith(
      fakeRuntime.ai,
      expect.objectContaining({
        mode: firebaseAi.InferenceMode.PREFER_ON_DEVICE,
        inCloudParams: { model: 'gemini-2.5-flash' },
      }),
    );

    // Crucial privacy proof: inspect the EXACT prompt string passed to Cloud Gemini!
    const sentPrompt = String(generateContentMock.mock.calls[0][0]);
    expect(sentPrompt).not.toContain('Elena Vasquez-Morales');
    expect(sentPrompt).not.toContain('412-88-9034');
    expect(sentPrompt).not.toContain('MRN-8842109');
    expect(sentPrompt).toContain('[PERSON_1]');

    expect(assessment.inferenceSource).toBe('IN_CLOUD');
    expect(assessment.rawPiiBytesTransmitted).toBe(0);
    expect(assessment.outboundBytes).toBeGreaterThan(0);
  });

  it('refuses Cloud Escalation (ONLY_IN_CLOUD) if raw PII leaks into payload', async () => {
    await expect(
      runRedactedCloudEscalation({
        caseTitle: 'Leak Test',
        sanitizedText: 'Unredacted SSN 412-88-9034 leaked!',
        rawPiiValues: ['412-88-9034'],
        domain: 'CLINICAL',
        question: 'Analyze',
        runtime: null,
      }),
    ).rejects.toThrow(/PRIVACY_SHIELD_BLOCKED/);
  });
});
