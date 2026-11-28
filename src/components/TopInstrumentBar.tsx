import {
  Network,
  Plane,
  Settings2,
  ShieldCheck,
  Wifi,
  WifiOff,
} from 'lucide-react';
import type { EnvironmentDiagnostics } from '../types/vault';

interface TopInstrumentBarProps {
  diagnostics: EnvironmentDiagnostics;
  onToggleAirplane: () => void;
  onOpenArchitecture: () => void;
  onOpenConfig: () => void;
}

export function TopInstrumentBar({
  diagnostics,
  onToggleAirplane,
  onOpenArchitecture,
  onOpenConfig,
}: TopInstrumentBarProps) {
  const isRealSdk = diagnostics.activeRuntimeBadge === 'REAL_FIREBASE_HYBRID_SDK';

  return (
    <header className="sticky top-0 z-30 border-b border-white/10 bg-[#0F1419] text-[#F7F6F2]">
      <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-3 px-4 py-2.5 lg:px-6">
        {/* Brand Identity */}
        <div className="flex items-center gap-3.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-md border border-emerald-400/35 bg-emerald-500/15 text-emerald-300 shadow-inner">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="font-editorial text-[22px] leading-none tracking-tight text-white">
                VaultLens
              </h1>
              <span className="rounded border border-white/15 bg-white/5 px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-wider text-slate-300">
                FIELD TRIAGE STUDIO
              </span>
            </div>
            <p className="mt-0.5 text-[11px] text-slate-400">
              Zero-Leak On-Device Privacy Shield · Firebase AI Logic Hybrid Router
            </p>
          </div>
        </div>

        {/* Instrument Controls */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Runtime Mode Pill */}
          <button
            type="button"
            onClick={onOpenConfig}
            className={`inline-flex shrink-0 whitespace-nowrap items-center gap-1.5 rounded-md border px-2.5 py-1.5 font-mono text-[11px] font-medium transition cursor-pointer ${
              isRealSdk
                ? 'border-emerald-400/40 bg-emerald-500/15 text-emerald-200 hover:bg-emerald-500/25'
                : 'border-amber-400/35 bg-amber-500/10 text-amber-200 hover:bg-amber-500/20'
            }`}
            title="Inspect or edit Firebase AI Logic & App Check configuration"
          >
            <span
              className={`h-2 w-2 shrink-0 rounded-full ${
                isRealSdk ? 'bg-emerald-400' : 'bg-amber-400'
              }`}
            />
            {isRealSdk
              ? `FIREBASE_HYBRID_SDK · ${diagnostics.firebaseProjectId}`
              : 'SIMULATED_LOCAL_FALLBACK'}
          </button>

          {/* Airplane Mode Simulator Toggle */}
          <button
            type="button"
            onClick={onToggleAirplane}
            aria-pressed={diagnostics.simulatedOffline}
            className={`inline-flex shrink-0 whitespace-nowrap items-center gap-2 rounded-md border px-3 py-1.5 font-mono text-[11px] font-medium transition cursor-pointer ${
              diagnostics.effectiveOffline
                ? 'border-blue-400/60 bg-blue-500/20 text-blue-100 hover:bg-blue-500/30'
                : 'border-white/15 bg-white/5 text-slate-200 hover:border-white/30 hover:bg-white/10'
            }`}
          >
            {diagnostics.effectiveOffline ? (
              <>
                <Plane className="h-3.5 w-3.5 shrink-0 text-blue-300" />
                <span>AIRPLANE MODE: ON</span>
                <WifiOff className="h-3.5 w-3.5 shrink-0 text-blue-300" />
              </>
            ) : (
              <>
                <Wifi className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                <span>ONLINE · SIMULATE AIRPLANE</span>
              </>
            )}
          </button>

          {/* Architecture & SDK Proof Modal */}
          <button
            type="button"
            onClick={onOpenArchitecture}
            className="inline-flex shrink-0 whitespace-nowrap items-center gap-1.5 rounded-md border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:border-white/30 hover:bg-white/10 cursor-pointer"
          >
            <Network className="h-3.5 w-3.5 shrink-0 text-slate-300" />
            <span>Architecture & SDK</span>
          </button>

          {/* Firebase Config Drawer */}
          <button
            type="button"
            onClick={onOpenConfig}
            className="inline-flex shrink-0 whitespace-nowrap items-center gap-1.5 rounded-md border border-white/20 bg-white text-xs font-semibold text-[#0F1419] px-3 py-1.5 transition hover:bg-slate-100 cursor-pointer"
          >
            <Settings2 className="h-3.5 w-3.5 shrink-0" />
            <span>Firebase Config</span>
          </button>
        </div>
      </div>
    </header>
  );
}
