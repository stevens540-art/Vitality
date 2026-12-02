import Foundation

enum MealType: String, CaseIterable, Identifiable, Codable {
    case breakfast, lunch, dinner, snack
    var id: String { rawValue }
    var title: String { rawValue.capitalized }
}

struct MacroEstimate: Codable, Hashable {
    var calories: Double
    var proteinG: Double
    var carbsG: Double
    var fatG: Double
    var fiberG: Double?

    static let zero = MacroEstimate(calories: 0, proteinG: 0, carbsG: 0, fatG: 0, fiberG: 0)
}

struct FoodItemEstimate: Codable, Identifiable, Hashable {
    var id: String
    var name: String
    var portionLabel: String
    var confidence: Double
    var macros: MacroEstimate
}

struct AnalyzeFoodResponse: Codable {
    var items: [FoodItemEstimate]
    var totals: MacroEstimate
    var mealType: MealType
    var source: String
    var model: String?
    var note: String?
}

struct DaySummary: Hashable {
    var calories: Double
    var proteinG: Double
    var carbsG: Double
    var fatG: Double
    var waterMl: Double
    var steps: Int
    var activeEnergyKcal: Double
    var weightKg: Double?
    var sleepHours: Double?
    var restingHeartRate: Double?
}

struct DailyGoals: Codable, Hashable {
    var calories: Double
    var proteinG: Double
    var waterMl: Double
    var steps: Int
    var sleepHours: Double

    static let `default` = DailyGoals(
        calories: 2200,
        proteinG: 140,
        waterMl: 2500,
        steps: 10000,
        sleepHours: 8
    )
}
