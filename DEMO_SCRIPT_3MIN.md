# VaultLens — 3-Minute Grand Prize Demo Script (#BuildHybridAI 2026)

> **Target Runtime:** 2:55 – 3:00 (tight, high-signal, zero filler)
> **Setup Before Recording:** Open VaultLens full-screen in Desktop Chrome (1440×900 or 1920×1080). Have Rural ER Trauma Triage loaded, Airplane Mode initially OFF, and optionally paste your Firebase config into the Firebase Config drawer (or demonstrate live Diagnostics + Config drawer cleanly).

---

## 0:00 – 0:30 | The Visceral Pain Hook (Why Cloud-Only Fails)
**Visual:** Start directly on the VaultLens precision workspace showing **Rural ER Trauma Triage** (Elena Vasquez-Morales, SSN, MRN, address, ST-elevation V2-V4, Warfarin INR 3.4, Aspirin allergy).

**Voiceover:**
> "Picture a paramedic 42 miles from the nearest cath lab on a canyon road with zero cell bars. The patient has acute anterior STEMI, a supratherapeutic Warfarin INR of 3.4, and an aspirin allergy.
>
> The medic needs immediate AI clinical decision support—**but pure-cloud AI fails twice here**. First, there's no signal. Second, sending unredacted patient names, SSNs, and medical record numbers to a cloud endpoint violates HIPAA.
>
> That's why we built **VaultLens**—a privacy-first Hybrid AI Field Triage Studio powered by **Firebase AI Logic**."

---

## 0:30 – 0:45 | The 3-Stage Hybrid Architecture Reveal
**Visual:** Click **Architecture & SDK** in the top instrument bar. Hover briefly across the inline SVG diagram from the green **On-Device Trust Boundary** to the amber **Firebase Cloud Boundary**, then close the modal.

**Voiceover:**
> "VaultLens splits intelligence across a strict local trust boundary using all three Firebase AI Logic hybrid modes:
> - Stage 1 runs **ONLY_ON_DEVICE** via Chrome Gemini Nano—or Apple Foundation Models on iOS—to scrub every PII field locally with **zero bytes leaving the device**.
> - Stage 2 uses **`InferenceMode.PREFER_ON_DEVICE`** for instant, zero-cost local triage with automatic cloud fallback on unsupported browsers.
> - Stage 3 escalates **only the redacted payload** via **`ONLY_IN_CLOUD`** protected by **Firebase App Check**, with an offline IndexedDB outbox when signal drops."

---

## 0:45 – 2:15 | Live Interactive Proof (Airplane Mode → Redaction → Auto-Flush → Re-Hydration)

### 0:45 – 1:15 | Offline Privacy Shield (`ONLY_ON_DEVICE`)
**Visual:**
1. Click **ONLINE · SIMULATE AIRPLANE** in the top bar → banner switches to **AIRPLANE MODE: ON**.
2. Click **1. Run Privacy Shield (ONLY_ON_DEVICE)**.
3. Hover over the green `[PERSON_1]` and `[SSN_1]` chips in the center **Privacy Shield Diff** panel so the inspector strip shows `Elena Vasquez-Morales` and `412-88-9034` locked locally in RAM with **`0 B SENT`**.
4. Briefly click the **Diff** tab to flash the side-by-side red (Raw RAM) vs green (0 Raw PII Outbound) comparison.

**Voiceover:**
> "Let's test this live. I'm flipping **Airplane Mode ON**—completely offline.
> When I run **Stage 1: Privacy Shield (`ONLY_ON_DEVICE`)**, VaultLens strips every identifier—patient name, DOB, MRN, SSN, phone, address—into a local RAM vault and generates structured **P1 CRITICAL** trauma triage immediately.
> Look at the Privacy Diff and the right-hand Telemetry HUD: **0 raw PII bytes sent, 0 total outbound bytes**, instant local latency."

### 1:15 – 1:50 | Offline Cloud Escalation Queue → Instant Auto-Flush on Reconnect
**Visual:**
1. Still in Airplane Mode, click **3. Queue Redacted Escalation (Offline Outbox)**.
2. Point cursor to the right HUD: **Persistent Offline Outbox (1)** shows `Rural ER Trauma Triage · QUEUED · 0 B raw`.
3. Now click **AIRPLANE MODE: ON** to go back **ONLINE**.
4. Watch the toast appear: *"Connection restored — auto-flushed 1 queued redacted escalation with 0 raw PII leaked"* and the amber **04 · Redacted Cloud Escalation Report** appear automatically!

**Voiceover:**
> "Now suppose the medic wants deep cardiology protocol verification for Warfarin INR 3.4 plus Aspirin allergy—and even attaches a field photo of the ECG strip.
> While we're still in Airplane Mode, clicking **Escalate** runs our programmatic `assertZeroRawPiiLeak()` guard and safely persists the sanitized payload into our **IndexedDB + Firestore Offline Outbox**.
> The moment the ambulance hits cell coverage—I turn Airplane Mode OFF—watch the outbox **auto-flush** to Cloud Gemini 2.5 Flash protected by Firebase App Check. The telemetry ledger updates live: redacted bytes transmitted, **raw PII leaked stays strictly 0 bytes**."

### 1:50 – 2:15 | Local-Only Re-Hydration + Cross-Domain Proof
**Visual:**
1. Click **RE-HYDRATE PII LOCALLY** on the Cloud Escalation card—watch `[PERSON_1]` swap seamlessly to `Elena Vasquez-Morales` strictly in browser RAM while the green banner confirms Cloud Gemini never saw the name!
2. Quickly click **Tenant Emergency Eviction** or **Whistleblower Safety Memo** on the left to show instant PII scrubbing across Legal Aid and Investigative Journalism.

**Voiceover:**
> "And here's our favorite field UX detail: clinicians don't want to read `[PERSON_1]` during an emergency. Toggling **Local Re-Hydration** swaps the real name back strictly inside local RAM—Cloud Gemini never saw it.
> The exact same pipeline protects legal aid tenants facing illegal 48-hour lockouts and confidential environmental whistleblowers."

---

## 2:15 – 3:00 | Sponsor SDK Proof, Native iOS Companion & Closing Impact
**Visual:**
1. Open the **Firebase Config** drawer briefly to show live Chrome Built-in AI (`window.LanguageModel`) diagnostics, `ReCaptchaV3Provider` + `FIREBASE_APPCHECK_DEBUG_TOKEN` support, and one-click connection to any judge's Firebase project.
2. Flash a 5-second split screen or code slide showing:
   - `src/lib/hybridAi.ts`: `InferenceMode.PREFER_ON_DEVICE` & `result.response.inferenceSource`
   - `ios-companion/VaultLensIOS/Sources/VaultLensIOS/HybridRouter.swift`: Native **Swift 6 + Apple Foundation Models (`SystemLanguageModel.default`) + Firebase AI Logic** companion with `swift test` passing 3/3 and `vitest` passing 11/11.

**Voiceover:**
> "Under the hood, VaultLens integrates real **Firebase AI Logic (`firebase/ai` v13.4)** with `InferenceMode.PREFER_ON_DEVICE`, `ONLY_ON_DEVICE`, and `ONLY_IN_CLOUD`, live `inferenceSource` telemetry, **Firebase App Check**, and **Firestore offline persistence**—plus full transparency between live SDK mode and judge sandbox fallback.
>
> And because field work happens on phones, we shipped an identical **Swift 6 / SwiftUI iOS companion** pairing **Apple Foundation Models** with **FirebaseAI** and **App Attest**, backed by automated test suites across both TypeScript and Swift.
>
> **VaultLens** proves Hybrid AI isn't just about cutting token costs—it's how we bring frontier AI safely to the clinics, courtrooms, and frontlines where privacy and offline resilience save lives. Thank you!"
