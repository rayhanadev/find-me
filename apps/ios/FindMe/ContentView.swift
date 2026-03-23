import MapKit
import SwiftUI

struct ContentView: View {
    let locationManager: LocationManager
    @State private var mapCameraPosition: MapCameraPosition = .userLocation(followsHeading: false, fallback: .automatic)
    @State private var isFollowingUser = true
    @State private var showSettings = false
    @State private var ignoreNextCameraChange = false
    @State private var showSatellite = false
    @State private var cameraHeading: Double = 0
    @State private var cameraPitch: Double = 0
    @State private var cameraCenter: CLLocationCoordinate2D = .init(latitude: 0, longitude: 0)
    @State private var cameraDistance: Double = 1000
    @Environment(\.scenePhase) private var scenePhase

    private var mapStyle: MapStyle {
        showSatellite
            ? .imagery(elevation: .realistic)
            : .standard(pointsOfInterest: .excludingAll)
    }

    var body: some View {
        Map(position: $mapCameraPosition, interactionModes: .all) {
            UserAnnotation()
        }
        .mapStyle(mapStyle)
        .mapControls {}
        .ignoresSafeArea(edges: .top)
        .onMapCameraChange(frequency: .continuous) { context in
            cameraHeading = context.camera.heading
            cameraPitch = context.camera.pitch
            cameraCenter = context.camera.centerCoordinate
            cameraDistance = context.camera.distance
            if !ignoreNextCameraChange {
                isFollowingUser = false
            }
        }
        .overlay(alignment: .topTrailing) {
            mapControlsView
                .padding(.trailing, Theme.edgePadding)
                .padding(.top, 8)
        }
        .overlay(alignment: .bottomTrailing) {
            quickMenuView
                .padding(.trailing, Theme.edgePadding)
                .padding(.bottom, 32)
        }
        .sheet(isPresented: $showSettings) {
            SettingsView(locationManager: locationManager)
        }
        .onChange(of: scenePhase) {
            if scenePhase == .active {
                locationManager.syncNow()
            }
        }
    }

    // MARK: - Map Controls

    private var mapControlsView: some View {
        VStack(spacing: Theme.groupSpacing) {
            // Terrain + Location
            GlassEffectContainer(spacing: 0) {
                VStack(spacing: 0) {
                    Button {
                        withAnimation { showSatellite.toggle() }
                    } label: {
                        Image(systemName: showSatellite ? "globe.americas.fill" : "map")
                            .font(Theme.controlIcon)
                            .frame(width: Theme.controlSize, height: Theme.controlSize)
                            .accessibilityLabel(showSatellite ? "Standard map" : "Satellite map")
                    }

                    Divider().frame(width: Theme.dividerWidth)

                    Button(action: recenter) {
                        Image(systemName: isFollowingUser ? "location.fill" : "location")
                            .font(Theme.controlIcon)
                            .foregroundStyle(isFollowingUser ? Color.accentColor : .primary)
                            .frame(width: Theme.controlSize, height: Theme.controlSize)
                            .accessibilityLabel("Re-center map")
                    }
                }
                .glassEffect(.regular, in: .rect(cornerRadius: Theme.controlRadius))
            }

            // 3D toggle
            GlassEffectContainer(spacing: 0) {
                Button(action: togglePitch) {
                    Text("3D")
                        .font(Theme.controlLabel)
                        .foregroundStyle(cameraPitch > 1 ? Color.accentColor : .primary)
                        .frame(width: Theme.controlSize, height: Theme.controlSize)
                        .accessibilityLabel(cameraPitch > 1 ? "Switch to 2D" : "Switch to 3D")
                }
                .glassEffect(.regular.interactive(), in: .rect(cornerRadius: Theme.controlRadius))
            }

            // Compass
            GlassEffectContainer(spacing: 0) {
                Button(action: resetHeading) {
                    VStack(spacing: 1) {
                        Image(systemName: "arrowtriangle.up.fill")
                            .font(.system(size: 8))
                            .foregroundStyle(.red)
                        Text("N")
                            .font(.system(size: 12, weight: .heavy))
                    }
                    .rotationEffect(.degrees(-cameraHeading))
                    .frame(width: Theme.controlSize, height: Theme.controlSize)
                    .accessibilityLabel("Reset heading to north")
                }
                .glassEffect(.regular.interactive(), in: .circle)
            }
        }
    }

    // MARK: - Quick Menu

    private var quickMenuView: some View {
        GlassEffectContainer(spacing: 0) {
            Menu {
                Button {
                    if locationManager.isTracking {
                        locationManager.stopTracking()
                    } else {
                        locationManager.startTracking()
                    }
                } label: {
                    Label(
                        locationManager.isTracking ? "Pause Tracking" : "Resume Tracking",
                        systemImage: locationManager.isTracking ? "pause.fill" : "play.fill"
                    )
                }

                Button { showSettings = true } label: {
                    Label("Settings", systemImage: "gearshape")
                }
            } label: {
                Image(systemName: "ellipsis")
                    .font(Theme.controlIcon)
                    .frame(width: Theme.controlSize, height: Theme.controlSize)
            }
            .glassEffect(.regular.interactive(), in: .circle)
        }
    }

    // MARK: - Actions

    private func animateCamera(to position: MapCameraPosition) {
        ignoreNextCameraChange = true
        withAnimation(.easeInOut(duration: 0.3)) {
            mapCameraPosition = position
        }
        DispatchQueue.main.asyncAfter(deadline: .now() + 0.5) {
            ignoreNextCameraChange = false
        }
    }

    private func recenter() {
        animateCamera(to: .userLocation(followsHeading: false, fallback: .automatic))
        isFollowingUser = true
    }

    private func togglePitch() {
        let newPitch: Double = cameraPitch < 1 ? 45 : 0
        animateCamera(to: .camera(MapCamera(
            centerCoordinate: cameraCenter,
            distance: cameraDistance,
            heading: cameraHeading,
            pitch: newPitch
        )))
    }

    private func resetHeading() {
        animateCamera(to: .camera(MapCamera(
            centerCoordinate: cameraCenter,
            distance: cameraDistance,
            heading: 0,
            pitch: cameraPitch
        )))
    }
}
