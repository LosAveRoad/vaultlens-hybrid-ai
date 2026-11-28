import { useRef, type ChangeEvent } from 'react';
import {
  CloudUpload,
  Cpu,
  FileText,
  ImagePlus,
  Loader2,
  Scale,
  Shield,
  ShieldAlert,
  Stethoscope,
  Trash2,
  Zap,
} from 'lucide-react';
import type {
  AttachedEvidence,
  FieldScenario,
  VaultDomain,
} from '../types/vault';

interface IntakePanelProps {
  scenarios: FieldScenario[];
  activeScenarioId: string;
  onSelectScenario: (scenario: FieldScenario) => void;
  documentText: string;
  onChangeDocumentText: (value: string) => void;
  domain: VaultDomain;
  onChangeDomain: (domain: VaultDomain) => void;
  escalationQuestion: string;
  onChangeEscalationQuestion: (value: string) => void;
  evidence: AttachedEvidence | null;
  onAttachEvidence: (evidence: AttachedEvidence | null) => void;
  detectedPiiCount: number;
  effectiveOffline: boolean;
  isRunning: string | null;
  onRunPrivacyShield: () => void;
  onRunHybridTriage: () => void;
  onRunCloudEscalation: () => void;
}

function getDomainIcon(domain: VaultDomain) {
  switch (domain) {
    case 'CLINICAL':
      return <Stethoscope className="h-3.5 w-3.5 shrink-0" />;
    case 'LEGAL_AID':
      return <Scale className="h-3.5 w-3.5 shrink-0" />;
    case 'FIELD_SAFETY':
      return <ShieldAlert className="h-3.5 w-3.5 shrink-0" />;
  }
}

function getShortPrivilegeTag(domain: VaultDomain): string {
  switch (domain) {
    case 'CLINICAL':
      return 'HIPAA';
    case 'LEGAL_AID':
      return 'PRIVILEGE';
    case 'FIELD_SAFETY':
      return 'ZERO-LEAK';
  }
}

export function IntakePanel({
  scenarios,
  activeScenarioId,
  onSelectScenario,
  documentText,
  onChangeDocumentText,
  domain,
  onChangeDomain,
  escalationQuestion,
  onChangeEscalationQuestion,
  evidence,
  onAttachEvidence,
  detectedPiiCount,
  effectiveOffline,
  isRunning,
  onRunPrivacyShield,
  onRunHybridTriage,
  onRunCloudEscalation,
}: IntakePanelProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) return;

    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      const base64Data = dataUrl.includes(',') ? dataUrl.split(',')[1] : '';
      const img = new Image();
      img.onload = () => {
        onAttachEvidence({
          fileName: file.name,
          mimeType: file.type,
          sizeBytes: file.size,
          dataUrl,
          base64Data,
          width: img.width,
          height: img.height,
        });
      };
      img.onerror = () => {
        onAttachEvidence({
          fileName: file.name,
          mimeType: file.type,
          sizeBytes: file.size,
          dataUrl,
          base64Data,
        });
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
    event.target.value = '';
  };

  const docBytes = new TextEncoder().encode(documentText).length;

  return (
    <section
      aria-label="Field Intake Panel"
      className="flex flex-col gap-2.5 rounded-xl border border-[#DFDCD3] bg-white p-3.5 shadow-[0_1px_2px_rgba(15,20,25,0.04)]"
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-2 border-b border-[#ECE9E1] pb-2">
        <div>
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="font-mono text-[10px] font-semibold uppercase tracking-widest text-[#5B6773] whitespace-nowrap">
              01 · LOCAL INTAKE
            </span>
            <span className="rounded bg-[#F2F0EA] px-1.5 py-0.5 font-mono text-[9.5px] text-[#4A5561] whitespace-nowrap shrink-0">
              RAM-ONLY RAW BUFFER
            </span>
          </div>
          <h2 className="mt-0.5 text-[15px] font-semibold leading-tight text-[#14191F]">
            Sensitive Field Document
          </h2>
        </div>
        <div className="shrink-0 text-right font-mono text-[10.5px] leading-tight text-[#5B6773] tabular-nums">
          <div className="whitespace-nowrap">{docBytes} B raw</div>
          <div className="whitespace-nowrap font-medium text-[#C22E2E]">
            {detectedPiiCount} PII detected
          </div>
        </div>
      </div>

      {/* Scenario Switcher — Zero Truncation */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#5B6773] whitespace-nowrap">
            Load Field Scenario
          </span>
          <div className="flex items-center gap-1 shrink-0">
            {(['CLINICAL', 'LEGAL_AID', 'FIELD_SAFETY'] as VaultDomain[]).map(
              (d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => onChangeDomain(d)}
                  className={`rounded px-1.5 py-0.5 font-mono text-[9px] font-medium whitespace-nowrap shrink-0 transition cursor-pointer ${
                    domain === d
                      ? 'bg-[#14191F] text-white'
                      : 'bg-[#F2F0EA] text-[#5B6773] hover:bg-[#E7E4DC]'
                  }`}
                >
                  {d.replace('_', ' ')}
                </button>
              ),
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-1.5">
          {scenarios.map((scenario) => {
            const active = scenario.id === activeScenarioId;
            return (
              <button
                key={scenario.id}
                type="button"
                onClick={() => onSelectScenario(scenario)}
                className={`group flex flex-col gap-0.5 rounded-lg border px-2.5 py-1.5 text-left transition cursor-pointer ${
                  active
                    ? 'border-[#14191F] bg-[#F7F6F2] shadow-2xs'
                    : 'border-[#E6E3DB] bg-white hover:border-[#C7C2B6] hover:bg-[#FAF9F6]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-[#14191F]">
                    <span className="text-[#0D7A5F]">
                      {getDomainIcon(scenario.domain)}
                    </span>
                    <span>{scenario.title}</span>
                  </div>
                  <span className="shrink-0 whitespace-nowrap rounded border border-[#DFDCD3] bg-white px-1.5 py-0.5 font-mono text-[9px] font-semibold text-[#4A5561]">
                    {getShortPrivilegeTag(scenario.domain)}
                  </span>
                </div>
                <p className="text-[11px] leading-snug text-[#5B6773]">
                  {scenario.subtitle}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Editable Intake Textarea — Tightened for above-the-fold controls at 1440x900 */}
      <div className="flex flex-col gap-1">
        <label
          htmlFor="vaultlens-intake-text"
          className="flex items-center justify-between gap-2 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#5B6773]"
        >
          <span className="inline-flex items-center gap-1.5">
            <FileText className="h-3 w-3 shrink-0" />
            Raw Intake Note (Never Sent Unredacted)
          </span>
          <span className="text-[10px] font-normal normal-case text-[#5B6773] whitespace-nowrap">
            Edit live
          </span>
        </label>
        <textarea
          id="vaultlens-intake-text"
          value={documentText}
          onChange={(e) => onChangeDocumentText(e.target.value)}
          rows={7}
          spellCheck={false}
          className="h-36 w-full resize-y rounded-lg border border-[#DCD8CE] bg-[#FAF9F6] p-2.5 font-mono text-[11.5px] leading-snug text-[#14191F] outline-none transition focus:border-[#0D7A5F] focus:bg-white focus:ring-2 focus:ring-[#0D7A5F]/15"
          placeholder="Paste clinical notes, legal eviction notices, or field incident logs containing sensitive PII..."
        />
      </div>

      {/* Compact Multimodal Field Evidence Upload */}
      <div className="rounded-lg border border-dashed border-[#D3CFC4] bg-[#FAF9F6] px-2.5 py-2">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-[11.5px] font-semibold text-[#14191F]">
              <ImagePlus className="h-3.5 w-3.5 shrink-0 text-[#B45309]" />
              <span>Multimodal Evidence Photo (Optional)</span>
            </div>
            <p className="text-[10.5px] leading-snug text-[#5B6773]">
              ECG, lease notice, or sensor photo · auto-queued if offline
            </p>
          </div>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleFileChange}
            className="hidden"
          />
          {!evidence ? (
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="shrink-0 whitespace-nowrap rounded-md border border-[#CFCBC0] bg-white px-2.5 py-1 font-mono text-[10.5px] font-medium text-[#14191F] transition hover:border-[#14191F] cursor-pointer"
            >
              Attach Image
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onAttachEvidence(null)}
              className="inline-flex shrink-0 whitespace-nowrap items-center gap-1 rounded-md border border-red-200 bg-red-50 px-2 py-1 font-mono text-[10.5px] text-[#C22E2E] hover:bg-red-100 cursor-pointer"
            >
              <Trash2 className="h-3 w-3" />
              Remove
            </button>
          )}
        </div>

        {evidence && (
          <div className="mt-2 flex items-center gap-2.5 rounded-md border border-[#E5E2DA] bg-white p-1.5">
            <img
              src={evidence.dataUrl}
              alt={evidence.fileName}
              className="h-10 w-10 rounded object-cover border border-[#E2DFD7]"
            />
            <div className="min-w-0 flex-1 font-mono text-[10.5px]">
              <div className="font-semibold text-[#14191F] break-all">
                {evidence.fileName}
              </div>
              <div className="text-[#5B6773] whitespace-nowrap">
                {(evidence.sizeBytes / 1024).toFixed(1)} KB · {evidence.mimeType}
                {evidence.width && evidence.height
                  ? ` · ${evidence.width}×${evidence.height}`
                  : ''}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Escalation Prompt */}
      <div className="space-y-1">
        <label
          htmlFor="vaultlens-escalation-q"
          className="block font-mono text-[10px] font-semibold uppercase tracking-wider text-[#5B6773]"
        >
          Cloud Deep-Escalation Question (Sanitized Only)
        </label>
        <input
          id="vaultlens-escalation-q"
          type="text"
          value={escalationQuestion}
          onChange={(e) => onChangeEscalationQuestion(e.target.value)}
          className="w-full rounded-lg border border-[#DCD8CE] bg-white px-2.5 py-1.5 text-[11.5px] text-[#14191F] outline-none transition focus:border-[#B45309] focus:ring-2 focus:ring-[#B45309]/15"
        />
      </div>

      {/* 3-Stage Hybrid Inference Action Triggers — Visible above fold at 1440x900 */}
      <div className="space-y-1.5 border-t border-[#ECE9E1] pt-2.5">
        <div className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#5B6773]">
          Execute Firebase AI Logic Hybrid Pipeline
        </div>

        {/* Action 1: ONLY_ON_DEVICE */}
        <button
          type="button"
          disabled={Boolean(isRunning) || !documentText.trim()}
          onClick={onRunPrivacyShield}
          className="flex w-full items-center justify-between gap-2 rounded-lg border border-[#0D7A5F] bg-[#0D7A5F] px-3 py-2 text-left text-white shadow-xs transition hover:bg-[#0A644E] disabled:opacity-50 cursor-pointer"
        >
          <div className="flex items-center gap-2 min-w-0">
            {isRunning === 'PRIVACY_SHIELD' ? (
              <Loader2 className="h-4 w-4 shrink-0 animate-spin" />
            ) : (
              <Shield className="h-4 w-4 shrink-0" />
            )}
            <div className="min-w-0">
              <div className="text-xs font-semibold leading-tight">
                1. Run Privacy Shield (ONLY_ON_DEVICE)
              </div>
              <div className="font-mono text-[10px] leading-tight text-emerald-100">
                Strict local PII scrub + triage · 0 B off-device
              </div>
            </div>
          </div>
          <span className="shrink-0 whitespace-nowrap rounded bg-white/15 px-1.5 py-0.5 font-mono text-[10px] font-semibold tabular-nums">
            0 B
          </span>
        </button>

        {/* Action 2: PREFER_ON_DEVICE */}
        <button
          type="button"
          disabled={Boolean(isRunning) || !documentText.trim()}
          onClick={onRunHybridTriage}
          className="flex w-full items-center justify-between gap-2 rounded-lg border border-[#14191F] bg-[#14191F] px-3 py-2 text-left text-white shadow-xs transition hover:bg-[#232C35] disabled:opacity-50 cursor-pointer"
        >
          <div className="flex items-center gap-2 min-w-0">
            {isRunning === 'HYBRID_TRIAGE' ? (
              <Loader2 className="h-4 w-4 shrink-0 animate-spin" />
            ) : (
              <Cpu className="h-4 w-4 shrink-0 text-emerald-300" />
            )}
            <div className="min-w-0">
              <div className="text-xs font-semibold leading-tight">
                2. Adaptive Hybrid Triage (PREFER_ON_DEVICE)
              </div>
              <div className="font-mono text-[10px] leading-tight text-slate-300">
                Nano local first → auto Cloud Gemini fallback
              </div>
            </div>
          </div>
          <Zap className="h-3.5 w-3.5 shrink-0 text-amber-300" />
        </button>

        {/* Action 3: ONLY_IN_CLOUD with Offline Queue */}
        <button
          type="button"
          disabled={Boolean(isRunning) || !documentText.trim()}
          onClick={onRunCloudEscalation}
          className={`flex w-full items-center justify-between gap-2 rounded-lg border px-3 py-2 text-left shadow-xs transition disabled:opacity-50 cursor-pointer ${
            effectiveOffline
              ? 'border-[#1D4ED8] bg-[#EFF6FF] text-[#1E3A8A] hover:bg-[#DBEAFE]'
              : 'border-[#B45309] bg-[#FFFBEB] text-[#78350F] hover:bg-[#FEF3C7]'
          }`}
        >
          <div className="flex items-center gap-2 min-w-0">
            {isRunning === 'CLOUD_ESCALATION' ? (
              <Loader2 className="h-4 w-4 shrink-0 animate-spin" />
            ) : (
              <CloudUpload className="h-4 w-4 shrink-0" />
            )}
            <div className="min-w-0">
              <div className="text-xs font-semibold leading-tight">
                {effectiveOffline
                  ? '3. Queue Redacted Escalation (Offline Outbox)'
                  : '3. Deep Escalate Redacted Payload (ONLY_IN_CLOUD)'}
              </div>
              <div className="font-mono text-[10px] leading-tight opacity-85">
                {effectiveOffline
                  ? 'IndexedDB outbox · auto-flushes on reconnect'
                  : 'Asserts 0 raw PII leak → Cloud Gemini + photo'}
              </div>
            </div>
          </div>
          <span className="shrink-0 whitespace-nowrap rounded border border-current/25 px-1.5 py-0.5 font-mono text-[10px] font-semibold">
            {effectiveOffline ? 'QUEUE' : 'CLOUD'}
          </span>
        </button>
      </div>
    </section>
  );
}
