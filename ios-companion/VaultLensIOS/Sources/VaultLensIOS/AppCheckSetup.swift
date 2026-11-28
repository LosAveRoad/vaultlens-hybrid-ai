import Foundation
import VaultLensCore

#if canImport(FirebaseCore)
import FirebaseCore
#endif

#if canImport(FirebaseAppCheck)
import FirebaseAppCheck
#endif

/// Configures Firebase App Check before FirebaseApp.configure() as required by #BuildHybridAI.
/// - Release builds on iOS use Apple App Attest (`AppAttestProviderFactory`) with DeviceCheck fallback.
/// - Debug / Simulator builds use `AppCheckDebugProviderFactory` to print a local debug token.
public enum VaultLensAppCheckBootstrap {
    public static func configureIfAvailable() {
        #if canImport(FirebaseAppCheck) && canImport(FirebaseCore)
        #if DEBUG
        let providerFactory = AppCheckDebugProviderFactory()
        #else
        let providerFactory = VaultLensAppAttestFactory()
        #endif
        AppCheck.setAppCheckProviderFactory(providerFactory)
        if FirebaseApp.app() == nil {
            FirebaseApp.configure()
        }
        #endif
    }
}

#if canImport(FirebaseAppCheck) && canImport(FirebaseCore)
private final class VaultLensAppAttestFactory: NSObject, AppCheckProviderFactory {
    func createProvider(with app: FirebaseApp) -> AppCheckProvider? {
        #if os(iOS)
        return AppAttestProvider(app: app)
        #else
        return AppCheckDebugProvider(app: app)
        #endif
    }
}
#endif
