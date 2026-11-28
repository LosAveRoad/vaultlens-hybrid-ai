import { useState } from 'react';
import { Check, Code2, Copy, ShieldCheck, X } from 'lucide-react';

interface ArchitectureModalProps {
  open: boolean;
  onClose: () => void;
}

const CODE_POINTERS = [
  {
    title: 'Firebase AI Logic Hybrid Inference Core (Web)',
    file: 'src/lib/hybridAi.ts',
    lines: 'Lines 277-654',
    badge: 'firebase/ai',
    snippet: `const hybridModel = getGenerativeModel(ai, {
  mode: InferenceMode.PREFER_ON_DEVICE,
  onDeviceParams: { createOptions: { expectedInputs: [{ type: 'text', languages: ['en'] }] } },
  inCloudParams: { model: 'gemini-2.5-flash' },
});
const result = await hybridModel.generateContent(sanitizedPrompt);
const source = result.response.inferenceSource; // "on_device" | "in_cloud"`,
  },
  {
    title: 'Firebase App Check + Firestore Offline Cache',
    file: 'src/lib/hybridAi.ts',
    lines: 'Lines 202-246',
    badge: 'firebase/app-check + firestore',
    snippet: `window.FIREBASE_APPCHECK_DEBUG_TOKEN = true; // Judge/local debug mode
const appCheck = initializeAppCheck(app, {
  provider: new ReCaptchaV3Provider(config.recaptchaV3SiteKey),
  isTokenAutoRefreshEnabled: true,
});
const ai = getAI(app, { backend: new GoogleAIBackend(), useLimitedUseAppCheckTokens: true });
const firestore = initializeFirestore(app, {
  localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
});`,
  },
  {
    title: 'Zero-Leakage Hard Privacy Invariant Guard',
    file: 'src/lib/piiEngine.ts',
    lines: 'Lines 267-331',
    badge: '0-BYTE RAW PII',
    snippet: `assertZeroRawPiiLeak(outboundPrompt, redaction.spans.map((s) => s.originalValue));
// Throws PRIVACY_SHIELD_BLOCKED if even 1 raw PII value remains before ANY cloud call.`,
  },
  {
    title: 'Native iOS Swift 6 + Apple Foundation Models Companion',
    file: 'ios-companion/VaultLensIOS/Sources/VaultLensIOS/HybridRouter.swift',
    lines: 'Lines 95-165',
    badge: 'Swift 6 · FirebaseAI + FoundationModels',
    snippet: `let onDeviceModel = SystemLanguageModel.default
let cloudModel = FirebaseAI.firebaseAI(backend: .googleAI())
  .generativeModel(modelName: "gemini-2.5-flash")
// PREFER_ON_DEVICE -> Apple Intelligence locally, automatic Cloud Gemini fallback`,
  },
];

export function ArchitectureModal({ open, onClose }: ArchitectureModalProps) {
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);

  if (!open) return null;

  const copySnippet = (idx: number, text: string) => {
    void navigator.clipboard?.writeText(text);
    setCopiedIdx(idx);
    window.setTimeout(() => setCopiedIdx(null), 1600);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="vaultlens-arch-title"
    >
      <div className="flex max-h-[90vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-[#DFDCD3] bg-[#F7F6F2] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#E2DFD7] bg-[#0F1419] px-6 py-4 text-white">
          <div>
            <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-widest text-emerald-300">
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>GOOGLE #BUILDHYBRIDAI ARCHITECTURE</span>
            </div>
            <h2
              id="vaultlens-arch-title"
              className="mt-0.5 font-editorial text-2xl text-white"
            >
              VaultLens 3-Stage Hybrid Inference & Zero-Leakage Flow
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close architecture modal"
            className="rounded-lg border border-white/15 bg-white/5 p-2 text-slate-300 hover:bg-white/15 hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="overflow-y-auto p-6 space-y-6">
          {/* Crisp Bespoke Inline SVG Architecture Diagram */}
          <div className="rounded-xl border border-[#DFDCD3] bg-white p-4">
            <div className="mb-2 flex items-center justify-between font-mono text-[10px] uppercase tracking-wider text-[#5B6773]">
              <span>End-to-End Hybrid Routing Topology</span>
              <span className="text-[#0D7A5F] font-semibold">
                LOCAL BOUNDARY ENFORCED BEFORE CLOUD BOUNDARY
              </span>
            </div>
            <svg
              viewBox="0 0 960 320"
              className="w-full h-auto"
              role="img"
              aria-label="VaultLens Firebase AI Logic Hybrid Inference Architecture Diagram"
            >
              {/* Device Boundary Box */}
              <rect
                x="14"
                y="14"
                width="588"
                height="292"
                rx="12"
                fill="#F4FBF8"
                stroke="#0D7A5F"
                strokeWidth="1.75"
                strokeDasharray="6 4"
              />
              <text
                x="30"
                y="36"
                fill="#065F46"
                fontSize="11"
                fontFamily="IBM Plex Mono, monospace"
                fontWeight="700"
              >
                ON-DEVICE TRUST BOUNDARY (0 RAW PII BYTES EXIT · AIRPLANE MODE READY)
              </text>

              {/* Cloud Boundary Box */}
              <rect
                x="622"
                y="14"
                width="324"
                height="292"
                rx="12"
                fill="#FFFBF2"
                stroke="#B45309"
                strokeWidth="1.75"
              />
              <text
                x="638"
                y="36"
                fill="#92400E"
                fontSize="11"
                fontFamily="IBM Plex Mono, monospace"
                fontWeight="700"
              >
                FIREBASE CLOUD BOUNDARY (REDACTED ONLY)
              </text>

              {/* Box 1: Field Intake */}
              <rect
                x="32"
                y="62"
                width="156"
                height="96"
                rx="8"
                fill="#FFFFFF"
                stroke="#14191F"
                strokeWidth="1.5"
              />
              <text x="44" y="84" fill="#14191F" fontSize="12" fontWeight="700">
                1. Raw Field Intake
              </text>
              <text x="44" y="103" fill="#5B6773" fontSize="10" fontFamily="IBM Plex Mono, monospace">
                • ER Triage / Legal / Safety
              </text>
              <text x="44" y="119" fill="#C22E2E" fontSize="10" fontFamily="IBM Plex Mono, monospace">
                • Raw SSN, Name, MRN, GPS
              </text>
              <text x="44" y="135" fill="#5B6773" fontSize="10" fontFamily="IBM Plex Mono, monospace">
                • Optional Field Photo
              </text>

              {/* Arrow 1 -> 2 */}
              <line x1="188" y1="110" x2="216" y2="110" stroke="#0D7A5F" strokeWidth="2" />
              <polygon points="216,105 226,110 216,115" fill="#0D7A5F" />

              {/* Box 2: Stage 1 Privacy Shield */}
              <rect
                x="226"
                y="54"
                width="174"
                height="112"
                rx="8"
                fill="#0D7A5F"
              />
              <text x="238" y="76" fill="#FFFFFF" fontSize="11.5" fontWeight="700">
                Stage 1: Privacy Shield
              </text>
              <text x="238" y="94" fill="#A7F3D0" fontSize="10" fontFamily="IBM Plex Mono, monospace">
                ONLY_ON_DEVICE
              </text>
              <text x="238" y="112" fill="#ECFDF5" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">
                Chrome Gemini Nano /
              </text>
              <text x="238" y="126" fill="#ECFDF5" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">
                Apple Foundation Models
              </text>
              <text x="238" y="144" fill="#A7F3D0" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">
                → Vault [PERSON_1], [SSN_1]
              </text>

              {/* Arrow 2 -> 3 */}
              <line x1="400" y1="110" x2="426" y2="110" stroke="#14191F" strokeWidth="2" />
              <polygon points="426,105 436,110 426,115" fill="#14191F" />

              {/* Box 3: Stage 2 Hybrid Router */}
              <rect
                x="436"
                y="54"
                width="150"
                height="112"
                rx="8"
                fill="#14191F"
              />
              <text x="448" y="76" fill="#FFFFFF" fontSize="11.5" fontWeight="700">
                Stage 2: Hybrid SDK
              </text>
              <text x="448" y="94" fill="#34D399" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">
                PREFER_ON_DEVICE
              </text>
              <text x="448" y="112" fill="#CBD5E1" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">
                Local first (0 B)
              </text>
              <text x="448" y="126" fill="#CBD5E1" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">
                Auto cloud fallback
              </text>
              <text x="448" y="144" fill="#FDE68A" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">
                reads inferenceSource
              </text>

              {/* Box 4: IndexedDB Offline Outbox + Local Re-Hydration */}
              <rect
                x="32"
                y="196"
                width="260"
                height="90"
                rx="8"
                fill="#FFFFFF"
                stroke="#0D7A5F"
                strokeWidth="1.5"
              />
              <text x="44" y="218" fill="#065F46" fontSize="11.5" fontWeight="700">
                Local RAM Vault & Re-Hydration
              </text>
              <text x="44" y="236" fill="#4A5561" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">
                assertZeroRawPiiLeak() blocks raw PII
              </text>
              <text x="44" y="252" fill="#4A5561" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">
                Swaps [PERSON_1] → name locally in UI
              </text>
              <text x="44" y="268" fill="#0D7A5F" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">
                Verified 0 B raw PII transmitted
              </text>

              <rect
                x="312"
                y="196"
                width="274"
                height="90"
                rx="8"
                fill="#EFF6FF"
                stroke="#1D4ED8"
                strokeWidth="1.5"
              />
              <text x="324" y="218" fill="#1E3A8A" fontSize="11.5" fontWeight="700">
                Offline Outbox (IndexedDB + Firestore Cache)
              </text>
              <text x="324" y="236" fill="#1E40AF" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">
                Queues sanitized ONLY_IN_CLOUD calls
              </text>
              <text x="324" y="252" fill="#1E40AF" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">
                when Airplane Mode / offline detected
              </text>
              <text x="324" y="268" fill="#1D4ED8" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">
                Auto-flushes immediately on reconnect
              </text>

              {/* Arrow Device -> Cloud (Gate: App Check + Zero Leak) */}
              <line x1="586" y1="110" x2="634" y2="110" stroke="#B45309" strokeWidth="2.2" />
              <polygon points="634,105 644,110 634,115" fill="#B45309" />
              <line x1="586" y1="240" x2="634" y2="240" stroke="#1D4ED8" strokeWidth="2" strokeDasharray="4 3" />
              <polygon points="634,235 644,240 634,245" fill="#1D4ED8" />

              {/* Cloud Box 1: App Check + Cloud Gemini */}
              <rect
                x="644"
                y="54"
                width="284"
                height="112"
                rx="8"
                fill="#FFFFFF"
                stroke="#B45309"
                strokeWidth="1.5"
              />
              <text x="658" y="76" fill="#78350F" fontSize="11.5" fontWeight="700">
                Stage 3: Cloud Gemini (ONLY_IN_CLOUD)
              </text>
              <text x="658" y="95" fill="#B45309" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">
                GoogleAIBackend · gemini-2.5-flash
              </text>
              <text x="658" y="113" fill="#4A5561" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">
                • Protected by Firebase App Check
              </text>
              <text x="658" y="129" fill="#4A5561" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">
                • Receives ONLY sanitized [TOKENS]
              </text>
              <text x="658" y="145" fill="#4A5561" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">
                • Deep clinical/legal + photo review
              </text>

              {/* Cloud Box 2: Firestore Sync */}
              <rect
                x="644"
                y="196"
                width="284"
                height="90"
                rx="8"
                fill="#FFFFFF"
                stroke="#B45309"
                strokeWidth="1.5"
              />
              <text x="658" y="218" fill="#78350F" fontSize="11.5" fontWeight="700">
                Firestore Offline-Synced Audit Ledger
              </text>
              <text x="658" y="236" fill="#4A5561" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">
                persistentLocalCache() + multi-tab
              </text>
              <text x="658" y="252" fill="#4A5561" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">
                Stores only anonymized metadata &
              </text>
              <text x="658" y="268" fill="#0D7A5F" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">
                0-byte raw PII compliance receipts
              </text>
            </svg>
          </div>

          {/* Direct Code Pointers for Judges */}
          <div className="space-y-3">
            <div className="flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-wider text-[#14191F]">
              <Code2 className="h-4 w-4 text-[#0D7A5F]" />
              <span>Exact Sponsor SDK Integration Pointers</span>
            </div>

            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {CODE_POINTERS.map((pointer, idx) => (
                <div
                  key={pointer.title}
                  className="flex flex-col rounded-xl border border-[#DFDCD3] bg-white overflow-hidden"
                >
                  <div className="flex items-center justify-between gap-2 border-b border-[#ECE9E1] bg-[#FAF9F6] px-3.5 py-2.5">
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-[#14191F]">
                        {pointer.title}
                      </div>
                      <div className="font-mono text-[10px] text-[#5B6773] truncate">
                        {pointer.file} ({pointer.lines})
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => copySnippet(idx, pointer.snippet)}
                      className="inline-flex shrink-0 items-center gap-1 rounded border border-[#DCD8CE] bg-white px-2 py-1 font-mono text-[10px] text-[#4A5561] hover:text-[#14191F] cursor-pointer"
                    >
                      {copiedIdx === idx ? (
                        <>
                          <Check className="h-3 w-3 text-[#0D7A5F]" />
                          Copied
                        </>
                      ) : (
                        <>
                          <Copy className="h-3 w-3" />
                          Copy
                        </>
                      )}
                    </button>
                  </div>
                  <pre className="flex-1 whitespace-pre-wrap break-words bg-[#0F1419] p-3 font-mono text-[10.5px] leading-relaxed text-emerald-200">
                    {pointer.snippet}
                  </pre>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
