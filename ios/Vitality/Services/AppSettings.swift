import Foundation
import Combine

@MainActor
final class AppSettings: ObservableObject {
    static let shared = AppSettings()

    @Published var apiBaseURL: String {
        didSet { UserDefaults.standard.set(apiBaseURL, forKey: Keys.apiBaseURL) }
    }

    @Published var goals: DailyGoals {
        didSet {
            if let data = try? JSONEncoder().encode(goals) {
                UserDefaults.standard.set(data, forKey: Keys.goals)
            }
        }
    }

    private enum Keys {
        static let apiBaseURL = "vitality.apiBaseURL"
        static let goals = "vitality.goals"
    }

    private init() {
        apiBaseURL = UserDefaults.standard.string(forKey: Keys.apiBaseURL) ?? "http://127.0.0.1:3000"
        if let data = UserDefaults.standard.data(forKey: Keys.goals),
           let decoded = try? JSONDecoder().decode(DailyGoals.self, from: data) {
            goals = decoded
        } else {
            goals = .default
        }
    }

    var normalizedBaseURL: URL? {
        let trimmed = apiBaseURL.trimmingCharacters(in: .whitespacesAndNewlines)
            .trimmingCharacters(in: CharacterSet(charactersIn: "/"))
        return URL(string: trimmed)
    }
}
