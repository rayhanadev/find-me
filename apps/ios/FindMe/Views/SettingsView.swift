import SwiftUI

struct SettingsView: View {
    let locationManager: LocationManager
    @Environment(\.dismiss) private var dismiss

    var body: some View {
        NavigationStack {
            Form {
                trackingSection
                deviceSection
                disconnectSection
            }
            .navigationTitle("Settings")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .confirmationAction) {
                    Button("Done") { dismiss() }
                }
            }
        }
    }

    // MARK: - Sections

    private var trackingSection: some View {
        Section {
            Toggle(
                "Location Tracking",
                isOn: Binding(
                    get: { locationManager.isTracking },
                    set: { $0 ? locationManager.startTracking() : locationManager.stopTracking() }
                )
            )

            LabeledContent("Status") {
                HStack(spacing: 6) {
                    Circle()
                        .fill(statusColor)
                        .frame(width: Theme.dotSize, height: Theme.dotSize)
                    Text(statusLabel)
                        .foregroundStyle(.secondary)
                }
            }

            LabeledContent("Last Sync") {
                Text(lastSyncText)
                    .foregroundStyle(.secondary)
            }
        }
    }

    private var deviceSection: some View {
        Section("Device") {
            LabeledContent("Device ID") {
                Text(Configuration.deviceId)
                    .font(.caption.monospaced())
                    .textSelection(.enabled)
            }

            LabeledContent("Device Name") {
                Text(Configuration.deviceName)
                    .foregroundStyle(.secondary)
            }
        }
    }

    private var disconnectSection: some View {
        Section {
            Button("Disconnect", role: .destructive) {
                locationManager.stopTracking()
                Configuration.deviceToken = nil
                Configuration.isTrackingActive = false
                dismiss()
            }
        } footer: {
            Text("Unpairs this device and stops tracking.")
        }
    }

    // MARK: - Computed Properties

    private var statusColor: Color {
        if !locationManager.isTracking { return .gray }
        if locationManager.lastSyncFailed { return .red }
        return .green
    }

    private var statusLabel: String {
        if !locationManager.isTracking { return "Paused" }
        if locationManager.lastSyncFailed { return "Disconnected" }
        if locationManager.lastSyncTime != nil { return "Connected" }
        return "Connecting"
    }

    private var lastSyncText: String {
        guard let lastSync = locationManager.lastSyncTime else { return "Never" }
        let seconds = Int(-lastSync.timeIntervalSinceNow)
        if seconds < 5 { return "Just now" }
        if seconds < 60 { return "\(seconds)s ago" }
        let minutes = seconds / 60
        if minutes < 60 { return "\(minutes)m ago" }
        return "\(minutes / 60)h ago"
    }
}
