import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AlertCircle, CheckCircle2, X } from 'lucide-react';
import { FIELD_SCENARIOS } from './data/scenarios';
import { redactTextLocally, assertZeroRawPiiLeak } from './lib/piiEngine';
import {
  buildEnvironmentDiagnostics,
  initVaultFirebaseRuntime,
  runAdaptiveHybridTriage,
  runPrivacyShieldOnlyOnDevice,
  runRedactedCloudEscalation,
  type FirebaseRuntimeHandles,
} from './lib/hybridAi';
import {
  clearOutbox,
  enqueueOutboxItem,
  listOutboxItems,
  removeOutboxItem,
  updateOutboxItem,
} from './lib/offlineQueue';
import {
  clearFirebaseConfig,
  loadFirebaseConfig,
  saveFirebaseConfig,
} from './lib/configStorage';
import { TopInstrumentBar } from './components/TopInstrumentBar';
import { DiagnosticsStrip } from './components/DiagnosticsStrip';
import { IntakePanel } from './components/IntakePanel';
import { PrivacyDiffPanel } from './components/PrivacyDiffPanel';
import { TelemetryHud } from './components/TelemetryHud';
import { ArchitectureModal } from './components/ArchitectureModal';
import { FirebaseConfigDrawer } from './components/FirebaseConfigDrawer';
import type {
  AttachedEvidence,
  CloudEscalationReport,
  EnvironmentDiagnostics,
  FieldScenario,
  FirebaseRuntimeConfig,
  OfflineOutboxItem,
  RedactionResult,
  TelemetryEvent,
  TriageAssessment,
  VaultDomain,
} from './types/vault';

interface ToastBanner {
  tone: 'success' | 'info' | 'error';
  message: string;
}

export function App() {
  const initialScenario = FIELD_SCENARIOS[0];
  const [activeScenarioId, setActiveScenarioId] = useState(initialScenario.id);
  const [documentText, setDocumentText] = useState(initialScenario.content);
  const [domain, setDomain] = useState<VaultDomain>(initialScenario.domain);
  const [escalationQuestion, setEscalationQuestion] = useState(
    initialScenario.recommendedEscalationQuestion,
  );
  const [evidence, setEvidence] = useState<AttachedEvidence | null>(null);

  // Override redaction if Gemini Nano adds extra on-device spans on run
  const [nanoAugmentedRedaction, setNanoAugmentedRedaction] =
    useState<RedactionResult | null>(null);
  const [assessment, setAssessment] = useState<TriageAssessment | null>(null);
  const [escalation, setEscalation] = useState<CloudEscalationReport | null>(
    null,
  );
  const [telemetry, setTelemetry] = useState<TelemetryEvent[]>([]);
  const [outbox, setOutbox] = useState<OfflineOutboxItem[]>([]);
  const [isRunning, setIsRunning] = useState<string | null>(null);
  const [isFlushingOutbox, setIsFlushingOutbox] = useState(false);

  // Connectivity & Runtime Handles
  const [browserOnline, setBrowserOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true,
  );
  const [simulatedOffline, setSimulatedOffline] = useState<boolean>(false);
  const [firebaseConfig, setFirebaseConfig] =
    useState<FirebaseRuntimeConfig | null>(() => loadFirebaseConfig());
  const runtimeRef = useRef<FirebaseRuntimeHandles | null>(null);
  const [diagnostics, setDiagnostics] = useState<EnvironmentDiagnostics>({
    chromeAiAvailability: 'UNAVAILABLE',
    chromeAiDetail: 'Probing Chrome Built-in AI...',
    firebaseConfigured: false,
    firebaseProjectId: null,
    appCheckActive: false,
    appCheckDetail: 'Initializing diagnostics...',
    firestoreOfflineCacheActive: false,
    browserOnline: typeof navigator !== 'undefined' ? navigator.onLine : true,
    simulatedOffline: false,
    effectiveOffline:
      typeof navigator !== 'undefined' ? !navigator.onLine : false,
    activeRuntimeBadge: 'SIMULATED_LOCAL_FALLBACK',
  });

  // Modals & notifications
  const [archModalOpen, setArchModalOpen] = useState(false);
  const [configDrawerOpen, setConfigDrawerOpen] = useState(false);
  const [toast, setToast] = useState<ToastBanner | null>(null);

  const effectiveOffline = !browserOnline || simulatedOffline;

  const liveDiagnostics = useMemo<EnvironmentDiagnostics>(
    () => ({
      ...diagnostics,
      browserOnline,
      simulatedOffline,
      effectiveOffline,
    }),
    [diagnostics, browserOnline, simulatedOffline, effectiveOffline],
  );

  // Live deterministic PII redaction updates instantaneously as user edits text
  const liveRedaction = useMemo(() => {
    if (
      nanoAugmentedRedaction &&
      nanoAugmentedRedaction.originalText === documentText
    ) {
      return nanoAugmentedRedaction;
    }
    return redactTextLocally(documentText);
  }, [documentText, nanoAugmentedRedaction]);

  const activeScenarioTitle = useMemo(() => {
    return (
      FIELD_SCENARIOS.find((s) => s.id === activeScenarioId)?.title ??
      'Custom Field Intake'
    );
  }, [activeScenarioId]);

  const refreshDiagnostics = useCallback(
    async (onlineVal: boolean, simOfflineVal: boolean) => {
      const next = await buildEnvironmentDiagnostics({
        runtime: runtimeRef.current,
        browserOnline: onlineVal,
        simulatedOffline: simOfflineVal,
      });
      setDiagnostics(next);
    },
    [],
  );

  // Initialize Firebase runtime whenever firebaseConfig changes
  useEffect(() => {
    let cancelled = false;
    async function boot() {
      if (firebaseConfig) {
        try {
          const handles = await initVaultFirebaseRuntime(firebaseConfig);
          if (!cancelled) {
            runtimeRef.current = handles;
          }
        } catch (err) {
          if (!cancelled) {
            runtimeRef.current = null;
            setToast({
              tone: 'error',
              message: `Firebase init error: ${err instanceof Error ? err.message : 'check config'}`,
            });
          }
        }
      } else {
        runtimeRef.current = null;
      }

      if (!cancelled) {
        await refreshDiagnostics(browserOnline, simulatedOffline);
      }
    }
    void boot();
    return () => {
      cancelled = true;
    };
  }, [firebaseConfig, browserOnline, simulatedOffline, refreshDiagnostics]);

  // Listen to real browser online/offline connectivity events
  useEffect(() => {
    const handleOnline = () => setBrowserOnline(true);
    const handleOffline = () => setBrowserOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // Load persisted IndexedDB offline outbox on mount
  useEffect(() => {
    void listOutboxItems().then(setOutbox);
  }, []);

  const recordTelemetry = useCallback((event: TelemetryEvent) => {
    setTelemetry((prev) => [event, ...prev].slice(0, 40));
  }, []);

  // Flush queued redacted cloud escalations cleanly
  const flushOutboxNow = useCallback(async () => {
    if (effectiveOffline || isFlushingOutbox) return;
    const items = await listOutboxItems();
    const pending = items.filter(
      (i) => i.status === 'QUEUED' || i.status === 'FAILED',
    );
    if (pending.length === 0) return;

    setIsFlushingOutbox(true);
    let syncedCount = 0;

    try {
      for (const item of pending) {
        await updateOutboxItem(item.id, { status: 'FLUSHING' });
        setOutbox(await listOutboxItems());

        try {
          const report = await runRedactedCloudEscalation({
            caseTitle: item.scenarioTitle,
            sanitizedText: item.sanitizedText,
            rawPiiValues: item.rawPiiValuesSnapshot,
            domain: item.domain,
            question: item.question,
            evidence: item.evidence,
            runtime: runtimeRef.current,
            wasQueuedOffline: true,
          });

          setEscalation(report);
          await removeOutboxItem(item.id);
          syncedCount += 1;

          recordTelemetry({
            id: `tel-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            timestamp: new Date().toISOString(),
            operation: 'OUTBOX_FLUSH',
            modeRequested: 'ONLY_IN_CLOUD',
            inferenceSource: report.inferenceSource,
            sdkLabel: report.sdkLabel,
            latencyMs: report.latencyMs,
            piiStrippedCount: item.vaultTokensCount,
            outboundBytes: report.outboundBytes,
            rawPiiBytesTransmitted: 0,
            costSavedUsd: 0,
            offline: false,
            note: `Auto-flushed queued escalation "${item.scenarioTitle}" (${report.outboundBytes} B sanitized, 0 B raw PII).`,
          });
        } catch (err) {
          await updateOutboxItem(item.id, {
            status: 'FAILED',
            errorMessage: err instanceof Error ? err.message : 'Flush failed',
          });
        }
      }

      setOutbox(await listOutboxItems());
      if (syncedCount > 0) {
        setToast({
          tone: 'success',
          message: `Connection restored — auto-flushed ${syncedCount} queued redacted escalation(s) with 0 raw PII leaked.`,
        });
      }
    } finally {
      setIsFlushingOutbox(false);
    }
  }, [effectiveOffline, isFlushingOutbox, recordTelemetry]);

  // Automatically flush offline outbox the instant connectivity returns!
  const prevEffectiveOfflineRef = useRef(effectiveOffline);
  useEffect(() => {
    const wasOffline = prevEffectiveOfflineRef.current;
    prevEffectiveOfflineRef.current = effectiveOffline;
    if (wasOffline && !effectiveOffline) {
      void flushOutboxNow();
    }
  }, [effectiveOffline, flushOutboxNow]);

  const handleSelectScenario = (scenario: FieldScenario) => {
    setActiveScenarioId(scenario.id);
    setDocumentText(scenario.content);
    setDomain(scenario.domain);
    setEscalationQuestion(scenario.recommendedEscalationQuestion);
    setNanoAugmentedRedaction(null);
    setAssessment(null);
    setEscalation(null);
  };

  const handleRunPrivacyShield = async () => {
    setIsRunning('PRIVACY_SHIELD');
    setToast(null);
    try {
      const { redaction, assessment: nextAssessment } =
        await runPrivacyShieldOnlyOnDevice({
          rawText: documentText,
          domain,
          runtime: runtimeRef.current,
        });
      setNanoAugmentedRedaction(redaction);
      setAssessment(nextAssessment);
      recordTelemetry({
        id: `tel-${Date.now()}`,
        timestamp: new Date().toISOString(),
        operation: 'PRIVACY_SHIELD',
        modeRequested: 'ONLY_ON_DEVICE',
        inferenceSource: nextAssessment.inferenceSource,
        sdkLabel: nextAssessment.sdkLabel,
        latencyMs: nextAssessment.latencyMs,
        piiStrippedCount: redaction.spans.length,
        outboundBytes: 0,
        rawPiiBytesTransmitted: 0,
        costSavedUsd: nextAssessment.estimatedCostSavedUsd,
        offline: effectiveOffline,
        note: `Strictly local ONLY_ON_DEVICE pass stripped ${redaction.spans.length} PII spans (0 B sent off-device).`,
      });
    } catch (err) {
      setToast({
        tone: 'error',
        message: err instanceof Error ? err.message : 'Privacy shield failed',
      });
    } finally {
      setIsRunning(null);
    }
  };

  const handleRunHybridTriage = async () => {
    setIsRunning('HYBRID_TRIAGE');
    setToast(null);
    try {
      const { redaction, assessment: nextAssessment } =
        await runAdaptiveHybridTriage({
          rawText: documentText,
          domain,
          runtime: runtimeRef.current,
          effectiveOffline,
        });
      setNanoAugmentedRedaction(redaction);
      setAssessment(nextAssessment);
      recordTelemetry({
        id: `tel-${Date.now()}`,
        timestamp: new Date().toISOString(),
        operation: 'HYBRID_TRIAGE',
        modeRequested: 'PREFER_ON_DEVICE',
        inferenceSource: nextAssessment.inferenceSource,
        sdkLabel: nextAssessment.sdkLabel,
        latencyMs: nextAssessment.latencyMs,
        piiStrippedCount: redaction.spans.length,
        outboundBytes: nextAssessment.outboundBytes,
        rawPiiBytesTransmitted: 0,
        costSavedUsd: nextAssessment.estimatedCostSavedUsd,
        offline: effectiveOffline,
        note: `Firebase AI Logic PREFER_ON_DEVICE resolved via ${nextAssessment.inferenceSource} (${nextAssessment.latencyMs}ms).`,
      });
    } catch (err) {
      setToast({
        tone: 'error',
        message: err instanceof Error ? err.message : 'Hybrid triage failed',
      });
    } finally {
      setIsRunning(null);
    }
  };

  const handleRunCloudEscalation = async () => {
    setIsRunning('CLOUD_ESCALATION');
    setToast(null);
    try {
      const redaction = liveRedaction;
      const rawPiiValues = redaction.spans.map((s) => s.originalValue);

      // Verify zero raw PII before queuing OR transmitting
      assertZeroRawPiiLeak(redaction.sanitizedText, rawPiiValues);

      if (effectiveOffline) {
        const queuedItem: OfflineOutboxItem = {
          id: `outbox-${Date.now()}`,
          createdAt: new Date().toISOString(),
          scenarioTitle: activeScenarioTitle,
          domain,
          sanitizedText: redaction.sanitizedText,
          vaultTokensCount: redaction.spans.length,
          question: escalationQuestion,
          hasImageEvidence: Boolean(evidence),
          evidence: evidence ?? undefined,
          rawPiiValuesSnapshot: rawPiiValues,
          status: 'QUEUED',
        };
        await enqueueOutboxItem(queuedItem);
        setOutbox(await listOutboxItems());
        recordTelemetry({
          id: `tel-${Date.now()}`,
          timestamp: new Date().toISOString(),
          operation: 'CLOUD_ESCALATION',
          modeRequested: 'ONLY_IN_CLOUD',
          inferenceSource: 'QUEUED_OFFLINE',
          sdkLabel: 'INDEXEDDB_PERSISTENT_OUTBOX · Waiting for Connectivity',
          latencyMs: 3,
          piiStrippedCount: redaction.spans.length,
          outboundBytes: 0,
          rawPiiBytesTransmitted: 0,
          costSavedUsd: 0,
          offline: true,
          note: `Device offline — queued PII-redacted escalation (${redaction.outboundBytes} B) for auto-flush on reconnect.`,
        });
        setToast({
          tone: 'info',
          message:
            'Offline Mode active: Redacted payload queued in IndexedDB Outbox (0 raw PII). Turn off Airplane Mode to watch it auto-flush!',
        });
        return;
      }

      const report = await runRedactedCloudEscalation({
        caseTitle: activeScenarioTitle,
        sanitizedText: redaction.sanitizedText,
        rawPiiValues,
        domain,
        question: escalationQuestion,
        evidence: evidence ?? undefined,
        runtime: runtimeRef.current,
        wasQueuedOffline: false,
      });

      setEscalation(report);
      recordTelemetry({
        id: `tel-${Date.now()}`,
        timestamp: new Date().toISOString(),
        operation: 'CLOUD_ESCALATION',
        modeRequested: 'ONLY_IN_CLOUD',
        inferenceSource: report.inferenceSource,
        sdkLabel: report.sdkLabel,
        latencyMs: report.latencyMs,
        piiStrippedCount: redaction.spans.length,
        outboundBytes: report.outboundBytes,
        rawPiiBytesTransmitted: 0,
        costSavedUsd: 0,
        offline: false,
        note: `Redacted Cloud Escalation completed via ${report.inferenceSource} (${report.outboundBytes} B sanitized, 0 B raw PII).`,
      });
    } catch (err) {
      setToast({
        tone: 'error',
        message: err instanceof Error ? err.message : 'Cloud escalation failed',
      });
    } finally {
      setIsRunning(null);
    }
  };

  const handleSaveFirebaseConfig = async (config: FirebaseRuntimeConfig) => {
    saveFirebaseConfig(config);
    setFirebaseConfig(config);
    setToast({
      tone: 'success',
      message: `Connected live Firebase AI Logic SDK for project "${config.projectId}".`,
    });
  };

  const handleResetFirebaseConfig = async () => {
    clearFirebaseConfig();
    setFirebaseConfig(null);
    setConfigDrawerOpen(false);
    setToast({
      tone: 'info',
      message: 'Switched back to transparent Judge Sandbox Fallback mode.',
    });
  };

  const handleClearOutbox = async () => {
    await clearOutbox();
    setOutbox([]);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F6F2] text-[#14191F]">
      <TopInstrumentBar
        diagnostics={liveDiagnostics}
        onToggleAirplane={() => setSimulatedOffline((prev) => !prev)}
        onOpenArchitecture={() => setArchModalOpen(true)}
        onOpenConfig={() => setConfigDrawerOpen(true)}
      />

      <DiagnosticsStrip
        diagnostics={liveDiagnostics}
        onOpenConfig={() => setConfigDrawerOpen(true)}
      />

      {/* Notification Banner */}
      {toast && (
        <div className="mx-auto mt-3 w-full max-w-[1600px] px-4 lg:px-6">
          <div
            role="status"
            className={`flex items-center justify-between gap-3 rounded-lg border px-3.5 py-2.5 text-xs font-medium ${
              toast.tone === 'error'
                ? 'border-red-300 bg-red-50 text-[#991B1B]'
                : toast.tone === 'success'
                  ? 'border-[#0D7A5F]/35 bg-[#E6F5F0] text-[#065F46]'
                  : 'border-blue-300 bg-blue-50 text-[#1E3A8A]'
            }`}
          >
            <div className="flex items-center gap-2">
              {toast.tone === 'error' ? (
                <AlertCircle className="h-4 w-4 shrink-0" />
              ) : (
                <CheckCircle2 className="h-4 w-4 shrink-0" />
              )}
              <span>{toast.message}</span>
            </div>
            <button
              type="button"
              onClick={() => setToast(null)}
              aria-label="Dismiss notification"
              className="rounded p-0.5 hover:bg-black/5 cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Main 3-Column Instrument Workspace */}
      <main className="instrument-grid mx-auto w-full max-w-[1600px] flex-1 px-4 py-3.5 lg:px-6">
        <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-[412px_minmax(0,1fr)_350px]">
          <IntakePanel
            scenarios={FIELD_SCENARIOS}
            activeScenarioId={activeScenarioId}
            onSelectScenario={handleSelectScenario}
            documentText={documentText}
            onChangeDocumentText={(val) => {
              setDocumentText(val);
              setNanoAugmentedRedaction(null);
            }}
            domain={domain}
            onChangeDomain={setDomain}
            escalationQuestion={escalationQuestion}
            onChangeEscalationQuestion={setEscalationQuestion}
            evidence={evidence}
            onAttachEvidence={setEvidence}
            detectedPiiCount={liveRedaction.spans.length}
            effectiveOffline={effectiveOffline}
            isRunning={isRunning}
            onRunPrivacyShield={handleRunPrivacyShield}
            onRunHybridTriage={handleRunHybridTriage}
            onRunCloudEscalation={handleRunCloudEscalation}
          />

          <PrivacyDiffPanel
            redaction={liveRedaction}
            assessment={assessment}
            escalation={escalation}
          />

          <TelemetryHud
            diagnostics={liveDiagnostics}
            telemetry={telemetry}
            outbox={outbox}
            isFlushingOutbox={isFlushingOutbox}
            onToggleAirplane={() => setSimulatedOffline((prev) => !prev)}
            onFlushOutbox={() => void flushOutboxNow()}
            onClearOutbox={() => void handleClearOutbox()}
          />
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-[#E2DFD7] bg-[#EFECE4]/70 px-4 py-3 text-center font-mono text-[10.5px] text-[#5B6773] lg:px-6">
        VaultLens · Built for Google #BuildHybridAI 2026 · Firebase AI Logic (
        <code>firebase/ai</code>) · Chrome Gemini Nano · Firebase App Check ·
        Firestore Persistent Offline Cache · Swift 6 Apple Foundation Models
        Companion
      </footer>

      <ArchitectureModal
        open={archModalOpen}
        onClose={() => setArchModalOpen(false)}
      />

      <FirebaseConfigDrawer
        open={configDrawerOpen}
        onClose={() => setConfigDrawerOpen(false)}
        currentConfig={firebaseConfig}
        diagnostics={liveDiagnostics}
        onSaveConfig={handleSaveFirebaseConfig}
        onResetConfig={handleResetFirebaseConfig}
      />
    </div>
  );
}

export default App;
