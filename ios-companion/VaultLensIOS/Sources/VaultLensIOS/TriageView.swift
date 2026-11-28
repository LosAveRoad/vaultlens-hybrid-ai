#if os(iOS) && canImport(SwiftUI)
import SwiftUI
import VaultLensCore

public struct TriageView: View {
    @State private var inputText: String = """
    Patient Name: Elena Vasquez-Morales
    DOB: 04/19/1962
    MRN: MRN-8842109
    SSN: 412-88-9034
    Phone: (505) 555-0194
    Chief Complaint: Acute substernal chest pain, ST-elevation V2-V4, Warfarin INR 3.4, Aspirin allergy.
    """
    @State private var selectedMode: VaultInferenceMode = .preferOnDevice
    @State private var airplaneMode: Bool = false
    @State private var outcome: HybridTriageOutcome?
    @State private var queuedCount: Int = 0
    @State private var statusError: String?

    private let router = VaultLensHybridRouter()

    public init() {}

    public var body: some View {
        NavigationStack {
            List {
                Section("Hybrid Inference Controls") {
                    Picker("Inference Mode", selection: $selectedMode) {
                        Text("ONLY_ON_DEVICE (Apple FM)").tag(VaultInferenceMode.onlyOnDevice)
                        Text("PREFER_ON_DEVICE (Hybrid)").tag(VaultInferenceMode.preferOnDevice)
                        Text("ONLY_IN_CLOUD (Redacted)").tag(VaultInferenceMode.onlyInCloud)
                    }
                    Toggle("Simulate Airplane Mode (Offline)", isOn: $airplaneMode)
                        .onChange(of: airplaneMode) { _, newValue in
                            Task {
                                await router.setSimulatedOffline(newValue)
                                if !newValue {
                                    _ = try? await router.flushOfflineOutbox()
                                    queuedCount = await router.queuedItems().count
                                }
                            }
                        }
                }

                Section("Field Intake (Local-Only Memory)") {
                    TextEditor(text: $inputText)
                        .frame(minHeight: 140)
                        .font(.system(.footnote, design: .monospaced))
                    Button("Run VaultLens Hybrid Triage") {
                        Task { await executeTriage() }
                    }
                    .buttonStyle(.borderedProminent)
                }

                if let outcome {
                    Section("Routing Telemetry & Zero-Leak Proof") {
                        LabeledContent("Source Engine", value: outcome.sourceUsed.rawValue)
                        LabeledContent("Priority", value: outcome.priority)
                        LabeledContent("Latency", value: "\(outcome.latencyMs) ms")
                        LabeledContent("PII Stripped", value: "\(outcome.redaction.spans.count) tokens")
                        LabeledContent("Raw PII Leaked", value: "\(outcome.rawPiiBytesTransmitted) B")
                        LabeledContent("Sanitized Sent", value: "\(outcome.outboundBytes) B")
                        LabeledContent("Offline Outbox", value: "\(queuedCount) queued")
                    }

                    Section("Sanitized Payload Preview") {
                        Text(outcome.redaction.sanitizedText)
                            .font(.system(.caption, design: .monospaced))
                    }

                    Section("Assessment") {
                        Text(outcome.summary)
                            .font(.subheadline)
                    }
                }

                if let statusError {
                    Section("Diagnostics") {
                        Text(statusError)
                            .foregroundStyle(.red)
                    }
                }
            }
            .navigationTitle("VaultLens iOS")
        }
    }

    private func executeTriage() async {
        statusError = nil
        do {
            await router.setSimulatedOffline(airplaneMode)
            let result = try await router.runTriage(rawDocument: inputText, mode: selectedMode)
            outcome = result
            queuedCount = await router.queuedItems().count
        } catch {
            statusError = error.localizedDescription
        }
    }
}
#endif

