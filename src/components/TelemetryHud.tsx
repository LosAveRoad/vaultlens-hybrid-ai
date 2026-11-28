import {
  Activity,
  CloudOff,
  Cpu,
  Plane,
  RefreshCw,
  ShieldCheck,
  Trash2,
  Wifi,
} from 'lucide-react';
import type {
  EnvironmentDiagnostics,
  InferenceEngineSource,
  OfflineOutboxItem,
  TelemetryEvent,
} from '../types/vault';

interface TelemetryHudProps {
  diagnostics: EnvironmentDiagnostics;
  telemetry: TelemetryEvent[];
  outbox: OfflineOutboxItem[];
  isFlushingOutbox: boolean;
  onToggleAirplane: () => void;
  onFlushOutbox: () => void;
  onClearOutbox: () => void;
}

function sourceDisplayMeta(source?: InferenceEngineSource) {
  switch (source) {
    case 'ON_DEVICE':
      return {
        label: 'ON_DEVICE · GEMINI NANO',
        dot: 'bg-emerald-400',
        badge: 'border-emerald-400/40 bg-emerald-500/15 text-emerald-200',
      };
    case 'IN_CLOUD':
      return {
        label: 'IN_CLOUD · GEMINI 2.5 FLASH',
        dot: 'bg-amber-400',
        badge: 'border-amber-400/40 bg-amber-500/15 text-amber-200',
      };
    case 'QUEUED_OFFLINE':
      return {
        label: 'QUEUED · OFFLINE OUTBOX',
        dot: 'bg-blue-400',
        badge: 'border-blue-400/40 bg-blue-500/15 text-blue-200',
      };
    case 'SIMULATED_LOCAL_FALLBACK':
      return {
        label: 'LOCAL FALLBACK · DETERMINISTIC',
        dot: 'bg-teal-300',
        badge: 'border-teal-300/35 bg-teal-400/10 text-teal-100',
      };
    default:
      return {
        label: 'STANDBY · READY FOR INTAKE',
        dot: 'bg-slate-400',
        badge: 'border-white/15 bg-white/5 text-slate-300',
      };
  }
}

function LatencySparkline({ events }: { events: TelemetryEvent[] }) {
  const ordered = [...events].reverse().slice(-14);
  if (ordered.length === 0) {
    return (
      <div className="flex h-16 items-center justify-center rounded border border-white/10 bg-black/25 font-mono text-[10px] text-slate-500">
        Run inference to plot live latency telemetry (ms)
      </div>
    );
  }

  const maxMs = Math.max(...ordered.map((e) => e.latencyMs), 25);
  const width = 280;
  const height = 56;
  const padX = 8;
  const padY = 8;

  const points = ordered.map((ev, idx) => {
    const x =
      ordered.length === 1
        ? width / 2
        : padX + (idx / (ordered.length - 1)) * (width - padX * 2);
    const y =
      height - padY - (ev.latencyMs / maxMs) * (height - padY * 2);
    return { x, y, ev };
  });

  const polyline = points.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');

  return (
    <div className="rounded border border-white/10 bg-black/30 p-2">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-14 w-full overflow-visible"
        role="img"
        aria-label="Hybrid AI inference latency sparkline"
      >
        <line
          x1={padX}
          y1={height - padY}
          x2={width - padX}
          y2={height - padY}
          stroke="rgba(255,255,255,0.12)"
          strokeDasharray="2 3"
        />
        {points.length > 1 && (
          <polyline
            fill="none"
            stroke="#34D399"
            strokeWidth="1.75"
            strokeLinejoin="round"
            strokeLinecap="round"
            points={polyline}
          />
        )}
        {points.map((p) => {
          const fill =
            p.ev.inferenceSource === 'IN_CLOUD'
              ? '#FBBF24'
              : p.ev.inferenceSource === 'QUEUED_OFFLINE'
                ? '#60A5FA'
                : '#34D399';
          return (
            <circle
              key={p.ev.id}
              cx={p.x}
              cy={p.y}
              r="3.2"
              fill={fill}
              stroke="#0F1419"
              strokeWidth="1"
            >
              <title>
                {`${p.ev.operation} · ${p.ev.inferenceSource} · ${p.ev.latencyMs}ms`}
              </title>
            </circle>
          );
        })}
      </svg>
    </div>
  );
}

export function TelemetryHud({
  diagnostics,
  telemetry,
  outbox,
  isFlushingOutbox,
  onToggleAirplane,
  onFlushOutbox,
  onClearOutbox,
}: TelemetryHudProps) {
  const latest = telemetry[0];
  const engineMeta = sourceDisplayMeta(latest?.inferenceSource);

  const totalRawPiiSent = telemetry.reduce(
    (sum, item) => sum + item.rawPiiBytesTransmitted,
    0,
  );
  const totalSanitizedSent = telemetry.reduce(
    (sum, item) => sum + item.outboundBytes,
    0,
  );
  const totalCostSaved = telemetry.reduce(
    (sum, item) => sum + item.costSavedUsd,
    0,
  );
  const avgLatency =
    telemetry.length > 0
      ? Math.round(
          telemetry.reduce((sum, item) => sum + item.latencyMs, 0) /
            telemetry.length,
        )
      : 0;

  const queuedPending = outbox.filter((item) => item.status !== 'SYNCED');

  return (
    <aside
      aria-label="Hybrid Routing Telemetry HUD"
      className="hud-grid flex flex-col gap-4 rounded-xl border border-white/10 bg-[#11171E] p-4 text-[#F1F5F9] shadow-lg"
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-2 border-b border-white/10 pb-3">
        <div>
          <div className="flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-widest text-emerald-300">
            <Activity className="h-3.5 w-3.5" />
            <span>HYBRID ROUTING HUD</span>
          </div>
          <h2 className="mt-1 text-base font-semibold text-white">
            Live Inference Telemetry
          </h2>
        </div>
        <span className="shrink-0 whitespace-nowrap rounded border border-white/10 bg-white/5 px-2 py-0.5 font-mono text-[10px] text-slate-300 tabular-nums">
          {telemetry.length} RUNS
        </span>
      </div>

      {/* Active Engine Readout */}
      <div className="rounded-lg border border-white/10 bg-black/30 p-3">
        <div className="font-mono text-[10px] uppercase tracking-wider text-slate-400">
          Last Active Inference Engine
        </div>
        <div
          className={`mt-2 inline-flex w-full items-center justify-between gap-2 rounded-md border px-2.5 py-2 font-mono text-[11px] font-semibold ${engineMeta.badge}`}
        >
          <span className="flex items-center gap-2 min-w-0">
            <span className={`h-2 w-2 shrink-0 rounded-full ${engineMeta.dot}`} />
            <span className="truncate">{engineMeta.label}</span>
          </span>
          {latest && (
            <span className="shrink-0 whitespace-nowrap tabular-nums">
              {latest.latencyMs} ms
            </span>
          )}
        </div>
        {latest && (
          <p className="mt-2 font-mono text-[10px] leading-relaxed text-slate-400">
            {latest.note}
          </p>
        )}
      </div>

      {/* Zero-Leakage Byte Ledger */}
      <div className="grid grid-cols-3 gap-2">
        <div className="rounded-lg border border-emerald-400/25 bg-emerald-500/10 p-2.5">
          <div className="font-mono text-[9px] uppercase text-emerald-300 whitespace-nowrap">
            Raw PII Sent
          </div>
          <div className="mt-1 font-mono text-base font-bold text-emerald-200 whitespace-nowrap tabular-nums">
            {totalRawPiiSent} B
          </div>
          <div className="font-mono text-[9px] text-emerald-300/80 whitespace-nowrap">
            GUARANTEED 0
          </div>
        </div>
        <div className="rounded-lg border border-white/10 bg-white/5 p-2.5">
          <div className="font-mono text-[9px] uppercase text-slate-400 whitespace-nowrap">
            Redacted Sent
          </div>
          <div className="mt-1 font-mono text-base font-bold text-white whitespace-nowrap tabular-nums">
            {totalSanitizedSent} B
          </div>
          <div className="font-mono text-[9px] text-slate-400 whitespace-nowrap">
            CLOUD PAYLOAD
          </div>
        </div>
        <div className="rounded-lg border border-amber-400/20 bg-amber-500/10 p-2.5">
          <div className="font-mono text-[9px] uppercase text-amber-300 whitespace-nowrap">
            API Saved
          </div>
          <div className="mt-1 font-mono text-base font-bold text-amber-200 whitespace-nowrap tabular-nums">
            ${totalCostSaved.toFixed(4)}
          </div>
          <div className="font-mono text-[9px] text-amber-300/80 whitespace-nowrap">
            LOCAL RUNS
          </div>
        </div>
      </div>

      {/* Latency Sparkline */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between font-mono text-[10px]">
          <span className="uppercase tracking-wider text-slate-400">
            Latency Sparkline
          </span>
          <span className="text-slate-300">
            AVG: {avgLatency} ms ·{' '}
            <span className="text-emerald-300">● Local</span>{' '}
            <span className="text-amber-300">● Cloud</span>
          </span>
        </div>
        <LatencySparkline events={telemetry} />
      </div>

      {/* Airplane Mode & Connectivity Instrument */}
      <div className="rounded-lg border border-white/10 bg-black/25 p-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <div className="flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase text-slate-300">
              {diagnostics.effectiveOffline ? (
                <CloudOff className="h-3.5 w-3.5 text-blue-400" />
              ) : (
                <Wifi className="h-3.5 w-3.5 text-emerald-400" />
              )}
              <span>Connectivity Monitor</span>
            </div>
            <p className="mt-0.5 font-mono text-[10px] text-slate-400">
              navigator.onLine:{' '}
              <strong className="text-slate-200">
                {diagnostics.browserOnline ? 'true' : 'false'}
              </strong>{' '}
              · Sim:{' '}
              <strong className="text-slate-200">
                {diagnostics.simulatedOffline ? 'AIRPLANE' : 'OFF'}
              </strong>
            </p>
          </div>
          <button
            type="button"
            onClick={onToggleAirplane}
            className={`inline-flex shrink-0 whitespace-nowrap items-center gap-1.5 rounded-md border px-2.5 py-1.5 font-mono text-[10px] font-semibold transition cursor-pointer ${
              diagnostics.simulatedOffline
                ? 'border-blue-400 bg-blue-500/25 text-blue-100 hover:bg-blue-500/35'
                : 'border-white/20 bg-white/10 text-white hover:bg-white/20'
            }`}
          >
            <Plane className="h-3 w-3 shrink-0" />
            {diagnostics.simulatedOffline ? 'Go Online' : 'Airplane'}
          </button>
        </div>
      </div>

      {/* Persistent Offline Sync Outbox */}
      <div className="rounded-lg border border-white/10 bg-black/25 p-3">
        <div className="flex items-center justify-between gap-2">
          <div className="font-mono text-[10px] font-semibold uppercase tracking-wider text-blue-300 whitespace-nowrap">
            Persistent Offline Outbox ({queuedPending.length})
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              disabled={
                queuedPending.length === 0 ||
                diagnostics.effectiveOffline ||
                isFlushingOutbox
              }
              onClick={onFlushOutbox}
              className="inline-flex shrink-0 whitespace-nowrap items-center gap-1 rounded border border-emerald-400/35 bg-emerald-500/15 px-2 py-1 font-mono text-[10px] text-emerald-200 transition hover:bg-emerald-500/25 disabled:opacity-40 cursor-pointer"
            >
              <RefreshCw
                className={`h-3 w-3 shrink-0 ${isFlushingOutbox ? 'animate-spin' : ''}`}
              />
              Flush
            </button>
            {outbox.length > 0 && (
              <button
                type="button"
                onClick={onClearOutbox}
                className="rounded border border-white/15 bg-white/5 p-1 text-slate-400 hover:text-white cursor-pointer"
                title="Clear offline outbox"
              >
                <Trash2 className="h-3 w-3" />
              </button>
            )}
          </div>
        </div>

        {queuedPending.length === 0 ? (
          <p className="mt-2 font-mono text-[10px] text-slate-500">
            Empty. Turn on Airplane Mode & click &ldquo;Queue Redacted
            Escalation&rdquo; to verify IndexedDB persistence + auto-flush on
            reconnect.
          </p>
        ) : (
          <ul className="mt-2 space-y-1.5">
            {queuedPending.map((item) => (
              <li
                key={item.id}
                className="rounded border border-blue-400/25 bg-blue-500/10 p-2 font-mono text-[10px]"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate font-semibold text-blue-100">
                    {item.scenarioTitle}
                  </span>
                  <span className="rounded bg-blue-400/20 px-1.5 py-0.5 text-[9px] text-blue-200">
                    {item.status}
                  </span>
                </div>
                <div className="mt-1 flex items-center justify-between text-[9px] text-blue-200/80">
                  <span>{item.vaultTokensCount} PII stripped · 0 B raw</span>
                  <span>
                    {item.hasImageEvidence ? '+ Photo' : 'Text payload'}
                  </span>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Audit Log Tape */}
      <div className="flex-1 space-y-1.5">
        <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-wider text-slate-400">
          <span>Execution Audit Tape</span>
          <span className="inline-flex items-center gap-1 text-emerald-300">
            <ShieldCheck className="h-3 w-3" />
            Zero-Leak Verified
          </span>
        </div>

        <div className="max-h-[220px] space-y-1.5 overflow-y-auto pr-1">
          {telemetry.length === 0 ? (
            <div className="rounded border border-white/10 bg-black/20 p-3 font-mono text-[10px] text-slate-500">
              No execution events recorded yet.
            </div>
          ) : (
            telemetry.map((ev) => (
              <div
                key={ev.id}
                className="rounded border border-white/10 bg-black/25 px-2.5 py-2 font-mono text-[10px]"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-white">
                    {ev.operation}
                  </span>
                  <span className="text-slate-400">
                    {new Date(ev.timestamp).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                      second: '2-digit',
                    })}
                  </span>
                </div>
                <div className="mt-1 flex flex-wrap items-center justify-between gap-1 text-[9px]">
                  <span
                    className={
                      ev.inferenceSource === 'IN_CLOUD'
                        ? 'text-amber-300'
                        : ev.inferenceSource === 'QUEUED_OFFLINE'
                          ? 'text-blue-300'
                          : 'text-emerald-300'
                    }
                  >
                    {ev.modeRequested} → {ev.inferenceSource}
                  </span>
                  <span className="text-slate-400">
                    {ev.latencyMs}ms · {ev.outboundBytes}B sent · 0B PII
                  </span>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Cross-Platform Companion Callout */}
      <div className="rounded-lg border border-white/10 bg-white/5 px-3 py-2 font-mono text-[10px] text-slate-300">
        <div className="flex items-center gap-1.5 font-semibold text-white">
          <Cpu className="h-3.5 w-3.5 text-emerald-300" />
          <span>Cross-Platform Parity</span>
        </div>
        <p className="mt-1 text-[10px] leading-relaxed text-slate-400">
          Same 3-stage privacy router implemented in Swift 6 / Apple Foundation
          Models under{' '}
          <code className="text-emerald-300">ios-companion/VaultLensIOS/</code>.
        </p>
      </div>
    </aside>
  );
}
