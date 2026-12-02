import SwiftUI

struct TodayView: View {
    @EnvironmentObject private var health: HealthKitManager
    @EnvironmentObject private var settings: AppSettings

    var body: some View {
        NavigationStack {
            ScrollView {
                VStack(alignment: .leading, spacing: 20) {
                    hero
                    rings
                    snapshot
                }
                .padding()
            }
            .background(
                LinearGradient(
                    colors: [VitalityTheme.foam, VitalityTheme.mist.opacity(0.7)],
                    startPoint: .topLeading,
                    endPoint: .bottomTrailing
                )
                .ignoresSafeArea()
            )
            .navigationTitle("Vitality")
            .toolbar {
                ToolbarItem(placement: .topBarTrailing) {
                    Button {
                        Task { await health.refreshToday() }
                    } label: {
                        Image(systemName: "arrow.clockwise")
                    }
                }
            }
        }
    }

    private var hero: some View {
        VStack(alignment: .leading, spacing: 10) {
            Text("Vitality")
                .font(.system(size: 44, weight: .medium, design: .serif))
                .foregroundStyle(.white)
            Text("Food camera estimates land in Apple Health. Your rings pull live from HealthKit.")
                .font(.subheadline)
                .foregroundStyle(.white.opacity(0.85))
            if let message = health.authorizationMessage {
                Text(message)
                    .font(.caption)
                    .foregroundStyle(.white.opacity(0.9))
            }
        }
        .padding(22)
        .frame(maxWidth: .infinity, alignment: .leading)
        .background(
            LinearGradient(
                colors: [VitalityTheme.leafDeep, VitalityTheme.leaf],
                startPoint: .topLeading,
                endPoint: .bottomTrailing
            ),
            in: RoundedRectangle(cornerRadius: 28, style: .continuous)
        )
    }

    private var rings: some View {
        GlassCard {
            VStack(alignment: .leading, spacing: 16) {
                Text("Today’s rings")
                    .font(.system(size: 24, weight: .medium, design: .serif))
                HStack {
                    ProgressRingView(
                        progress: health.today.calories / max(settings.goals.calories, 1),
                        valueLabel: "\(Int(health.today.calories))",
                        caption: "kcal"
                    )
                    Spacer()
                    ProgressRingView(
                        progress: health.today.waterMl / max(settings.goals.waterMl, 1),
                        valueLabel: String(format: "%.1fL", health.today.waterMl / 1000),
                        caption: "water",
                        color: VitalityTheme.sun
                    )
                    Spacer()
                    ProgressRingView(
                        progress: Double(health.today.steps) / Double(max(settings.goals.steps, 1)),
                        valueLabel: "\(health.today.steps)",
                        caption: "steps",
                        color: VitalityTheme.clay
                    )
                }
            }
        }
    }

    private var snapshot: some View {
        GlassCard {
            VStack(alignment: .leading, spacing: 12) {
                Text("Health snapshot")
                    .font(.system(size: 24, weight: .medium, design: .serif))
                metric("Protein", "\(Int(health.today.proteinG)) g")
                metric("Active energy", "\(Int(health.today.activeEnergyKcal)) kcal")
                metric("Weight", health.today.weightKg.map { String(format: "%.1f kg", $0) } ?? "—")
                metric("Sleep", health.today.sleepHours.map { String(format: "%.1f h", $0) } ?? "—")
                metric("Resting HR", health.today.restingHeartRate.map { "\(Int($0)) bpm" } ?? "—")
            }
        }
    }

    private func metric(_ title: String, _ value: String) -> some View {
        HStack {
            Text(title)
                .foregroundStyle(VitalityTheme.inkSoft)
            Spacer()
            Text(value)
                .fontWeight(.medium)
        }
        .font(.subheadline)
    }
}
