import Testing
@testable import VaultLensCore
@testable import VaultLensIOS

@Test func redactsAllSensitiveFieldsWithZeroRawPiiLeak() throws {
    let shield = LocalPrivacyShield()
    let note = """
    Patient Name: Elena Vasquez-Morales
    DOB: 04/19/1962
    MRN: MRN-8842109
    SSN: 412-88-9034
    Phone: (505) 555-0194
    Contact: m.vasquez.nm@example.org
    """

    let bundle = shield.redact(note)
    #expect(bundle.verifiedZeroLeak == true)
    #expect(bundle.spans.count == 6)
    #expect(!bundle.sanitizedText.contains("Elena Vasquez-Morales"))
    #expect(!bundle.sanitizedText.contains("412-88-9034"))
    #expect(!bundle.sanitizedText.contains("MRN-8842109"))
    #expect(bundle.sanitizedText.contains("[PERSON_1]"))
    #expect(bundle.sanitizedText.contains("[SSN_1]"))

    try LocalPrivacyShield.assertZeroRawPiiLeak(
        outboundPayload: bundle.sanitizedText,
        rawValues: bundle.spans.map(\.originalValue)
    )

    let rehydrated = LocalPrivacyShield.rehydrateLocally(bundle.sanitizedText, vaultMap: bundle.vaultMap)
    #expect(rehydrated.contains("Elena Vasquez-Morales"))
    #expect(rehydrated.contains("412-88-9034"))
}

@Test func blocksCloudTransmissionWhenRawPiiRemains() {
    #expect(throws: PrivacyShieldError.rawPiiLeakDetected(count: 1)) {
        try LocalPrivacyShield.assertZeroRawPiiLeak(
            outboundPayload: "Unredacted SSN 412-88-9034 in cloud prompt",
            rawValues: ["412-88-9034"]
        )
    }
}

@Test func hybridRouterQueuesOfflineAndFlushesOnReconnect() async throws {
    let router = VaultLensHybridRouter(simulatedOffline: true)
    let doc = """
    Patient Name: Elena Vasquez-Morales
    SSN: 412-88-9034
    Acute crushing chest pain, ST-elevation in V2-V4.
    """

    // Stage 1: ONLY_ON_DEVICE works offline with 0 outbound bytes
    let localOutcome = try await router.runTriage(rawDocument: doc, mode: .onlyOnDevice)
    #expect(localOutcome.outboundBytes == 0)
    #expect(localOutcome.rawPiiBytesTransmitted == 0)
    #expect(localOutcome.queuedOffline == false)

    // Stage 2: ONLY_IN_CLOUD queues offline when network is unavailable
    let queuedOutcome = try await router.runTriage(rawDocument: doc, mode: .onlyInCloud)
    #expect(queuedOutcome.queuedOffline == true)
    #expect(queuedOutcome.sourceUsed == .queuedOffline)
    #expect(await router.queuedItems().count == 1)

    // Stage 3: Reconnect flushes outbox cleanly
    await router.setSimulatedOffline(false)
    let flushed = try await router.flushOfflineOutbox()
    #expect(flushed.count == 1)
    #expect(flushed[0].rawPiiBytesTransmitted == 0)
    #expect(await router.queuedItems().count == 0)
}
