import CoreLocation
import Foundation

@Observable @MainActor
final class LocationManager: NSObject, CLLocationManagerDelegate {
    private let clManager = CLLocationManager()
    private let motionService = MotionActivityService()
    private let store = LocationStore()
    private let syncService: SyncService
    private var syncTimer: Timer?
    private var previousMotionState: MotionState = .unknown
    nonisolated private static let geofenceId = "stationary-fence"

    private(set) var isTracking = false
    private(set) var lastSyncTime: Date?
    private(set) var lastSyncFailed = false

    override init() {
        syncService = SyncService(store: store)
        super.init()
        clManager.delegate = self
    }

    // MARK: - Public

    func startTracking() {
        let status = clManager.authorizationStatus
        if status == .notDetermined {
            clManager.requestAlwaysAuthorization()
            return
        }
        guard status == .authorizedAlways || status == .authorizedWhenInUse else { return }

        isTracking = true
        Configuration.isTrackingActive = true
        clManager.startMonitoringSignificantLocationChanges()
        motionService.startMonitoring()
        startGPS()
        startSyncTimer()
        syncNow()
    }

    func stopTracking() {
        isTracking = false
        Configuration.isTrackingActive = false
        clManager.stopUpdatingLocation()
        clManager.stopMonitoringSignificantLocationChanges()
        clearGeofence()
        motionService.stopMonitoring()
        syncTimer?.invalidate()
        syncTimer = nil
        syncNow()
    }

    func resumeFromBackground() {
        guard Configuration.isTrackingActive else { return }
        isTracking = true
        clManager.startMonitoringSignificantLocationChanges()
        motionService.startMonitoring()
        startGPS()
        startSyncTimer()
    }

    func syncNow() {
        Task {
            await syncService.sync()
            lastSyncTime = await syncService.lastSyncTime
            lastSyncFailed = await syncService.lastSyncFailed
        }
    }

    // MARK: - GPS

    private func startGPS() {
        clManager.desiredAccuracy = kCLLocationAccuracyBest
        clManager.distanceFilter = 10
        if Bundle.main.backgroundModes.contains("location") {
            clManager.allowsBackgroundLocationUpdates = true
            clManager.showsBackgroundLocationIndicator = true
        }
        clManager.startUpdatingLocation()
        clearGeofence()
    }

    private func stopGPSAndSetGeofence(at coordinate: CLLocationCoordinate2D) {
        clManager.stopUpdatingLocation()
        let region = CLCircularRegion(
            center: coordinate,
            radius: Configuration.geofenceRadius,
            identifier: Self.geofenceId
        )
        region.notifyOnExit = true
        region.notifyOnEntry = false
        clManager.startMonitoring(for: region)
    }

    private func clearGeofence() {
        for region in clManager.monitoredRegions where region.identifier == Self.geofenceId {
            clManager.stopMonitoring(for: region)
        }
    }

    // MARK: - Sync Timer

    private func startSyncTimer() {
        syncTimer?.invalidate()
        syncTimer = Timer.scheduledTimer(withTimeInterval: Configuration.batchTimeInterval, repeats: true) { [weak self] _ in
            guard let self else { return }
            Task { @MainActor in self.syncNow() }
        }
    }

    // MARK: - Motion

    private func handleMotionStateChange() {
        let newState = motionService.currentState
        guard newState != previousMotionState else { return }
        previousMotionState = newState
        guard isTracking else { return }

        switch newState {
        case .stationary:
            if let last = clManager.location?.coordinate {
                stopGPSAndSetGeofence(at: last)
            }
        case .walking, .running, .driving, .unknown:
            startGPS()
        }
    }

    // MARK: - CLLocationManagerDelegate

    nonisolated func locationManager(_ manager: CLLocationManager, didUpdateLocations locations: [CLLocation]) {
        Task { @MainActor in
            for location in locations {
                let point = LocationPoint(from: location, motionState: motionService.currentState)
                await store.append(point)
            }

            handleMotionStateChange()

            let batchCount = await store.currentBatchCount
            if batchCount >= Configuration.batchSizeThreshold {
                syncNow()
            }
        }
    }

    nonisolated func locationManager(_ manager: CLLocationManager, didExitRegion region: CLRegion) {
        guard region.identifier == Self.geofenceId else { return }
        Task { @MainActor in startGPS() }
    }

    nonisolated func locationManagerDidChangeAuthorization(_ manager: CLLocationManager) {
        Task { @MainActor in
            if manager.authorizationStatus == .authorizedAlways || manager.authorizationStatus == .authorizedWhenInUse {
                if isTracking { startGPS() }
            }
        }
    }
}

private extension Bundle {
    var backgroundModes: [String] {
        infoDictionary?["UIBackgroundModes"] as? [String] ?? []
    }
}
