# Devpost Submission Draft — VaultLens (#BuildHybridAI 2026)

## Project Title
**VaultLens**

## Tagline
Zero-leakage on-device PII privacy shield & adaptive hybrid AI field triage powered by Firebase AI Logic, Chrome Gemini Nano, and Apple Foundation Models.

## Submission Links & Deliverables
- **Live Interactive Demo:** https://losaveroad.github.io/vaultlens-hybrid-ai/
- **Public GitHub Repository:** https://github.com/LosAveRoad/vaultlens-hybrid-ai
- **Target Categories:** Grand Prize + Best Web Application (with Swift 6 iOS Companion in `ios-companion/VaultLensIOS/`)
- **Demo Video (1080p, 2m27s):** Ready for YouTube upload (`vaultlens-demo-1080p.mp4`)

---

## Inspiration
Clinicians in rural mobile ERs, legal aid attorneys in subway housing clinics, and investigative field journalists share an impossible dilemma: they urgently need AI triage and protocol verification for complex documents and photos, **but their work happens offline or in low-connectivity zones—and raw PII (patient names, SSNs, MRNs, tenant bank details, whistleblower badge IDs) legally and ethically cannot leave the device.**

Pure-cloud AI fails twice here: it crashes completely in dead zones, and transmitting unredacted sensitive records violates HIPAA, attorney-client confidentiality, or source safety. Pure on-device models solve privacy and offline uptime, but smaller local models can't cross-reference deep clinical/statutory protocols or analyze complex multimodal images as thoroughly as flagship cloud models.

**Hybrid AI is the exact architectural answer**—and **Firebase AI Logic** finally makes hybrid routing first-class across Web and iOS.

---

## What It Does
**VaultLens** is a precision clinical/editorial field triage studio built around a **3-Stage Zero-Leakage Hybrid AI Pipeline**:

1. **Stage 1 — On-Device Privacy Shield (`InferenceMode.ONLY_ON_DEVICE`)**:
   - Runs strictly on-device (using Chrome Built-in AI / Gemini Nano via Firebase AI Logic or Apple Foundation Models on iOS, augmented by deterministic local detectors) to quarantine names, SSNs, MRNs, DOBs, phone numbers, emails, addresses, bank accounts, employee badge IDs, and GPS coordinates into a local RAM vault (`[PERSON_1]`, `[SSN_1]`, `[MRN_1]`).
   - Outputs structured triage priority (`P1 CRITICAL` / `P2 URGENT` / `P3 STANDARD`), red flags, and immediate field actions with **guaranteed 0 bytes sent off-device**—even in **Airplane Mode**.
2. **Stage 2 — Adaptive Hybrid Triage (`InferenceMode.PREFER_ON_DEVICE`)**:
   - Runs Firebase AI Logic's native `InferenceMode.PREFER_ON_DEVICE` on the locally redacted payload so Chrome desktop users get instant, zero-cost local inference while Safari/Firefox/older hardware users seamlessly fall back to Cloud Gemini—**still transmitting 0 raw PII bytes even during cloud fallback**.
   - Reads `result.response.inferenceSource` (`on_device` vs `in_cloud`) and streams live latency (ms), outbound byte counts, and API cost saved into the **Hybrid Routing Telemetry HUD**.
3. **Stage 3 — Redacted Cloud Deep-Escalation (`InferenceMode.ONLY_IN_CLOUD` + Persistent Offline Outbox)**:
   - Before any cloud call, VaultLens executes a programmatic hard invariant (`assertZeroRawPiiLeak`) that throws `PRIVACY_SHIELD_BLOCKED` if even a single raw PII token survives.
   - Escalates **only** the anonymized payload (plus optional multimodal field evidence images like ECG strips or lease notices) to Cloud Gemini 2.5 Flash protected by **Firebase App Check**.
   - If the device is offline (or in Airplane Mode Simulator), the redacted escalation persists in an **IndexedDB Offline Outbox** (paired with **Firestore `persistentLocalCache`**) and **auto-flushes the exact instant connectivity returns**.
   - Clinicians and advocates can toggle **Local-Only Re-Hydration** on the returned Cloud advisory to read the real patient/client name cleanly on-screen *strictly inside local RAM* while Cloud Gemini only ever saw `[PERSON_1]`.
4. **Cross-Platform Native iOS Companion (`ios-companion/VaultLensIOS/`)**:
   - Implements the exact same 3-stage Privacy Shield, zero-leak guard, offline outbox, `FirebaseAppCheck` (`AppAttestProvider` + `AppCheckDebugProviderFactory`), and **Apple Foundation Models (`SystemLanguageModel.default`) + Firebase AI Logic** hybrid router in Swift 6 / SwiftUI.

---

## How We Built It
- **Web Core**: Vite 8 + React 19 + TypeScript + Tailwind CSS v4, designed with a precision clinical/editorial instrument aesthetic (warm ivory workspace + deep-slate telemetry HUD).
- **Firebase AI Logic (`firebase@13.4.0`)**:
  - `firebase/ai`: `getAI`, `GoogleAIBackend`, `getGenerativeModel`, `InferenceMode.ONLY_ON_DEVICE`, `InferenceMode.PREFER_ON_DEVICE`, `InferenceMode.ONLY_IN_CLOUD`, `InferenceSource`, multimodal `Part[]` (`TextPart` + `InlineDataPart`).
  - `firebase/app-check`: `initializeAppCheck`, `ReCaptchaV3Provider`, `useLimitedUseAppCheckTokens`, plus documented `window.FIREBASE_APPCHECK_DEBUG_TOKEN` support for judge testing.
  - `firebase/firestore`: `initializeFirestore` with `persistentLocalCache({ tabManager: persistentMultipleTabManager() })` for offline-capable anonymized audit receipts.
- **Native iOS Companion**: Swift 6 Package (`VaultLensCore` + `VaultLensIOS` + `VaultLensCoreTests`) integrating `FoundationModels`, `FirebaseAI`, and `FirebaseAppCheck` with full unit test coverage via `swift test`.
- **Verification**: 11 automated Vitest unit & end-to-end tests + 3 Swift Testing unit tests verifying PII redaction across 3 realistic field scenarios (Rural ER Trauma, Tenant Emergency Eviction, Whistleblower Safety Memo), zero-leak enforcement, Firebase SDK routing assertions, and offline queuing/auto-flush.

---

## Challenges We Ran Into
1. **Guaranteeing Zero Raw PII Leakage Even During `PREFER_ON_DEVICE` Fallback**: If an app passes raw text directly into `PREFER_ON_DEVICE`, a silent fallback to Cloud Gemini on a non-Chrome browser would leak sensitive PII! We solved this by making local PII vaulting a mandatory pre-stage and running `assertZeroRawPiiLeak()` immediately before every network-capable inference call.
2. **Honest Judge Sandbox Experience Without Silent Mocking**: Many hackathon judges open live demos on browsers without Chrome Gemini Nano downloaded or before pasting a Firebase key. Instead of silently faking Firebase calls, we built a real-time **Environment Diagnostics Strip** + **Firebase Config Drawer** that transparently indicates `REAL_FIREBASE_HYBRID_SDK` vs `SIMULATED_LOCAL_FALLBACK` and lets judges plug in their own Firebase project + App Check debug token live in 10 seconds.
3. **Keeping Web & iOS Privacy Logic Identical**: Matching overlapping regex/NER span resolution and deterministic `[CATEGORY_N]` tokenization across TypeScript and Swift 6 required strict test parity across both suites.

---

## Accomplishments We're Proud Of
- **Zero-Byte Raw PII Guarantee**: Programmatically enforced and unit-tested in both TypeScript and Swift 6—never a single raw SSN, MRN, name, phone, email, address, or badge ID leaves the device.
- **True Offline-First Resilience**: Full Airplane Mode triage (`ONLY_ON_DEVICE`), IndexedDB persistent cloud outbox, and automatic flush-on-reconnect verified end-to-end.
- **Local-Only Re-Hydration UX**: Solves the usability tradeoff of redacted cloud AI—operators read natural, personalized clinical/legal guidance locally in RAM while cloud servers only ever process anonymized tokens.
- **Genuine Multi-Platform Hybrid Architecture**: Both Web (Chrome Gemini Nano + `firebase/ai`) and iOS (Apple Foundation Models + `FirebaseAI`) share the exact same 3-stage architecture and pass automated test suites.

---

## What We Learned
- Firebase AI Logic's `HybridParams` (`mode`, `onDeviceParams`, `inCloudParams`) and `response.inferenceSource` make observability and telemetry dramatically cleaner than hand-rolling fragile browser-capability branches.
- Combining on-device privacy shielding with cloud multimodal reasoning creates a new class of **compliance-grade hybrid AI apps** that neither cloud-only nor local-only architectures can build alone.

---

## What's Next
- Add WebGPU / on-device OCR redaction (bounding-box masking on sensitive photo regions like patient wristbands or license plates before multimodal cloud escalation).
- Publish the iOS SwiftUI companion via TestFlight with live Apple Intelligence Foundation Models benchmarking across iPhone 16 Pro / M-series iPads.
- Add encrypted peer-to-peer clinic handoff QR codes for transferring local RAM vaults between field EMTs and receiving ER physicians without touching cloud storage.

---

## Built With
`firebase-ai-logic` · `chrome-built-in-ai` · `gemini-nano` · `gemini-2.5-flash` · `firebase-app-check` · `cloud-firestore` · `apple-foundation-models` · `swift` · `swiftui` · `react` · `typescript` · `vite` · `tailwindcss` · `vitest`
