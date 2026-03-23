import Foundation
import Security
import UIKit

nonisolated enum Configuration {
    static let batchSizeThreshold = 50
    static let batchTimeInterval: TimeInterval = 15
    static let maxRetryDelay: TimeInterval = 60
    static let geofenceRadius: Double = 50

    #if DEBUG
    static let serverBaseURL = "http://localhost:3000"
    #else
    static let serverBaseURL = "https://find-me.vercel.app"
    #endif

    // MARK: - UserDefaults Keys

    private static let deviceTokenKey = "findme_device_token"
    private static let deviceIdKey = "findme_device_id"
    private static let trackingActiveKey = "findme_tracking_active"

    // MARK: - Device Token (stored in Keychain)

    static var deviceToken: String? {
        get {
            let query: [String: Any] = [
                kSecClass as String: kSecClassGenericPassword,
                kSecAttrAccount as String: deviceTokenKey,
                kSecReturnData as String: true,
                kSecMatchLimit as String: kSecMatchLimitOne,
            ]
            var result: AnyObject?
            let status = SecItemCopyMatching(query as CFDictionary, &result)
            guard status == errSecSuccess, let data = result as? Data else { return nil }
            return String(data: data, encoding: .utf8)
        }
        set {
            let deleteQuery: [String: Any] = [
                kSecClass as String: kSecClassGenericPassword,
                kSecAttrAccount as String: deviceTokenKey,
            ]
            SecItemDelete(deleteQuery as CFDictionary)

            guard let newValue, let data = newValue.data(using: .utf8) else { return }
            let addQuery: [String: Any] = [
                kSecClass as String: kSecClassGenericPassword,
                kSecAttrAccount as String: deviceTokenKey,
                kSecValueData as String: data,
            ]
            SecItemAdd(addQuery as CFDictionary, nil)
        }
    }

    // MARK: - Device

    static var deviceId: String {
        if let cached = UserDefaults.standard.string(forKey: deviceIdKey) {
            return cached
        }
        let id = UUID().uuidString
        UserDefaults.standard.set(id, forKey: deviceIdKey)
        return id
    }

    @MainActor static var deviceName: String {
        UIDevice.current.name
    }

    // MARK: - State

    static var isTrackingActive: Bool {
        get { UserDefaults.standard.bool(forKey: trackingActiveKey) }
        set { UserDefaults.standard.set(newValue, forKey: trackingActiveKey) }
    }

    static var isConfigured: Bool {
        guard let token = deviceToken, !token.isEmpty else { return false }
        return true
    }
}
