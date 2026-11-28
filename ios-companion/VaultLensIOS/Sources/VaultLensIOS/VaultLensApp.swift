#if os(iOS) && canImport(SwiftUI)
import SwiftUI

/// Entry point for the VaultLens iOS SwiftUI companion app.
/// Initializes Firebase App Check (App Attest in Release, Debug Provider in Simulator/Debug)
/// prior to rendering the hybrid on-device + cloud field triage interface.
public struct VaultLensApp: App {
    public init() {
        VaultLensAppCheckBootstrap.configureIfAvailable()
    }

    public var body: some Scene {
        WindowGroup {
            TriageView()
        }
    }
}
#endif
