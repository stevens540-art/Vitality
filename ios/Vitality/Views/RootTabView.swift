import SwiftUI

struct RootTabView: View {
    var body: some View {
        TabView {
            TodayView()
                .tabItem { Label("Today", systemImage: "leaf.fill") }
            FoodCameraView()
                .tabItem { Label("Food", systemImage: "camera.fill") }
            TrackersView()
                .tabItem { Label("Trackers", systemImage: "heart.text.square.fill") }
            SettingsView()
                .tabItem { Label("Health", systemImage: "heart.fill") }
        }
        .tint(Color(red: 0.12, green: 0.42, blue: 0.29))
    }
}
