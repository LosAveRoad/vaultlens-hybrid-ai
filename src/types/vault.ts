export type VaultDomain = 'CLINICAL' | 'LEGAL_AID' | 'FIELD_SAFETY';

export type VaultInferenceMode =
  | 'ONLY_ON_DEVICE'
  | 'PREFER_ON_DEVICE'
  | 'ONLY_IN_CLOUD';

export type InferenceEngineSource =
  | 'ON_DEVICE'
  | 'IN_CLOUD'
  | 'SIMULATED_LOCAL_FALLBACK'
  | 'QUEUED_OFFLINE';

export type PiiCategory =
  | 'PERSON'
  | 'SSN'
  | 'PHONE'
  | 'EMAIL'
  | 'DOB'
  | 'MRN'
  | 'ADDRESS'
  | 'ACCOUNT'
  | 'BADGE_ID'
  | 'COORDINATES';

export interface PiiSpan {
  id: string;
  category: PiiCategory;
  token: string;
  originalValue: string;
  start: number;
  end: number;
  confidence: number;
  detector: 'LOCAL_DETERMINISTIC' | 'ON_DEVICE_NANO';
}

export interface RedactionSegment {
  type: 'text' | 'pii';
  text: string;
  span?: PiiSpan;
}

export interface RedactionResult {
  originalText: string;
  sanitizedText: string;
  spans: PiiSpan[];
  segments: RedactionSegment[];
  vaultMap: Record<string, string>;
  rawBytesStripped: number;
  outboundBytes: number;
  verifiedZeroLeak: boolean;
}

export interface FieldScenario {
  id: string;
  title: string;
  subtitle: string;
  domain: VaultDomain;
  locationBadge: string;
  complianceTag: string;
  content: string;
  recommendedEscalationQuestion: string;
}

export interface AttachedEvidence {
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  dataUrl: string;
  base64Data: string;
  width?: number;
  height?: number;
}

export type TriagePriority = 'P1_CRITICAL' | 'P2_URGENT' | 'P3_STANDARD';

export interface TriageAssessment {
  priority: TriagePriority;
  domain: VaultDomain;
  headline: string;
  summary: string;
  redFlags: string[];
  immediateActions: string[];
  escalationRecommended: boolean;
  escalationReason: string;
  generatedAt: string;
  modeRequested: VaultInferenceMode;
  inferenceSource: InferenceEngineSource;
  sdkLabel: string;
  latencyMs: number;
  outboundBytes: number;
  rawPiiBytesTransmitted: number;
  estimatedCostSavedUsd: number;
}

export interface CloudEscalationReport {
  id: string;
  caseTitle: string;
  sanitizedPayloadSent: string;
  deepRiskAnalysis: string;
  protocolCitations: string[];
  recommendedChecklist: string[];
  multimodalNote?: string;
  verifiedZeroPiiLeak: boolean;
  outboundBytes: number;
  rawPiiBytesTransmitted: number;
  latencyMs: number;
  inferenceSource: InferenceEngineSource;
  sdkLabel: string;
  completedAt: string;
  wasQueuedOffline: boolean;
}

export interface OfflineOutboxItem {
  id: string;
  createdAt: string;
  scenarioTitle: string;
  domain: VaultDomain;
  sanitizedText: string;
  vaultTokensCount: number;
  question: string;
  hasImageEvidence: boolean;
  evidence?: AttachedEvidence;
  rawPiiValuesSnapshot: string[];
  status: 'QUEUED' | 'FLUSHING' | 'SYNCED' | 'FAILED';
  errorMessage?: string;
}

export interface TelemetryEvent {
  id: string;
  timestamp: string;
  operation: 'PRIVACY_SHIELD' | 'HYBRID_TRIAGE' | 'CLOUD_ESCALATION' | 'OUTBOX_FLUSH';
  modeRequested: VaultInferenceMode;
  inferenceSource: InferenceEngineSource;
  sdkLabel: string;
  latencyMs: number;
  piiStrippedCount: number;
  outboundBytes: number;
  rawPiiBytesTransmitted: number;
  costSavedUsd: number;
  offline: boolean;
  note: string;
}

export interface FirebaseRuntimeConfig {
  apiKey: string;
  authDomain: string;
  projectId: string;
  storageBucket?: string;
  messagingSenderId?: string;
  appId: string;
  recaptchaV3SiteKey?: string;
  appCheckDebugToken?: boolean;
  cloudModel?: string;
}

export type ChromeBuiltInAiAvailability =
  | 'AVAILABLE'
  | 'DOWNLOADABLE'
  | 'DOWNLOADING'
  | 'UNAVAILABLE';

export interface EnvironmentDiagnostics {
  chromeAiAvailability: ChromeBuiltInAiAvailability;
  chromeAiDetail: string;
  firebaseConfigured: boolean;
  firebaseProjectId: string | null;
  appCheckActive: boolean;
  appCheckDetail: string;
  firestoreOfflineCacheActive: boolean;
  browserOnline: boolean;
  simulatedOffline: boolean;
  effectiveOffline: boolean;
  activeRuntimeBadge: 'REAL_FIREBASE_HYBRID_SDK' | 'SIMULATED_LOCAL_FALLBACK';
}
