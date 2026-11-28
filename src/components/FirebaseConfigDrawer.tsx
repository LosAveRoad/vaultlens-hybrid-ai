import { useState, type FormEvent } from 'react';
import {
  CheckCircle2,
  Cpu,
  KeyRound,
  RotateCcw,
  ShieldCheck,
  X,
} from 'lucide-react';
import type {
  EnvironmentDiagnostics,
  FirebaseRuntimeConfig,
} from '../types/vault';

interface FirebaseConfigDrawerProps {
  open: boolean;
  onClose: () => void;
  currentConfig: FirebaseRuntimeConfig | null;
  diagnostics: EnvironmentDiagnostics;
  onSaveConfig: (config: FirebaseRuntimeConfig) => Promise<void>;
  onResetConfig: () => Promise<void>;
}

export function FirebaseConfigDrawer({
  open,
  onClose,
  currentConfig,
  diagnostics,
  onSaveConfig,
  onResetConfig,
}: FirebaseConfigDrawerProps) {
  const [apiKey, setApiKey] = useState(currentConfig?.apiKey ?? '');
  const [projectId, setProjectId] = useState(currentConfig?.projectId ?? '');
  const [appId, setAppId] = useState(currentConfig?.appId ?? '');
  const [authDomain, setAuthDomain] = useState(currentConfig?.authDomain ?? '');
  const [recaptchaV3SiteKey, setRecaptchaV3SiteKey] = useState(
    currentConfig?.recaptchaV3SiteKey ?? '',
  );
  const [cloudModel, setCloudModel] = useState(
    currentConfig?.cloudModel ?? 'gemini-2.5-flash',
  );
  const [appCheckDebugToken, setAppCheckDebugToken] = useState(
    currentConfig?.appCheckDebugToken ?? true,
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!apiKey.trim() || !projectId.trim() || !appId.trim()) {
      setError('apiKey, projectId, and appId are required to connect live Firebase AI Logic.');
      return;
    }

    setSaving(true);
    try {
      await onSaveConfig({
        apiKey: apiKey.trim(),
        projectId: projectId.trim(),
        appId: appId.trim(),
        authDomain:
          authDomain.trim() || `${projectId.trim()}.firebaseapp.com`,
        recaptchaV3SiteKey: recaptchaV3SiteKey.trim() || undefined,
        cloudModel: cloudModel.trim() || 'gemini-2.5-flash',
        appCheckDebugToken,
      });
      onClose();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to initialize Firebase SDK',
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/55 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="vaultlens-config-title"
    >
      <div className="flex h-full w-full max-w-lg flex-col bg-[#F7F6F2] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#E2DFD7] bg-[#0F1419] px-5 py-4 text-white">
          <div className="flex items-center gap-2.5">
            <KeyRound className="h-4 w-4 text-emerald-300" />
            <div>
              <h2 id="vaultlens-config-title" className="text-sm font-semibold">
                Firebase AI Logic & App Check Runtime Config
              </h2>
              <p className="font-mono text-[10px] text-slate-400">
                Saved locally in browser · Switch Sandbox ↔ Live SDK anytime
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close config drawer"
            className="rounded-md border border-white/15 bg-white/5 p-1.5 text-slate-300 hover:bg-white/15 hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {/* Live Diagnostics Summary */}
          <div className="rounded-xl border border-[#DFDCD3] bg-white p-3.5 space-y-2 font-mono text-[11px]">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-[#14191F]">
                ACTIVE RUNTIME
              </span>
              <span
                className={`rounded px-2 py-0.5 text-[10px] font-bold ${
                  diagnostics.firebaseConfigured
                    ? 'bg-[#E6F5F0] text-[#0D7A5F]'
                    : 'bg-[#FEF3C7] text-[#92400E]'
                }`}
              >
                {diagnostics.activeRuntimeBadge}
              </span>
            </div>
            <div className="flex items-start gap-2 text-[10.5px] text-[#4A5561]">
              <Cpu className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#0D7A5F]" />
              <span>{diagnostics.chromeAiDetail}</span>
            </div>
            <div className="flex items-start gap-2 text-[10.5px] text-[#4A5561]">
              <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#B45309]" />
              <span>{diagnostics.appCheckDetail}</span>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div>
              <label
                htmlFor="fb-api-key"
                className="block font-mono text-[10px] font-semibold uppercase text-[#5B6773]"
              >
                Firebase API Key *
              </label>
              <input
                id="fb-api-key"
                type="password"
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                placeholder="AIzaSy..."
                className="mt-1 w-full rounded-lg border border-[#DCD8CE] bg-white px-3 py-2 font-mono text-xs text-[#14191F] outline-none focus:border-[#0D7A5F]"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="fb-project-id"
                  className="block font-mono text-[10px] font-semibold uppercase text-[#5B6773]"
                >
                  Project ID *
                </label>
                <input
                  id="fb-project-id"
                  type="text"
                  value={projectId}
                  onChange={(e) => setProjectId(e.target.value)}
                  placeholder="my-hybrid-ai-app"
                  className="mt-1 w-full rounded-lg border border-[#DCD8CE] bg-white px-3 py-2 font-mono text-xs text-[#14191F] outline-none focus:border-[#0D7A5F]"
                />
              </div>
              <div>
                <label
                  htmlFor="fb-cloud-model"
                  className="block font-mono text-[10px] font-semibold uppercase text-[#5B6773]"
                >
                  Cloud Fallback Model
                </label>
                <input
                  id="fb-cloud-model"
                  type="text"
                  value={cloudModel}
                  onChange={(e) => setCloudModel(e.target.value)}
                  placeholder="gemini-2.5-flash"
                  className="mt-1 w-full rounded-lg border border-[#DCD8CE] bg-white px-3 py-2 font-mono text-xs text-[#14191F] outline-none focus:border-[#0D7A5F]"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="fb-app-id"
                className="block font-mono text-[10px] font-semibold uppercase text-[#5B6773]"
              >
                Firebase App ID *
              </label>
              <input
                id="fb-app-id"
                type="text"
                value={appId}
                onChange={(e) => setAppId(e.target.value)}
                placeholder="1:1234567890:web:abcdef..."
                className="mt-1 w-full rounded-lg border border-[#DCD8CE] bg-white px-3 py-2 font-mono text-xs text-[#14191F] outline-none focus:border-[#0D7A5F]"
              />
            </div>

            <div>
              <label
                htmlFor="fb-auth-domain"
                className="block font-mono text-[10px] font-semibold uppercase text-[#5B6773]"
              >
                Auth Domain (optional)
              </label>
              <input
                id="fb-auth-domain"
                type="text"
                value={authDomain}
                onChange={(e) => setAuthDomain(e.target.value)}
                placeholder="my-hybrid-ai-app.firebaseapp.com"
                className="mt-1 w-full rounded-lg border border-[#DCD8CE] bg-white px-3 py-2 font-mono text-xs text-[#14191F] outline-none focus:border-[#0D7A5F]"
              />
            </div>

            <div className="rounded-xl border border-[#DFDCD3] bg-white p-3.5 space-y-2.5">
              <div className="font-mono text-[10px] font-bold uppercase text-[#14191F]">
                Firebase App Check Protection
              </div>
              <div>
                <label
                  htmlFor="fb-recaptcha"
                  className="block font-mono text-[10px] uppercase text-[#5B6773]"
                >
                  reCAPTCHA v3 Site Key (optional)
                </label>
                <input
                  id="fb-recaptcha"
                  type="text"
                  value={recaptchaV3SiteKey}
                  onChange={(e) => setRecaptchaV3SiteKey(e.target.value)}
                  placeholder="6Lc..."
                  className="mt-1 w-full rounded-lg border border-[#DCD8CE] bg-[#FAF9F6] px-3 py-2 font-mono text-xs text-[#14191F] outline-none focus:border-[#0D7A5F]"
                />
              </div>
              <label className="flex items-start gap-2 text-xs text-[#2D3741] cursor-pointer">
                <input
                  type="checkbox"
                  checked={appCheckDebugToken}
                  onChange={(e) => setAppCheckDebugToken(e.target.checked)}
                  className="mt-0.5 rounded border-[#CFCBC0]"
                />
                <span>
                  Enable{' '}
                  <code className="font-mono text-[11px] text-[#0D7A5F]">
                    window.FIREBASE_APPCHECK_DEBUG_TOKEN = true
                  </code>{' '}
                  for local/hackathon judge verification
                </span>
              </label>
            </div>

            {error && (
              <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-[#C22E2E]">
                {error}
              </div>
            )}

            <div className="flex items-center gap-2 pt-1">
              <button
                type="submit"
                disabled={saving}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-[#0D7A5F] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-[#0A644E] disabled:opacity-50 cursor-pointer"
              >
                <CheckCircle2 className="h-4 w-4" />
                {saving
                  ? 'Connecting Firebase AI Logic...'
                  : 'Connect Live Firebase Hybrid SDK'}
              </button>
              {currentConfig && (
                <button
                  type="button"
                  onClick={() => void onResetConfig()}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#DCD8CE] bg-white px-3 py-2.5 text-xs font-medium text-[#4A5561] hover:text-[#14191F] cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Sandbox
                </button>
              )}
            </div>
          </form>

          {/* Chrome Gemini Nano Setup Note */}
          <div className="rounded-xl border border-[#DFDCD3] bg-[#EFECE4] p-3.5 text-[11px] leading-relaxed text-[#4A5561]">
            <div className="font-mono text-[10px] font-bold uppercase text-[#14191F]">
              Enable Chrome On-Device Gemini Nano (Desktop Chrome 139+)
            </div>
            <ol className="mt-1.5 list-decimal space-y-1 pl-4">
              <li>
                Open{' '}
                <code className="font-mono text-[#14191F]">
                  chrome://flags/#prompt-api-for-gemini-nano
                </code>{' '}
                → set to <strong>Enabled</strong>.
              </li>
              <li>
                Open{' '}
                <code className="font-mono text-[#14191F]">
                  chrome://flags/#optimization-guide-on-device-model
                </code>{' '}
                → set to <strong>Enabled BypassPerfRequirement</strong>.
              </li>
              <li>
                Restart Chrome and verify status in{' '}
                <code className="font-mono text-[#14191F]">
                  chrome://on-device-internals
                </code>
                . VaultLens detects it automatically!
              </li>
            </ol>
          </div>
        </div>
      </div>
    </div>
  );
}
