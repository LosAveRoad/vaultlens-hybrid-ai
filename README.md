# VaultLens — Privacy-First Hybrid AI Field Triage & Sensitive Document Studio

> Built for **Google #BuildHybridAI 2026** (Web + Chrome Built-in AI + Native Swift 6 / Apple Foundation Models iOS Companion).
>
> **Live Interactive Demo:** https://losaveroad.github.io/vaultlens-hybrid-ai/ · **GitHub Repo:** https://github.com/LosAveRoad/vaultlens-hybrid-ai

![VaultLens Live Showcase](docs/vaultlens-showcase.png)

**VaultLens** solves a high-stakes problem where pure-cloud AI legally and operationally fails: clinicians in rural clinics, legal aid advocates in subway housing clinics, and investigative field reporters inspect sensitive documents (trauma intake notes, emergency eviction notices, whistleblower disclosures, and field photos) in **offline or intermittent-connectivity environments** where raw PII (names, SSNs, MRNs, phone numbers, addresses, GPS coordinates) **cannot leave the device**.

VaultLens enforces a **Zero-Leakage Local Trust Boundary** powered by **Firebase AI Logic Hybrid Inference (`firebase/ai`)**, **Chrome Built-in AI (Gemini Nano)**, **Firebase App Check**, **Firestore Persistent Offline Cache**, and an idiomatic **Swift 6 / Apple Foundation Models iOS Companion**.

---

## Architecture: 3-Stage Hybrid Inference Pipeline

```mermaid
flowchart LR
    subgraph DEVICE["On-Device Trust Boundary (0 Raw PII Exits · Airplane Mode Ready)"]
        A["Field Intake<br/>(ER Note / Eviction / Incident + Photo)"] --> B["Stage 1: Privacy Shield<br/>ONLY_ON_DEVICE<br/>Chrome Gemini Nano / Apple FM"]
        B --> V["Local RAM Vault<br/>[PERSON_1], [SSN_1], [MRN_1]<br/>assertZeroRawPiiLeak()"]
        V --> C["Stage 2: Adaptive Hybrid Triage<br/>PREFER_ON_DEVICE<br/>reads response.inferenceSource"]
        V --> Q["Offline Sync Outbox<br/>IndexedDB + Firestore persistentLocalCache"]
    end

    subgraph CLOUD["Firebase Cloud Boundary (Redacted Tokens Only)"]
        AC["Firebase App Check<br/>ReCaptchaV3 / App Attest / Debug Token"] --> D["Stage 3: Deep Escalation<br/>ONLY_IN_CLOUD<br/>Gemini 2.5 Flash + Multimodal"]
        D --> FS["Firestore Sanitized Audit Ledger<br/>0 Raw PII Compliance Receipts"]
    end

    C -- "Auto-fallback if local unavailable<br/>(Sanitized Only)" --> AC
    Q -- "Auto-flushes on reconnect" --> AC
    D -- "Local-Only Re-Hydration in RAM" --> V
```

---

## Exact Sponsor SDK Code Pointers (For Judges)

| Capability | Exact File & Line Pointers | Implementation Detail |
| :--- | :--- | :--- |
| **Firebase AI Logic (`firebase/ai`) Initialization** | `src/lib/hybridAi.ts` (Lines 226–230) | `getAI(app, { backend: new GoogleAIBackend(), useLimitedUseAppCheckTokens: Boolean(appCheck) })` |
| **Hybrid Model Factory (`HybridParams`)** | `src/lib/hybridAi.ts` (Lines 277–293) | `getGenerativeModel(ai, { mode, onDeviceParams, inCloudParams: { model: 'gemini-2.5-flash' } })` |
| **Stage 1: `InferenceMode.ONLY_ON_DEVICE`** | `src/lib/hybridAi.ts` (Lines 463–565) | Strictly local PII augmentation + triage via Chrome Gemini Nano; 0 bytes sent off-device, works in Airplane Mode |
| **Stage 2: `InferenceMode.PREFER_ON_DEVICE` + `inferenceSource`** | `src/lib/hybridAi.ts` (Lines 571–654) | Locally redacts first, runs `InferenceMode.PREFER_ON_DEVICE`, reads `result.response.inferenceSource` (`on_device` vs `in_cloud`) |
| **Stage 3: `InferenceMode.ONLY_IN_CLOUD` + Multimodal** | `src/lib/hybridAi.ts` (Lines 661–776) | Enforces `assertZeroRawPiiLeak()`, sends sanitized text + optional `InlineDataPart` image, writes anonymized receipt to Firestore |
| **Firebase App Check (`ReCaptchaV3Provider` + Debug Token)** | `src/lib/hybridAi.ts` (Lines 202–223) | Sets `window.FIREBASE_APPCHECK_DEBUG_TOKEN = true` when toggled & activates `initializeAppCheck(app, { provider: new ReCaptchaV3Provider(...) })` |
| **Firestore Persistent Offline Cache** | `src/lib/hybridAi.ts` (Lines 232–245) | `initializeFirestore(app, { localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }) })` |
| **Zero-Leakage Hard Privacy Invariant** | `src/lib/piiEngine.ts` (Lines 101–331) | `redactTextLocally`, `assertZeroRawPiiLeak` (throws `PRIVACY_SHIELD_BLOCKED` on any raw leak), and `segmentTextForRehydration` / `rehydrateTextLocally` (highlighted RAM-only UI display) |
| **Persistent IndexedDB Offline Outbox** | `src/lib/offlineQueue.ts` (Lines 1–128) | Queues redacted Cloud Escalations during Airplane Mode and auto-flushes in `src/App.tsx` the instant connectivity returns |
| **Native iOS Companion (Swift 6 + Apple Foundation Models + `FirebaseAI`)** | `ios-companion/VaultLensIOS/Sources/VaultLensIOS/HybridRouter.swift` (Lines 95–165) & `AppCheckSetup.swift` (Lines 15–39) | Same 3-stage Privacy Shield + `SystemLanguageModel.default` -> Cloud Gemini fallback + Apple `AppAttestProvider` / `AppCheckDebugProviderFactory` |

---

## Key Features

1. **Three Distinct Hybrid Inference Modes Working End-to-End**:
   - **Privacy Shield (`ONLY_ON_DEVICE`)**: Strips names, SSNs, MRNs, DOBs, phone numbers, emails, addresses, bank accounts, employee badges, and GPS coordinates locally — **0 bytes off-device**, works in Airplane Mode.
   - **Adaptive Hybrid Triage (`PREFER_ON_DEVICE`)**: Uses `firebase/ai` `InferenceMode.PREFER_ON_DEVICE` to run instant zero-cost local inference when Chrome Gemini Nano is ready and automatically falls back to Cloud Gemini (strictly on the redacted payload!) on unsupported browsers.
   - **Redacted Cloud Deep-Escalation (`ONLY_IN_CLOUD` + Offline Outbox)**: Runs a programmatic zero-leak assertion (`assertZeroRawPiiLeak`), escalates sanitized payloads + optional field evidence images to Cloud Gemini, and automatically queues to IndexedDB when offline — auto-flushing the moment network returns.
2. **Interactive Privacy Shield Diff & Local-Only Re-Hydration**:
   - Hover or click any green `[PERSON_1]` / `[SSN_1]` token to audit the local-only RAM vault mapping.
   - Toggle **Local Re-Hydration** on Cloud Escalation reports to read the patient/client name cleanly on-screen *strictly inside local RAM* while proving Cloud Gemini only ever saw anonymized placeholders.
3. **Live Hybrid Routing Telemetry HUD**:
   - Real-time engine indicator (`ON_DEVICE`, `IN_CLOUD`, `QUEUED_OFFLINE`, or honestly labeled `SIMULATED_LOCAL_FALLBACK`), zero-leak byte ledger (`Raw PII Sent: 0 B`), SVG latency sparkline, live `navigator.onLine` + tactile **Airplane Mode Simulator**, and Persistent Offline Outbox monitor.
4. **Honest Diagnostics & Runtime Judge Config Drawer**:
   - Never silently fakes Firebase calls. Clearly displays whether Chrome Built-in AI (`window.LanguageModel`) is available and whether live `REAL_FIREBASE_HYBRID_SDK` or transparent `SIMULATED_LOCAL_FALLBACK` is active.
   - Judges can paste any Firebase Web App config + App Check settings directly into the **Firebase Config** drawer at runtime without rebuilding.

---

## Quick Start (Web App)

```bash
# 1. Install dependencies
npm install

# 2. Run automated unit & integration tests (Vitest)
npm test

# 3. Start development server
npm run dev

# 4. Production build (TypeScript check + Vite bundle)
npm run build
```

### Optional: Configure Live Firebase AI Logic & App Check
Either copy `.env.example` to `.env` before building, **or** click **Firebase Config** in the top bar at runtime and paste:
- `apiKey`, `projectId`, `appId`, `authDomain`
- Optional `recaptchaV3SiteKey` and `FIREBASE_APPCHECK_DEBUG_TOKEN` checkbox

### Enable Chrome On-Device Gemini Nano (Desktop Chrome 139+)
1. Visit `chrome://flags/#prompt-api-for-gemini-nano` → **Enabled**
2. Visit `chrome://flags/#optimization-guide-on-device-model` → **Enabled BypassPerfRequirement**
3. Restart Chrome and verify readiness in `chrome://on-device-internals`. VaultLens automatically detects `window.LanguageModel.availability()`.

---

## Quick Start (Native iOS Swift 6 Companion)

```bash
cd ios-companion/VaultLensIOS
swift test
```

All 3 Swift Testing unit tests verify zero-PII leak redaction, hard cloud-leak blocking (`PrivacyShieldError.rawPiiLeakDetected`), and offline outbox queuing + auto-flush on Apple platforms. To build the full iOS App target in Xcode with live `FirebaseAI` + `FoundationModels` + `FirebaseAppCheck`, uncomment the `firebase-ios-sdk` (`>= 12.13.0`) dependency in `ios-companion/VaultLensIOS/Package.swift`.

---

## Deployment

VaultLens builds to a zero-server static bundle (`dist/`) ready for **Vercel** (`vercel.json` included), **Firebase Hosting**, or **GitHub Pages** (`base: './'` pre-configured in `vite.config.ts`).
