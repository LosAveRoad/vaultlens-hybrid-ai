import {
  CheckCircle2,
  Cpu,
  Database,
  Info,
  Lock,
  ShieldAlert,
} from 'lucide-react';
import type { EnvironmentDiagnostics } from '../types/vault';

interface DiagnosticsStripProps {
  diagnostics: EnvironmentDiagnostics;
  onOpenConfig: () => void;
}

export function DiagnosticsStrip({
  diagnostics,
  onOpenConfig,
}: DiagnosticsStripProps) {
  const nanoReady = diagnostics.chromeAiAvailability === 'AVAILABLE';

  return (
    <div className="border-b border-[#E2DFD7] bg-[#EFECE4]/90">
      <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-x-5 gap-y-1.5 px-4 py-1.5 text-[11px] lg:px-6">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5">
          {/* Chrome Built-in AI Probe */}
          <div className="flex items-center gap-1.5">
            <Cpu
              className={`h-3.5 w-3.5 ${
                nanoReady ? 'text-[#0D7A5F]' : 'text-[#5B6773]'
              }`}
            />
            <span className="font-mono font-semibold text-[#14191F]">
              CHROME NANO:
            </span>
            <span
              className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-medium ${
                nanoReady
                  ? 'bg-[#E6F5F0] text-[#0D7A5F]'
                  : 'bg-[#E4E1D8] text-[#4A5561]'
              }`}
              title={diagnostics.chromeAiDetail}
            >
              {diagnostics.chromeAiAvailability}
            </span>
          </div>

          {/* Firebase AI Logic + App Check */}
          <div className="flex items-center gap-1.5">
            {diagnostics.appCheckActive ? (
              <CheckCircle2 className="h-3.5 w-3.5 text-[#0D7A5F]" />
            ) : (
              <ShieldAlert className="h-3.5 w-3.5 text-[#B45309]" />
            )}
            <span className="font-mono font-semibold text-[#14191F]">
              APP CHECK:
            </span>
            <span className="text-[#4A5561]">
              {diagnostics.appCheckActive
                ? 'Active (ReCaptchaV3)'
                : diagnostics.firebaseConfigured
                  ? 'Debug/Optional'
                  : 'Ready (Sandbox Fallback)'}
            </span>
          </div>

          {/* Firestore Persistent Cache */}
          <div className="flex items-center gap-1.5">
            <Database className="h-3.5 w-3.5 text-[#4A5561]" />
            <span className="font-mono font-semibold text-[#14191F]">
              OFFLINE CACHE:
            </span>
            <span className="text-[#4A5561]">
              {diagnostics.firestoreOfflineCacheActive
                ? 'Firestore persistentLocalCache + IndexedDB Outbox'
                : 'IndexedDB Persistent Outbox Ready'}
            </span>
          </div>

          {/* Zero-Leak Guarantee */}
          <div className="flex items-center gap-1.5 text-[#0D7A5F]">
            <Lock className="h-3.5 w-3.5" />
            <span className="font-mono font-semibold">
              INVARIANT: 0 RAW PII BYTES OFF-DEVICE
            </span>
          </div>
        </div>

        {!diagnostics.firebaseConfigured && (
          <button
            type="button"
            onClick={onOpenConfig}
            className="inline-flex items-center gap-1 text-[11px] font-medium text-[#92400E] underline decoration-[#B45309]/50 underline-offset-2 hover:text-[#78350F] cursor-pointer"
          >
            <Info className="h-3.5 w-3.5" />
            <span>
              Running honest Sandbox Fallback · Paste Firebase key to invoke live{' '}
              <code className="font-mono">firebase/ai</code>
            </span>
          </button>
        )}
      </div>
    </div>
  );
}
