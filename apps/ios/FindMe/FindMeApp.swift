import Combine
import SwiftUI

@main
struct FindMeApp: App {
    @State private var locationManager = LocationManager()

    var body: some Scene {
        WindowGroup {
            RootView(locationManager: locationManager)
                .onAppear {
                    if Configuration.isConfigured, Configuration.isTrackingActive {
                        locationManager.resumeFromBackground()
                    }
                }
        }
    }
}

private struct RootView: View {
    let locationManager: LocationManager
    @State private var isConfigured = Configuration.isConfigured

    var body: some View {
        Group {
            if isConfigured {
                ContentView(locationManager: locationManager)
            } else {
                SetupView {
                    isConfigured = true
                    locationManager.startTracking()
                }
            }
        }
        .onReceive(NotificationCenter.default.publisher(for: UserDefaults.didChangeNotification).receive(on: RunLoop.main)) { _ in
            isConfigured = Configuration.isConfigured
        }
    }
}
