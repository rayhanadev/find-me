import CoreMotion
import Foundation

@Observable @MainActor
final class MotionActivityService {
    private let activityManager = CMMotionActivityManager()
    private(set) var currentState: MotionState = .unknown

    func startMonitoring() {
        guard CMMotionActivityManager.isActivityAvailable() else { return }

        activityManager.startActivityUpdates(to: .main) { [weak self] activity in
            guard let activity else { return }
            Task { @MainActor in
                self?.currentState = MotionState(from: activity)
            }
        }
    }

    func stopMonitoring() {
        activityManager.stopActivityUpdates()
        currentState = .unknown
    }
}

extension MotionState {
    init(from activity: CMMotionActivity) {
        if activity.automotive {
            self = .driving
        } else if activity.running {
            self = .running
        } else if activity.walking {
            self = .walking
        } else if activity.stationary {
            self = .stationary
        } else {
            self = .unknown
        }
    }
}
