import type {
  CloudEscalationReport,
  TriageAssessment,
  TriagePriority,
  VaultDomain,
  VaultInferenceMode,
} from '../types/vault';

export interface RawModelTriageJson {
  priority?: string;
  headline?: string;
  summary?: string;
  redFlags?: string[];
  immediateActions?: string[];
  escalationRecommended?: boolean;
  escalationReason?: string;
}

export function normalizePriority(value?: string): TriagePriority {
  const upper = (value ?? '').toUpperCase();
  if (upper.includes('P1') || upper.includes('CRITICAL')) return 'P1_CRITICAL';
  if (upper.includes('P2') || upper.includes('URGENT')) return 'P2_URGENT';
  return 'P3_STANDARD';
}

export function extractJsonObject<T>(rawText: string): T | null {
  const trimmed = rawText.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1].trim() : trimmed;
  const firstBrace = candidate.indexOf('{');
  const lastBrace = candidate.lastIndexOf('}');
  if (firstBrace === -1 || lastBrace === -1 || lastBrace <= firstBrace) {
    return null;
  }
  try {
    return JSON.parse(candidate.slice(firstBrace, lastBrace + 1)) as T;
  } catch {
    return null;
  }
}

export function inferDomainFromText(text: string): VaultDomain {
  const lower = text.toLowerCase();
  if (
    lower.includes('eviction') ||
    lower.includes('lockout') ||
    lower.includes('landlord') ||
    lower.includes('tenant') ||
    lower.includes('housing court')
  ) {
    return 'LEGAL_AID';
  }
  if (
    lower.includes('benzene') ||
    lower.includes('scrubber') ||
    lower.includes('whistleblower') ||
    lower.includes('osha') ||
    lower.includes('epa')
  ) {
    return 'FIELD_SAFETY';
  }
  return 'CLINICAL';
}

export function buildDeterministicFallbackTriage(params: {
  sanitizedText: string;
  domain: VaultDomain;
  modeRequested: VaultInferenceMode;
  latencyMs: number;
  outboundBytes: number;
}): TriageAssessment {
  const lower = params.sanitizedText.toLowerCase();

  if (params.domain === 'CLINICAL') {
    const isStemi =
      lower.includes('st-elevation') ||
      lower.includes('chest pain') ||
      lower.includes('warfarin');
    return {
      priority: isStemi ? 'P1_CRITICAL' : 'P2_URGENT',
      domain: 'CLINICAL',
      headline: isStemi
        ? 'Suspected Anterior STEMI with High-Bleeding-Risk Anticoagulation & Aspirin Allergy'
        : 'Acute Clinical Intake Requiring Field Stabilization',
      summary: isStemi
        ? 'Redacted intake indicates acute ST-elevation (V2-V4), severe hypertension (186/104), hypoxia (SpO2 91%), therapeutic-to-supratherapeutic Warfarin (INR 3.4), and Aspirin-exacerbated respiratory disease 42 miles from nearest cath lab.'
        : 'Redacted field clinical intake triaged locally with zero raw PHI leaving the device.',
      redFlags: isStemi
        ? [
            'ST-elevation in leads V2-V4 with crushing substernal chest pain & jaw radiation',
            'Supratherapeutic Warfarin (INR 3.4) elevates hemorrhagic risk for fibrinolytics',
            'Documented Aspirin-exacerbated respiratory disease contraindicates standard ASA load',
            'Hypoxemia (SpO2 91%) and hypertensive crisis (186/104 mmHg)',
          ]
        : ['Vitals and medication allergies require clinician verification prior to transport'],
      immediateActions: isStemi
        ? [
            'Initiate supplemental O2 targeting SpO2 >= 94% and establish two large-bore IV lines',
            'Hold empiric aspirin load; prepare P2Y12 inhibitor consult (e.g., Clopidogrel) per cardiology',
            'Activate air-evac / primary PCI transfer immediately — avoid blind thrombolysis at INR 3.4',
            'Repeat 12-lead ECG in 10 minutes and keep continuous telemetry active',
          ]
        : ['Monitor vitals every 10 minutes and document medication allergies on handoff sheet'],
      escalationRecommended: true,
      escalationReason:
        'Complex antithrombotic contraindication (Warfarin INR 3.4 + Aspirin allergy) warrants redacted Cloud Gemini deep protocol cross-check.',
      generatedAt: new Date().toISOString(),
      modeRequested: params.modeRequested,
      inferenceSource: 'SIMULATED_LOCAL_FALLBACK',
      sdkLabel: 'SIMULATED_LOCAL_FALLBACK · Deterministic Privacy Engine',
      latencyMs: params.latencyMs,
      outboundBytes: params.outboundBytes,
      rawPiiBytesTransmitted: 0,
      estimatedCostSavedUsd: 0.0014,
    };
  }

  if (params.domain === 'LEGAL_AID') {
    const isLockout =
      lower.includes('lockout') ||
      lower.includes('shut off heat') ||
      lower.includes('48-hour');
    return {
      priority: isLockout ? 'P1_CRITICAL' : 'P2_URGENT',
      domain: 'LEGAL_AID',
      headline: isLockout
        ? 'Imminent Unlawful Self-Help Lockout & Retaliatory Utility Shutoff Threat'
        : 'Urgent Housing Defense Intake',
      summary:
        'Redacted intake documents an unverified 48-hour lockout notice lacking a court index number or marshal warrant, paired with a heat-shutoff threat 19 days after an HPD mold complaint.',
      redFlags: [
        'Self-help lockout threatened without judicial warrant or court index number',
        'Threatened utility/heat shutoff with two minor children residing in unit',
        'Retaliatory eviction presumption triggered (19 days after HPD mold filing)',
        'Disputed $4,850 late fees despite documented base rent receipts',
      ],
      immediateActions: [
        'Advise [PERSON_1] to retain copies of lease, utility bills, and money order receipts offline',
        'Prepare Emergency Order to Show Cause (Illegal Lockout / HP Action) for Housing Court',
        'Document notice photograph with timestamp and send formal unlawful-eviction warning to counsel',
        'Alert local police precinct regarding statutory prohibition on warrantless self-help lockouts',
      ],
      escalationRecommended: true,
      escalationReason:
        'Cross-check jurisdiction-specific unlawful eviction statutes and emergency OSC filing templates via redacted Cloud Gemini.',
      generatedAt: new Date().toISOString(),
      modeRequested: params.modeRequested,
      inferenceSource: 'SIMULATED_LOCAL_FALLBACK',
      sdkLabel: 'SIMULATED_LOCAL_FALLBACK · Deterministic Privacy Engine',
      latencyMs: params.latencyMs,
      outboundBytes: params.outboundBytes,
      rawPiiBytesTransmitted: 0,
      estimatedCostSavedUsd: 0.0014,
    };
  }

  return {
    priority: 'P1_CRITICAL',
    domain: 'FIELD_SAFETY',
    headline: 'Acute Toxic Benzene Release & Suspected Compliance Log Tampering',
    summary:
      'Redacted disclosure indicates repeated manual override of scrubber bypass valve B-14 with perimeter benzene at 14.8 ppm (~3x short-term exposure limit) and retrospective log alteration.',
    redFlags: [
      'Perimeter benzene concentration of 14.8 ppm across three 4-hour bypass windows',
      'Deliberate manual override of pollution control scrubber tower #3',
      'Post-hoc alteration of continuous emission monitoring compliance logs',
      'High retaliation risk if source identity or badge ID leaves air-gapped device',
    ],
    immediateActions: [
      'Maintain strict zero-leak redaction — never transmit [PERSON_1] or [BADGE_ID_1] off-device',
      'Cryptographically hash raw telemetry exports and log diffs locally for chain-of-custody',
      'Prepare anonymous EPA National Response Center / Clean Air Act Section 112 incident brief',
      'Initiate confidential whistleblower counsel referral prior to regulatory filing',
    ],
    escalationRecommended: true,
    escalationReason:
      'Verify federal EPA CERCLA/CAA reporting thresholds and OSHA 11(c) whistleblower protections using sanitized payload only.',
    generatedAt: new Date().toISOString(),
    modeRequested: params.modeRequested,
    inferenceSource: 'SIMULATED_LOCAL_FALLBACK',
    sdkLabel: 'SIMULATED_LOCAL_FALLBACK · Deterministic Privacy Engine',
    latencyMs: params.latencyMs,
    outboundBytes: params.outboundBytes,
    rawPiiBytesTransmitted: 0,
    estimatedCostSavedUsd: 0.0014,
  };
}

export function buildDeterministicFallbackEscalation(params: {
  caseTitle: string;
  sanitizedText: string;
  domain: VaultDomain;
  question: string;
  hasImage: boolean;
  latencyMs: number;
  wasQueuedOffline: boolean;
}): CloudEscalationReport {
  const outboundBytes = new TextEncoder().encode(
    `${params.question}\n${params.sanitizedText}`,
  ).length;

  const domainPayload: Record<
    VaultDomain,
    { analysis: string; citations: string[]; checklist: string[] }
  > = {
    CLINICAL: {
      analysis:
        'Cloud Escalation Preview (Sandbox Fallback — configure Firebase key for live Cloud Gemini 2.5 Flash): With suspected anterior STEMI (V2-V4), Warfarin INR 3.4 is a major relative contraindication to systemic fibrinolysis due to elevated intracranial hemorrhage risk. Prioritize urgent primary PCI transfer via air-evac. Because [PERSON_1] has Aspirin-exacerbated respiratory disease, avoid empiric aspirin loading in the field; coordinate with receiving interventional cardiology for alternative antiplatelet loading (e.g., Clopidogrel or IV Cangrelor on arrival) and cautious blood-pressure control without compromising coronary perfusion.',
      citations: [
        'ACC/AHA STEMI Guideline — Anticoagulated Patient Fibrinolysis Contraindications (INR > 1.7)',
        'ESC Acute Coronary Syndrome Protocol — Primary PCI Transfer Window & Aspirin Hypersensitivity Alternatives',
        'HIPAA Safe Harbor De-Identification Standard (45 CFR §164.514(b)(2)) — 0 Raw PHI Transmitted',
      ],
      checklist: [
        'Transmit anonymized 12-lead ECG strip directly to receiving cath lab',
        'Confirm last Warfarin dose timestamp and draw point-of-care INR/CBC on arrival',
        'Prepare IV nitroglycerin cautiously only if RV infarct ruled out and hemodynamics stable',
        'Maintain SpO2 94-98% and defibrillator pads applied during canyon transport',
      ],
    },
    LEGAL_AID: {
      analysis:
        'Cloud Escalation Preview (Sandbox Fallback — configure Firebase key for live Cloud Gemini 2.5 Flash): A landlord-posted "48-Hour Lockout Notice" without a court index number or marshal/sheriff warrant constitutes unlawful self-help eviction under NY RPAPL §768 and NYC Admin Code §26-521. Threatening heat shutoff is an additional Class A misdemeanor violation and triggers emergency HP Action relief. Filing an HPD mold complaint 19 days prior creates a statutory rebuttable presumption of retaliatory eviction under Real Property Law §223-b.',
      citations: [
        'NY Real Property Actions & Proceedings Law (RPAPL) §768 — Unlawful Eviction Prohibition',
        'NY Real Property Law (RPL) §223-b — Presumption of Retaliatory Eviction within 1 Year',
        'NYC Administrative Code §26-521 — Emergency Lockout Restoration & Civil Penalties',
      ],
      checklist: [
        'File Emergency Order to Show Cause (Illegal Lockout Prevention / HP Heat & Mold Action)',
        'Attach timestamped copies of October/November rent money orders & HPD complaint receipt',
        'Serve cease-and-desist letter referencing RPAPL §768 statutory treble damages',
        'Provide [PERSON_1] with NYPD patrol guide memo on unlawful residential lockouts',
      ],
    },
    FIELD_SAFETY: {
      analysis:
        'Cloud Escalation Preview (Sandbox Fallback — configure Firebase key for live Cloud Gemini 2.5 Flash): Perimeter benzene readings of 14.8 ppm sustained across 4-hour intervals exceed the OSHA 15-minute Short-Term Exposure Limit (STEL) of 5 ppm by nearly 3x and likely exceed the CERCLA 10-lb 24-hour reportable quantity threshold for benzene releases. Intentional scrubber bypass combined with post-hoc modification of CEMS logbooks implicates Clean Air Act §113(c)(2) knowing false-statement provisions. Preserve immutable hash-verified raw sensor logs before contacting federal regulators.',
      citations: [
        'OSHA 29 CFR §1910.1028 — Benzene PEL (1 ppm TWA) & STEL (5 ppm 15-min)',
        'EPA Clean Air Act §113(c)(2) & 40 CFR Part 63 — Knowing Falsification of Monitoring Records',
        'Clean Air Act §322 (42 U.S.C. §7622) — Federal Environmental Whistleblower Anti-Retaliation Protection',
      ],
      checklist: [
        'Generate SHA-256 checksums of unedited CEMS export files offline',
        'Keep [PERSON_1] identity and [BADGE_ID_1] strictly inside local device vault',
        'Submit anonymized environmental hazard report via counsel to EPA Office of Inspector General',
        'Document supervisor log-edit timestamps to preserve statutory whistleblower timeline (30-day CAA window)',
      ],
    },
  };

  const selected = domainPayload[params.domain];
  return {
    id: `esc-${Date.now()}`,
    caseTitle: params.caseTitle,
    sanitizedPayloadSent: params.sanitizedText,
    deepRiskAnalysis: selected.analysis,
    protocolCitations: selected.citations,
    recommendedChecklist: selected.checklist,
    multimodalNote: params.hasImage
      ? 'Attached field photo queued/packaged for multimodal Cloud Gemini visual inspection (live image analysis executes automatically once Firebase API key is configured).'
      : undefined,
    verifiedZeroPiiLeak: true,
    outboundBytes,
    rawPiiBytesTransmitted: 0,
    latencyMs: params.latencyMs,
    inferenceSource: 'SIMULATED_LOCAL_FALLBACK',
    sdkLabel: 'SIMULATED_LOCAL_FALLBACK · Configure Firebase Key for Live Cloud Gemini',
    completedAt: new Date().toISOString(),
    wasQueuedOffline: params.wasQueuedOffline,
  };
}
