import SwiftUI

@main
struct VitalityApp: App {
    @StateObject private var health = HealthKitManager.shared
    @StateObject private var settings = AppSettings.shared

    var body: some Scene {
        WindowGroup {
            RootTabView()
                .environmentObject(health)
                .environmentObject(settings)
                .task {
                    await health.requestAuthorization()
                    await health.refreshToday()
                }
        }
    }
}
