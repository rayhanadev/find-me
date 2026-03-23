import Foundation

actor LocationStore {
    private let batchDirectory: URL
    private var currentBatch: [LocationPoint] = []

    init() {
        let appSupport = FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask).first!
        batchDirectory = appSupport.appendingPathComponent("batches", isDirectory: true)
        try? FileManager.default.createDirectory(at: batchDirectory, withIntermediateDirectories: true)
    }

    func append(_ point: LocationPoint) {
        currentBatch.append(point)
    }

    var currentBatchCount: Int {
        currentBatch.count
    }

    func flushAndGetPending() -> [(id: String, url: URL, points: [LocationPoint])] {
        if !currentBatch.isEmpty {
            let batchId = UUID().uuidString
            let fileURL = batchDirectory.appendingPathComponent("\(batchId).json")
            if let data = try? JSONEncoder().encode(currentBatch) {
                try? data.write(to: fileURL)
            }
            currentBatch = []
        }

        guard let files = try? FileManager.default.contentsOfDirectory(at: batchDirectory, includingPropertiesForKeys: nil) else {
            return []
        }

        return files.compactMap { url in
            guard url.pathExtension == "json" else { return nil }
            guard let data = try? Data(contentsOf: url),
                  let points = try? JSONDecoder().decode([LocationPoint].self, from: data) else {
                return nil
            }
            let id = url.deletingPathExtension().lastPathComponent
            return (id: id, url: url, points: points)
        }
    }

    func markSent(url: URL) {
        try? FileManager.default.removeItem(at: url)
    }
}
