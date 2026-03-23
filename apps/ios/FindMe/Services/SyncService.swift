import Foundation

actor SyncService {
    private let store: LocationStore
    private var retryDelays: [String: TimeInterval] = [:]
    private(set) var lastSyncTime: Date?
    private(set) var lastSyncFailed: Bool = false

    init(store: LocationStore) {
        self.store = store
    }

    func sync() async {
        guard Configuration.isConfigured,
              let deviceToken = Configuration.deviceToken,
              let url = URL(string: "\(Configuration.serverBaseURL)/api/locations") else {
            return
        }

        let batches = await store.flushAndGetPending()
        guard !batches.isEmpty else { return }

        var anyFailed = false

        for batch in batches {
            let delay = retryDelays[batch.id] ?? 0
            if delay > 0 {
                try? await Task.sleep(for: .seconds(delay))
            }

            let success = await sendBatch(points: batch.points, to: url, token: deviceToken)
            if success {
                await store.markSent(url: batch.url)
                retryDelays.removeValue(forKey: batch.id)
                lastSyncTime = Date()
            } else {
                anyFailed = true
                let currentDelay = retryDelays[batch.id] ?? 1
                retryDelays[batch.id] = min(currentDelay * 2, Configuration.maxRetryDelay)
            }
        }

        lastSyncFailed = anyFailed
    }

    private func sendBatch(points: [LocationPoint], to url: URL, token: String) async -> Bool {
        var request = URLRequest(url: url)
        request.httpMethod = "POST"
        request.setValue("application/json", forHTTPHeaderField: "Content-Type")
        request.setValue("Bearer \(token)", forHTTPHeaderField: "Authorization")
        request.timeoutInterval = 30

        struct BatchPayload: Encodable {
            let device_id: String
            let batch: [LocationPoint]
        }

        let payload = BatchPayload(device_id: Configuration.deviceId, batch: points)

        let encoder = JSONEncoder()
        encoder.dateEncodingStrategy = .iso8601

        guard let body = try? encoder.encode(payload) else { return false }
        request.httpBody = body

        do {
            let (_, response) = try await URLSession.shared.data(for: request)
            guard let httpResponse = response as? HTTPURLResponse else { return false }
            return (200...299).contains(httpResponse.statusCode)
        } catch {
            return false
        }
    }
}
