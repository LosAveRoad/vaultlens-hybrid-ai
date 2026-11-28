// swift-tools-version: 6.0
import PackageDescription

let package = Package(
    name: "VaultLensIOS",
    platforms: [
        .iOS(.v18),
        .macOS(.v15),
    ],
    products: [
        .library(
            name: "VaultLensCore",
            targets: ["VaultLensCore"]
        ),
        .library(
            name: "VaultLensIOS",
            targets: ["VaultLensIOS"]
        ),
    ],
    dependencies: [
        // When opening in Xcode for iOS App target builds with live Firebase AI Logic + App Check:
        // .package(url: "https://github.com/firebase/firebase-ios-sdk.git", from: "12.13.0"),
    ],
    targets: [
        .target(
            name: "VaultLensCore",
            path: "Sources/VaultLensCore"
        ),
        .target(
            name: "VaultLensIOS",
            dependencies: [
                "VaultLensCore",
                // .product(name: "FirebaseCore", package: "firebase-ios-sdk"),
                // .product(name: "FirebaseAI", package: "firebase-ios-sdk"),
                // .product(name: "FirebaseAppCheck", package: "firebase-ios-sdk"),
                // .product(name: "FirebaseFirestore", package: "firebase-ios-sdk"),
            ],
            path: "Sources/VaultLensIOS"
        ),
        .testTarget(
            name: "VaultLensCoreTests",
            dependencies: ["VaultLensCore", "VaultLensIOS"],
            path: "Tests/VaultLensCoreTests"
        ),
    ]
)
