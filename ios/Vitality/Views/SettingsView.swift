import SwiftUI

struct SettingsView: View {
    @EnvironmentObject private var health: HealthKitManager
    @EnvironmentObject private var settings: AppSettings

    var body: some View {
        NavigationStack {
            Form {
                Section {
                    LabeledContent("HealthKit") {
                        Text(health.isHealthDataAvailable ? (health.isAuthorized ? "Ready" : "Needs access") : "Unavailable")
                    }
                    Button("Request Health permissions") {
                        Task {
                            await health.requestAuthorization()
                            await health.refreshToday()
                        }
                    }
                    Button("Refresh from Apple Health") {
                        Task { await health.refreshToday() }
                    }
                } header: {
                    Text("Apple Health")
                } footer: {
                    Text("Vitality reads nutrition, water, weight, steps, active energy, sleep, and resting heart rate. Meals and tracker entries you save are written back into Health.")
                }

                Section("Web analyzer") {
                    TextField("API base URL", text: $settings.apiBaseURL)
                        .textInputAutocapitalization(.never)
                        .autocorrectionDisabled()
                        .keyboardType(.URL)
                    Text("Point this at your running Vitality Next.js server (same Wi‑Fi). On a physical iPhone use your Mac’s LAN IP, not localhost.")
                        .font(.caption)
                        .foregroundStyle(.secondary)
                }

                Section("Daily goals") {
                    goalField("Calories", value: $settings.goals.calories)
                    goalField("Protein (g)", value: $settings.goals.proteinG)
                    goalField("Water (ml)", value: $settings.goals.waterMl)
                    Stepper(value: $settings.goals.steps, in: 1000...30000, step: 500) {
                        Text("Steps: \(settings.goals.steps)")
                    }
                    goalField("Sleep (h)", value: $settings.goals.sleepHours)
                }

                Section("How sync works") {
                    Text("1. Food photos call `/api/analyze-food` on the web app.")
                    Text("2. Confirmed meals write HK dietary samples into Apple Health.")
                    Text("3. Today’s rings and snapshot always re-read HealthKit, so Watch / other apps stay in the loop.")
                }
                .font(.caption)
            }
            .navigationTitle("Health sync")
        }
    }

    private func goalField(_ title: String, value: Binding<Double>) -> some View {
        HStack {
            Text(title)
            Spacer()
            TextField(title, value: value, format: .number)
                .multilineTextAlignment(.trailing)
                .keyboardType(.decimalPad)
                .frame(maxWidth: 120)
        }
    }
}
