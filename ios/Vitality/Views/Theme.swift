import SwiftUI

enum VitalityTheme {
    static let leafDeep = Color(red: 0.06, green: 0.24, blue: 0.17)
    static let leaf = Color(red: 0.12, green: 0.42, blue: 0.29)
    static let mist = Color(red: 0.90, green: 0.94, blue: 0.92)
    static let foam = Color(red: 0.96, green: 0.97, blue: 0.96)
    static let sun = Color(red: 0.89, green: 0.64, blue: 0.16)
    static let clay = Color(red: 0.77, green: 0.42, blue: 0.29)
    static let inkSoft = Color(red: 0.24, green: 0.32, blue: 0.28)
}

struct ProgressRingView: View {
    var progress: Double
    var valueLabel: String
    var caption: String
    var color: Color = VitalityTheme.leaf

    var body: some View {
        ZStack {
            Circle()
                .stroke(Color.black.opacity(0.08), lineWidth: 10)
            Circle()
                .trim(from: 0, to: min(max(progress, 0), 1))
                .stroke(color, style: StrokeStyle(lineWidth: 10, lineCap: .round))
                .rotationEffect(.degrees(-90))
                .animation(.easeInOut(duration: 0.8), value: progress)
            VStack(spacing: 2) {
                Text(valueLabel)
                    .font(.system(size: 22, weight: .semibold, design: .serif))
                Text(caption)
                    .font(.caption2)
                    .foregroundStyle(VitalityTheme.inkSoft)
            }
        }
        .frame(width: 108, height: 108)
    }
}

struct GlassCard<Content: View>: View {
    @ViewBuilder var content: Content

    var body: some View {
        content
            .padding(16)
            .background(.ultraThinMaterial, in: RoundedRectangle(cornerRadius: 22, style: .continuous))
            .overlay(
                RoundedRectangle(cornerRadius: 22, style: .continuous)
                    .stroke(Color.black.opacity(0.06), lineWidth: 1)
            )
    }
}
