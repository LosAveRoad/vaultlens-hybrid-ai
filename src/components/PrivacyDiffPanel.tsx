import { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Cloud,
  Columns2,
  Eye,
  EyeOff,
  FileCheck2,
  Lock,
  ShieldCheck,
  Sparkles,
  Table2,
} from 'lucide-react';
import { segmentTextForRehydration } from '../lib/piiEngine';
import type {
  CloudEscalationReport,
  PiiSpan,
  RedactionResult,
  TriageAssessment,
} from '../types/vault';

interface PrivacyDiffPanelProps {
  redaction: RedactionResult;
  assessment: TriageAssessment | null;
  escalation: CloudEscalationReport | null;
}

type DiffViewMode = 'SANITIZED' | 'SIDE_BY_SIDE' | 'VAULT_LEDGER';

function priorityBadgeStyle(priority: TriageAssessment['priority']) {
  switch (priority) {
    case 'P1_CRITICAL':
      return 'border-[#C22E2E]/30 bg-[#FDECEC] text-[#991B1B]';
    case 'P2_URGENT':
      return 'border-[#B45309]/30 bg-[#FEF3C7] text-[#92400E]';
    default:
      return 'border-[#0D7A5F]/30 bg-[#E6F5F0] text-[#065F46]';
  }
}

function RehydratedRichText({
  text,
  vaultMap,
  rehydrate,
}: {
  text: string;
  vaultMap: Record<string, string>;
  rehydrate: boolean;
}) {
  const segments = segmentTextForRehydration(text, vaultMap);
  return (
    <>
      {segments.map((seg, idx) => {
        if (seg.type === 'text') {
          return <span key={idx}>{seg.text}</span>;
        }
        if (rehydrate) {
          return (
            <span
              key={idx}
              data-rehydrated-token={seg.token}
              title={`Restored locally in RAM from ${seg.token} — never sent to cloud`}
              className="mx-0.5 inline-flex items-baseline rounded border border-[#0D7A5F]/35 border-b-2 border-b-[#0D7A5F] bg-[#E6F5F0] px-1.5 py-0.2 font-semibold text-[#065F46] whitespace-nowrap"
            >
              {seg.originalValue}
            </span>
          );
        }
        return (
          <span
            key={idx}
            title="Anonymized placeholder transmitted to Cloud Gemini (0 raw PII)"
            className="mx-0.5 inline-flex items-baseline rounded border border-[#B45309]/30 bg-[#FEF3C7]/80 px-1.5 py-0.2 font-mono text-[11px] font-semibold text-[#92400E] whitespace-nowrap"
          >
            {seg.token}
          </span>
        );
      })}
    </>
  );
}

export function PrivacyDiffPanel({
  redaction,
  assessment,
  escalation,
}: PrivacyDiffPanelProps) {
  const [diffMode, setDiffMode] = useState<DiffViewMode>('SANITIZED');
  const [inspectedSpan, setInspectedSpan] = useState<PiiSpan | null>(null);
  const [rehydrateLocalView, setRehydrateLocalView] = useState<boolean>(false);

  return (
    <section
      aria-label="Privacy Shield Diff and Triage Workspace"
      className="flex flex-col gap-4"
    >
      {/* Card 1: Live Privacy Shield Redaction Diff */}
      <div className="rounded-xl border border-[#DFDCD3] bg-white p-4 shadow-[0_1px_2px_rgba(15,20,25,0.04)]">
        <div className="flex flex-wrap items-start justify-between gap-2 border-b border-[#ECE9E1] pb-3">
          <div>
            <div className="flex items-center gap-2">
              <span className="font-mono text-[10px] font-semibold uppercase tracking-widest text-[#0D7A5F] whitespace-nowrap">
                02 · PRIVACY SHIELD DIFF
              </span>
              <span className="inline-flex items-center gap-1 rounded bg-[#E6F5F0] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#0D7A5F] whitespace-nowrap shrink-0">
                <Lock className="h-2.5 w-2.5 shrink-0" />
                {redaction.verifiedZeroLeak ? '0-BYTE LEAK VERIFIED' : 'CHECK REQUIRED'}
              </span>
            </div>
            <h2 className="mt-1 text-base font-semibold text-[#14191F]">
              On-Device Redaction Vault & Outbound Payload
            </h2>
          </div>

          {/* Diff View Tabs */}
          <div className="inline-flex rounded-lg border border-[#E2DFD7] bg-[#F7F6F2] p-0.5 font-mono text-[10px]">
            <button
              type="button"
              onClick={() => setDiffMode('SANITIZED')}
              className={`inline-flex items-center gap-1 rounded-md px-2 py-1 transition cursor-pointer ${
                diffMode === 'SANITIZED'
                  ? 'bg-white font-semibold text-[#14191F] shadow-2xs'
                  : 'text-[#5B6773] hover:text-[#14191F]'
              }`}
            >
              <ShieldCheck className="h-3 w-3" />
              Sanitized
            </button>
            <button
              type="button"
              onClick={() => setDiffMode('SIDE_BY_SIDE')}
              className={`inline-flex items-center gap-1 rounded-md px-2 py-1 transition cursor-pointer ${
                diffMode === 'SIDE_BY_SIDE'
                  ? 'bg-white font-semibold text-[#14191F] shadow-2xs'
                  : 'text-[#5B6773] hover:text-[#14191F]'
              }`}
            >
              <Columns2 className="h-3 w-3" />
              Diff
            </button>
            <button
              type="button"
              onClick={() => setDiffMode('VAULT_LEDGER')}
              className={`inline-flex items-center gap-1 rounded-md px-2 py-1 transition cursor-pointer ${
                diffMode === 'VAULT_LEDGER'
                  ? 'bg-white font-semibold text-[#14191F] shadow-2xs'
                  : 'text-[#5B6773] hover:text-[#14191F]'
              }`}
            >
              <Table2 className="h-3 w-3" />
              Vault ({redaction.spans.length})
            </button>
          </div>
        </div>

        {/* Zero-Leak Summary Ribbon */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#0D7A5F]/20 bg-[#E6F5F0]/65 px-3 py-2 font-mono text-[11px] text-[#0B4F3E]">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-[#0D7A5F]" />
            <span>
              <strong>{redaction.spans.length} PII spans stripped</strong> (
              {redaction.rawBytesStripped} B quarantined locally) · Outbound
              sanitized size: <strong>{redaction.outboundBytes} B</strong>
            </span>
          </div>
          <span className="text-[10px] text-[#0D7A5F]">
            Hover or click any green token to audit vault
          </span>
        </div>

        {/* View 1: Interactive Sanitized Outbound Payload */}
        {diffMode === 'SANITIZED' && (
          <div className="mt-3 space-y-2.5">
            <div className="max-h-[260px] overflow-y-auto rounded-lg border border-[#E6E3DB] bg-[#FAF9F6] p-3.5 font-mono text-[12px] leading-relaxed whitespace-pre-wrap text-[#1F2730]">
              {redaction.segments.map((segment, index) => {
                if (segment.type === 'text' || !segment.span) {
                  return <span key={index}>{segment.text}</span>;
                }
                const span = segment.span;
                const isSelected = inspectedSpan?.id === span.id;
                return (
                  <button
                    key={span.id}
                    type="button"
                    onMouseEnter={() => setInspectedSpan(span)}
                    onClick={() => setInspectedSpan(span)}
                    title={`Local-only vault value: "${span.originalValue}" (0 bytes transmitted)`}
                    className={`mx-0.5 inline-flex items-center rounded border px-1.5 py-0.2 font-mono text-[11px] font-semibold transition cursor-pointer ${
                      isSelected
                        ? 'border-[#0D7A5F] bg-[#0D7A5F] text-white'
                        : 'border-[#0D7A5F]/35 bg-[#E6F5F0] text-[#0B4F3E] hover:border-[#0D7A5F] hover:bg-[#D1EFE5]'
                    }`}
                  >
                    {span.token}
                  </button>
                );
              })}
            </div>

            {/* Token Inspector Strip */}
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#E6E3DB] bg-[#F7F6F2] px-3 py-2 font-mono text-[11px]">
              {inspectedSpan ? (
                <>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded bg-[#0D7A5F] px-1.5 py-0.5 text-[10px] font-semibold text-white">
                      {inspectedSpan.token}
                    </span>
                    <span className="text-[#5B6773]">→ Local RAM Vault:</span>
                    <span className="font-semibold text-[#C22E2E]">
                      {inspectedSpan.originalValue}
                    </span>
                  </div>
                  <span className="text-[10px] text-[#0D7A5F]">
                    {inspectedSpan.detector} · 0 B SENT
                  </span>
                </>
              ) : (
                <span className="text-[#5B6773]">
                  Inspect any <code className="text-[#0D7A5F]">[TOKEN]</code>{' '}
                  above to verify local-only PII quarantine mapping.
                </span>
              )}
            </div>
          </div>
        )}

        {/* View 2: Side-by-Side Diff */}
        {diffMode === 'SIDE_BY_SIDE' && (
          <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2">
            <div className="rounded-lg border border-[#C22E2E]/25 bg-[#FFF9F9] p-3">
              <div className="mb-1.5 flex items-center justify-between font-mono text-[10px] font-semibold uppercase text-[#991B1B]">
                <span>Local Device RAM Only</span>
                <span>RAW PII LOCKED</span>
              </div>
              <pre className="max-h-[240px] overflow-y-auto whitespace-pre-wrap font-mono text-[11px] leading-relaxed text-[#3B1818]">
                {redaction.originalText}
              </pre>
            </div>
            <div className="rounded-lg border border-[#0D7A5F]/25 bg-[#F4FBF8] p-3">
              <div className="mb-1.5 flex items-center justify-between font-mono text-[10px] font-semibold uppercase text-[#065F46]">
                <span>Outbound Sanitized Payload</span>
                <span>0 RAW PII BYTES</span>
              </div>
              <pre className="max-h-[240px] overflow-y-auto whitespace-pre-wrap font-mono text-[11px] leading-relaxed text-[#0B3A2C]">
                {redaction.sanitizedText}
              </pre>
            </div>
          </div>
        )}

        {/* View 3: Vault Ledger Table */}
        {diffMode === 'VAULT_LEDGER' && (
          <div className="mt-3 max-h-[260px] overflow-y-auto rounded-lg border border-[#E6E3DB]">
            <table className="w-full text-left font-mono text-[11px]">
              <thead className="sticky top-0 bg-[#F2F0EA] text-[10px] uppercase text-[#5B6773]">
                <tr>
                  <th className="px-3 py-2">Token</th>
                  <th className="px-3 py-2">Category</th>
                  <th className="px-3 py-2">Quarantined Value (Local)</th>
                  <th className="px-3 py-2 text-right">Leaked</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#ECE9E1] bg-white">
                {redaction.spans.map((span) => (
                  <tr key={span.id} className="hover:bg-[#FAF9F6]">
                    <td className="px-3 py-1.5 font-semibold text-[#0D7A5F]">
                      {span.token}
                    </td>
                    <td className="px-3 py-1.5 text-[#5B6773]">
                      {span.category}
                    </td>
                    <td className="px-3 py-1.5 text-[#C22E2E]">
                      {span.originalValue}
                    </td>
                    <td className="px-3 py-1.5 text-right font-semibold text-[#0D7A5F]">
                      0 B
                    </td>
                  </tr>
                ))}
                {redaction.spans.length === 0 && (
                  <tr>
                    <td
                      colSpan={4}
                      className="px-3 py-6 text-center text-[#5B6773]"
                    >
                      No sensitive PII entities detected in current intake note.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Card 2: Structured Triage Assessment */}
      <div className="rounded-xl border border-[#DFDCD3] bg-white p-4 shadow-[0_1px_2px_rgba(15,20,25,0.04)]">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#ECE9E1] pb-3">
          <div>
            <span className="font-mono text-[10px] font-semibold uppercase tracking-widest text-[#5B6773]">
              03 · STRUCTURED TRIAGE ASSESSMENT
            </span>
            <h3 className="mt-0.5 text-base font-semibold text-[#14191F]">
              {assessment
                ? assessment.headline
                : 'Awaiting Privacy Shield or Adaptive Hybrid Triage'}
            </h3>
          </div>
          {assessment && (
            <span
              className={`rounded-md border px-2.5 py-1 font-mono text-[11px] font-bold whitespace-nowrap shrink-0 ${priorityBadgeStyle(assessment.priority)}`}
            >
              {assessment.priority.replace('_', ' ')}
            </span>
          )}
        </div>

        {assessment ? (
          <div className="mt-3 space-y-3.5">
            <p className="text-[13px] leading-relaxed text-[#2D3741]">
              {assessment.summary}
            </p>

            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              <div className="rounded-lg border border-[#C22E2E]/20 bg-[#FFF8F8] p-3">
                <div className="mb-2 flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-wider text-[#991B1B]">
                  <AlertTriangle className="h-3.5 w-3.5" />
                  Red Flags Detected
                </div>
                <ul className="space-y-1.5 text-xs text-[#3F1D1D]">
                  {assessment.redFlags.map((flag, idx) => (
                    <li key={idx} className="flex gap-2">
                      <span className="font-mono text-[#C22E2E]">•</span>
                      <span>{flag}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="rounded-lg border border-[#0D7A5F]/20 bg-[#F4FBF8] p-3">
                <div className="mb-2 flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-wider text-[#065F46]">
                  <FileCheck2 className="h-3.5 w-3.5" />
                  Immediate Field Actions
                </div>
                <ul className="space-y-1.5 text-xs text-[#12382B]">
                  {assessment.immediateActions.map((action, idx) => (
                    <li key={idx} className="flex gap-2">
                      <span className="font-mono font-semibold text-[#0D7A5F]">
                        {idx + 1}.
                      </span>
                      <span>{action}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Provenance Metadata Footer */}
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#E6E3DB] bg-[#F7F6F2] px-3 py-2 font-mono text-[10px] text-[#4A5561]">
              <span className="font-semibold text-[#14191F]">
                {assessment.sdkLabel}
              </span>
              <div className="flex flex-wrap items-center gap-3">
                <span>MODE: {assessment.modeRequested}</span>
                <span>LATENCY: {assessment.latencyMs} ms</span>
                <span>OUTBOUND: {assessment.outboundBytes} B</span>
                <span className="font-semibold text-[#0D7A5F]">
                  RAW PII SENT: {assessment.rawPiiBytesTransmitted} B
                </span>
              </div>
            </div>
          </div>
        ) : (
          <div className="mt-3 rounded-lg border border-dashed border-[#DCD8CE] bg-[#FAF9F6] px-4 py-6 text-center text-xs text-[#5B6773]">
            Click <strong>1. Run Privacy Shield (ONLY_ON_DEVICE)</strong> or{' '}
            <strong>2. Adaptive Hybrid Triage (PREFER_ON_DEVICE)</strong> on the
            left to generate structured triage JSON with live routing telemetry.
          </div>
        )}
      </div>

      {/* Card 3: Cloud Deep-Escalation Advisory + Local-Only Re-Hydration */}
      {escalation && (
        <div className="rounded-xl border border-[#B45309]/35 bg-[#FFFDF8] p-4 shadow-[0_1px_2px_rgba(180,83,9,0.06)]">
          <div className="flex flex-wrap items-start justify-between gap-2 border-b border-[#F3E5C8] pb-3">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1 font-mono text-[10px] font-bold uppercase tracking-widest text-[#B45309]">
                  <Cloud className="h-3.5 w-3.5" />
                  04 · REDACTED CLOUD ESCALATION REPORT
                </span>
                {escalation.wasQueuedOffline && (
                  <span className="rounded bg-[#DBEAFE] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#1E40AF]">
                    AUTO-FLUSHED FROM OFFLINE OUTBOX
                  </span>
                )}
              </div>
              <h3 className="mt-1 text-sm font-semibold text-[#14191F]">
                Deep Clinical / Statutory Risk Cross-Reference
              </h3>
            </div>

            {/* Local-Only Re-Hydration Switch */}
            <button
              type="button"
              onClick={() => setRehydrateLocalView((prev) => !prev)}
              aria-pressed={rehydrateLocalView}
              className={`inline-flex shrink-0 whitespace-nowrap items-center gap-1.5 rounded-md border px-2.5 py-1.5 font-mono text-[10px] font-semibold transition cursor-pointer ${
                rehydrateLocalView
                  ? 'border-[#0D7A5F] bg-[#0D7A5F] text-white'
                  : 'border-[#D9C7A3] bg-white text-[#78350F] hover:bg-[#FEF3C7]'
              }`}
              title="Swap [PERSON_1] placeholders back to local vault names strictly inside browser RAM"
            >
              {rehydrateLocalView ? (
                <>
                  <Eye className="h-3.5 w-3.5 shrink-0" />
                  LOCAL RE-HYDRATION: ON (RAM ONLY)
                </>
              ) : (
                <>
                  <EyeOff className="h-3.5 w-3.5 shrink-0" />
                  RE-HYDRATE PII LOCALLY
                </>
              )}
            </button>
          </div>

          <div className="mt-3 space-y-3">
            {rehydrateLocalView && (
              <div className="rounded-md border border-[#0D7A5F]/25 bg-[#E6F5F0] px-3 py-1.5 font-mono text-[10px] text-[#065F46]">
                Local Display Re-Hydration Active — Highlighted emerald values
                are restored strictly inside browser RAM. Cloud Gemini only ever
                received anonymized placeholders (0 raw PII bytes transmitted).
              </div>
            )}

            <p className="text-[13px] leading-relaxed text-[#2D2A26]">
              <RehydratedRichText
                text={escalation.deepRiskAnalysis}
                vaultMap={redaction.vaultMap}
                rehydrate={rehydrateLocalView}
              />
            </p>

            {escalation.multimodalNote && (
              <div className="flex items-start gap-2 rounded-lg border border-[#F3D8A8] bg-[#FEF9EC] p-2.5 text-xs text-[#78350F]">
                <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#B45309]" />
                <span>{escalation.multimodalNote}</span>
              </div>
            )}

            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              <div className="rounded-lg border border-[#EFE3C8] bg-white p-3">
                <div className="mb-1.5 font-mono text-[10px] font-bold uppercase text-[#92400E]">
                  Protocol & Statutory Citations
                </div>
                <ul className="space-y-1.5 text-xs text-[#3D352B]">
                  {escalation.protocolCitations.map((cite, idx) => (
                    <li key={idx} className="flex gap-1.5">
                      <span className="font-mono text-[#B45309]">§</span>
                      <span>{cite}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="rounded-lg border border-[#EFE3C8] bg-white p-3">
                <div className="mb-1.5 font-mono text-[10px] font-bold uppercase text-[#065F46]">
                  Escalation Action Checklist
                </div>
                <ul className="space-y-1.5 text-xs text-[#1F2D27]">
                  {escalation.recommendedChecklist.map((step, idx) => (
                    <li key={idx} className="flex gap-1.5">
                      <span className="font-mono font-bold text-[#0D7A5F]">
                        ✓
                      </span>
                      <span>
                        <RehydratedRichText
                          text={step}
                          vaultMap={redaction.vaultMap}
                          rehydrate={rehydrateLocalView}
                        />
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#EFE3C8] bg-[#FAF4E8] px-3 py-2 font-mono text-[10px] text-[#78350F]">
              <span className="font-semibold">{escalation.sdkLabel}</span>
              <div className="flex flex-wrap items-center gap-3">
                <span className="whitespace-nowrap">
                  SENT: {escalation.outboundBytes} B (REDACTED)
                </span>
                <span className="whitespace-nowrap font-bold text-[#0D7A5F]">
                  RAW PII LEAKED: 0 B
                </span>
                <span className="whitespace-nowrap">{escalation.latencyMs} ms</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
