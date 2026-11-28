import Foundation

/// Mirrors Firebase AI Logic's InferenceMode on Apple platforms.
public enum VaultInferenceMode: String, Sendable, Codable, CaseIterable {
    case onlyOnDevice = "ONLY_ON_DEVICE"
    case preferOnDevice = "PREFER_ON_DEVICE"
    case onlyInCloud = "ONLY_IN_CLOUD"
}

public enum VaultInferenceSource: String, Sendable, Codable {
    case appleFoundationModel = "ON_DEVICE_APPLE_FOUNDATION_MODEL"
    case firebaseCloudGemini = "IN_CLOUD_GEMINI"
    case localDeterministicFallback = "LOCAL_DETERMINISTIC_FALLBACK"
    case queuedOffline = "QUEUED_OFFLINE"
}

public enum PiiCategory: String, Sendable, Codable {
    case person = "PERSON"
    case ssn = "SSN"
    case email = "EMAIL"
    case phone = "PHONE"
    case mrn = "MRN"
    case dob = "DOB"
    case badgeId = "BADGE_ID"
}

public struct PiiSpan: Sendable, Codable, Equatable, Identifiable {
    public let id: String
    public let category: PiiCategory
    public let token: String
    public let originalValue: String

    public init(id: String, category: PiiCategory, token: String, originalValue: String) {
        self.id = id
        self.category = category
        self.token = token
        self.originalValue = originalValue
    }
}

public struct RedactionBundle: Sendable, Codable, Equatable {
    public let originalText: String
    public let sanitizedText: String
    public let spans: [PiiSpan]
    public let vaultMap: [String: String]
    public let verifiedZeroLeak: Bool

    public init(
        originalText: String,
        sanitizedText: String,
        spans: [PiiSpan],
        vaultMap: [String: String],
        verifiedZeroLeak: Bool
    ) {
        self.originalText = originalText
        self.sanitizedText = sanitizedText
        self.spans = spans
        self.vaultMap = vaultMap
        self.verifiedZeroLeak = verifiedZeroLeak
    }
}

public enum PrivacyShieldError: Error, LocalizedError, Equatable {
    case rawPiiLeakDetected(count: Int)
    case onDeviceUnavailableOffline

    public var errorDescription: String? {
        switch self {
        case .rawPiiLeakDetected(let count):
            return "PRIVACY_SHIELD_BLOCKED: Refused cloud escalation because \(count) raw PII item(s) remained."
        case .onDeviceUnavailableOffline:
            return "On-device model unavailable while device is offline."
        }
    }
}

/// Strictly on-device PII redaction & leak verification engine shared across iOS/macOS.
public struct LocalPrivacyShield: Sendable {
    private struct Rule {
        let category: PiiCategory
        let pattern: String
        let captureGroup: Int
    }

    private static let rules: [Rule] = [
        Rule(category: .ssn, pattern: #"\b\d{3}-\d{2}-\d{4}\b"#, captureGroup: 0),
        Rule(category: .email, pattern: #"\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b"#, captureGroup: 0),
        Rule(category: .mrn, pattern: #"\bMRN-[A-Z0-9-]{4,}\b"#, captureGroup: 0),
        Rule(category: .badgeId, pattern: #"\bEMP-[A-Z0-9-]{4,}\b"#, captureGroup: 0),
        Rule(category: .phone, pattern: #"(?:\+1[\s.-]?)?\(?\d{3}\)?[\s.-]\d{3}[\s.-]\d{4}\b"#, captureGroup: 0),
        Rule(category: .dob, pattern: #"(?:DOB|Date of Birth)\s*:\s*(\d{1,2}[/-]\d{1,2}[/-]\d{2,4})"#, captureGroup: 1),
        Rule(
            category: .person,
            pattern: #"(?:Patient Name|Client Name|Source Name)\s*:\s*((?:Dr\.\s+)?[A-Z][a-z]+(?:\s+[A-Z]\.?)?(?:[\s-][A-Z][a-z]+){1,2})"#,
            captureGroup: 1
        ),
    ]

    public init() {}

    public func redact(_ input: String) -> RedactionBundle {
        struct RawMatch {
            let category: PiiCategory
            let range: NSRange
            let value: String
        }

        let nsInput = input as NSString
        let fullRange = NSRange(location: 0, length: nsInput.length)
        var candidates: [RawMatch] = []

        for rule in Self.rules {
            guard let regex = try? NSRegularExpression(pattern: rule.pattern, options: []) else {
                continue
            }
            for match in regex.matches(in: input, options: [], range: fullRange) {
                let targetRange = rule.captureGroup < match.numberOfRanges
                    ? match.range(at: rule.captureGroup)
                    : match.range
                guard targetRange.location != NSNotFound, targetRange.length > 0 else { continue }
                let value = nsInput.substring(with: targetRange)
                candidates.append(RawMatch(category: rule.category, range: targetRange, value: value))
            }
        }

        candidates.sort { lhs, rhs in
            if lhs.range.location != rhs.range.location {
                return lhs.range.location < rhs.range.location
            }
            return lhs.range.length > rhs.range.length
        }

        var accepted: [RawMatch] = []
        for candidate in candidates {
            let overlaps = accepted.contains { existing in
                let lhsEnd = candidate.range.location + candidate.range.length
                let rhsEnd = existing.range.location + existing.range.length
                return candidate.range.location < rhsEnd && lhsEnd > existing.range.location
            }
            if !overlaps {
                accepted.append(candidate)
            }
        }

        var categoryCounts: [PiiCategory: Int] = [:]
        var valueToToken: [String: String] = [:]
        var vaultMap: [String: String] = [:]
        var spans: [PiiSpan] = []

        var output = ""
        var cursor = 0

        for (index, item) in accepted.enumerated() {
            if item.range.location > cursor {
                let plainRange = NSRange(location: cursor, length: item.range.location - cursor)
                output += nsInput.substring(with: plainRange)
            }

            let key = "\(item.category.rawValue)::\(item.value.lowercased())"
            let token: String
            if let existingToken = valueToToken[key] {
                token = existingToken
            } else {
                let count = (categoryCounts[item.category] ?? 0) + 1
                categoryCounts[item.category] = count
                token = "[\(item.category.rawValue)_\(count)]"
                valueToToken[key] = token
                vaultMap[token] = item.value
            }

            output += token
            spans.append(PiiSpan(id: "ios-pii-\(index + 1)", category: item.category, token: token, originalValue: item.value))
            cursor = item.range.location + item.range.length
        }

        if cursor < nsInput.length {
            output += nsInput.substring(from: cursor)
        }

        let zeroLeak = Self.findLeakedPii(in: output, rawValues: spans.map(\.originalValue)).isEmpty

        return RedactionBundle(
            originalText: input,
            sanitizedText: output,
            spans: spans,
            vaultMap: vaultMap,
            verifiedZeroLeak: zeroLeak
        )
    }

    public static func findLeakedPii(in outboundPayload: String, rawValues: [String]) -> [String] {
        let lowered = outboundPayload.lowercased()
        return rawValues.filter { raw in
            let clean = raw.trimmingCharacters(in: .whitespacesAndNewlines)
            return clean.count >= 3 && lowered.contains(clean.lowercased())
        }
    }

    public static func assertZeroRawPiiLeak(outboundPayload: String, rawValues: [String]) throws {
        let leaked = findLeakedPii(in: outboundPayload, rawValues: rawValues)
        if !leaked.isEmpty {
            throw PrivacyShieldError.rawPiiLeakDetected(count: leaked.count)
        }
    }

    public static func rehydrateLocally(_ text: String, vaultMap: [String: String]) -> String {
        var result = text
        for (token, originalValue) in vaultMap {
            result = result.replacingOccurrences(of: token, with: originalValue)
        }
        return result
    }
}
