import Foundation
import HealthKit
import Combine

@MainActor
final class HealthKitManager: ObservableObject {
    static let shared = HealthKitManager()

    private let store = HKHealthStore()

    @Published var isAuthorized = false
    @Published var authorizationMessage: String?
    @Published var today = DaySummary(
        calories: 0, proteinG: 0, carbsG: 0, fatG: 0,
        waterMl: 0, steps: 0, activeEnergyKcal: 0,
        weightKg: nil, sleepHours: nil, restingHeartRate: nil
    )
    @Published var lastError: String?

    private init() {}

    var isHealthDataAvailable: Bool { HKHealthStore.isHealthDataAvailable() }

    private var readTypes: Set<HKObjectType> {
        var types: Set<HKObjectType> = [
            HKObjectType.quantityType(forIdentifier: .dietaryEnergyConsumed)!,
            HKObjectType.quantityType(forIdentifier: .dietaryProtein)!,
            HKObjectType.quantityType(forIdentifier: .dietaryCarbohydrates)!,
            HKObjectType.quantityType(forIdentifier: .dietaryFatTotal)!,
            HKObjectType.quantityType(forIdentifier: .dietaryFiber)!,
            HKObjectType.quantityType(forIdentifier: .dietaryWater)!,
            HKObjectType.quantityType(forIdentifier: .bodyMass)!,
            HKObjectType.quantityType(forIdentifier: .stepCount)!,
            HKObjectType.quantityType(forIdentifier: .activeEnergyBurned)!,
            HKObjectType.quantityType(forIdentifier: .restingHeartRate)!,
            HKObjectType.quantityType(forIdentifier: .bloodPressureSystolic)!,
            HKObjectType.quantityType(forIdentifier: .bloodPressureDiastolic)!,
            HKObjectType.categoryType(forIdentifier: .sleepAnalysis)!,
        ]
        return types
    }

    private var writeTypes: Set<HKSampleType> {
        [
            HKObjectType.quantityType(forIdentifier: .dietaryEnergyConsumed)!,
            HKObjectType.quantityType(forIdentifier: .dietaryProtein)!,
            HKObjectType.quantityType(forIdentifier: .dietaryCarbohydrates)!,
            HKObjectType.quantityType(forIdentifier: .dietaryFatTotal)!,
            HKObjectType.quantityType(forIdentifier: .dietaryFiber)!,
            HKObjectType.quantityType(forIdentifier: .dietaryWater)!,
            HKObjectType.quantityType(forIdentifier: .bodyMass)!,
            HKObjectType.quantityType(forIdentifier: .stepCount)!,
            HKObjectType.quantityType(forIdentifier: .activeEnergyBurned)!,
            HKObjectType.quantityType(forIdentifier: .restingHeartRate)!,
            HKObjectType.categoryType(forIdentifier: .sleepAnalysis)!,
        ]
    }

    func requestAuthorization() async {
        guard isHealthDataAvailable else {
            authorizationMessage = "Health data is not available on this device."
            return
        }
        do {
            try await store.requestAuthorization(toShare: writeTypes, read: readTypes)
            isAuthorized = true
            authorizationMessage = nil
        } catch {
            authorizationMessage = error.localizedDescription
            lastError = error.localizedDescription
        }
    }

    func refreshToday() async {
        guard isHealthDataAvailable else { return }
        let start = Calendar.current.startOfDay(for: Date())
        let end = Date()

        async let calories = sum(.dietaryEnergyConsumed, unit: .kilocalorie(), start: start, end: end)
        async let protein = sum(.dietaryProtein, unit: .gram(), start: start, end: end)
        async let carbs = sum(.dietaryCarbohydrates, unit: .gram(), start: start, end: end)
        async let fat = sum(.dietaryFatTotal, unit: .gram(), start: start, end: end)
        async let water = sum(.dietaryWater, unit: .literUnit(with: .milli), start: start, end: end)
        async let steps = sum(.stepCount, unit: .count(), start: start, end: end)
        async let active = sum(.activeEnergyBurned, unit: .kilocalorie(), start: start, end: end)
        async let weight = latest(.bodyMass, unit: .gramUnit(with: .kilo))
        async let rhr = latest(.restingHeartRate, unit: HKUnit.count().unitDivided(by: .minute()))
        async let sleep = sleepHours(start: start.addingTimeInterval(-12 * 3600), end: end)

        today = DaySummary(
            calories: await calories,
            proteinG: await protein,
            carbsG: await carbs,
            fatG: await fat,
            waterMl: await water,
            steps: Int(await steps),
            activeEnergyKcal: await active,
            weightKg: await weight,
            sleepHours: await sleep,
            restingHeartRate: await rhr
        )
    }

    // MARK: - Writes

    func logMeal(totals: MacroEstimate, mealType: MealType, note: String?) async throws {
        let now = Date()
        var samples: [HKSample] = []

        func qty(_ id: HKQuantityTypeIdentifier, value: Double, unit: HKUnit) -> HKQuantitySample? {
            guard value > 0, let type = HKQuantityType.quantityType(forIdentifier: id) else { return nil }
            let metadata: [String: Any] = [
                HKMetadataKeyFoodType: mealType.rawValue,
                "VitalityNote": note ?? "",
            ]
            return HKQuantitySample(
                type: type,
                quantity: HKQuantity(unit: unit, doubleValue: value),
                start: now,
                end: now,
                metadata: metadata
            )
        }

        if let s = qty(.dietaryEnergyConsumed, value: totals.calories, unit: .kilocalorie()) { samples.append(s) }
        if let s = qty(.dietaryProtein, value: totals.proteinG, unit: .gram()) { samples.append(s) }
        if let s = qty(.dietaryCarbohydrates, value: totals.carbsG, unit: .gram()) { samples.append(s) }
        if let s = qty(.dietaryFatTotal, value: totals.fatG, unit: .gram()) { samples.append(s) }
        if let fiber = totals.fiberG, let s = qty(.dietaryFiber, value: fiber, unit: .gram()) { samples.append(s) }

        guard !samples.isEmpty else { return }
        try await store.save(samples)
        await refreshToday()
    }

    func logWater(ml: Double) async throws {
        guard let type = HKQuantityType.quantityType(forIdentifier: .dietaryWater) else { return }
        let sample = HKQuantitySample(
            type: type,
            quantity: HKQuantity(unit: .literUnit(with: .milli), doubleValue: ml),
            start: Date(),
            end: Date()
        )
        try await store.save(sample)
        await refreshToday()
    }

    func logWeight(kg: Double) async throws {
        guard let type = HKQuantityType.quantityType(forIdentifier: .bodyMass) else { return }
        let sample = HKQuantitySample(
            type: type,
            quantity: HKQuantity(unit: .gramUnit(with: .kilo), doubleValue: kg),
            start: Date(),
            end: Date()
        )
        try await store.save(sample)
        await refreshToday()
    }

    func logSleep(hours: Double, qualityNote: String? = nil) async throws {
        guard let type = HKCategoryType.categoryType(forIdentifier: .sleepAnalysis) else { return }
        let end = Date()
        let start = end.addingTimeInterval(-hours * 3600)
        var metadata: [String: Any] = [:]
        if let qualityNote { metadata["VitalitySleepQuality"] = qualityNote }
        let sample = HKCategorySample(
            type: type,
            value: HKCategoryValueSleepAnalysis.asleepUnspecified.rawValue,
            start: start,
            end: end,
            metadata: metadata.isEmpty ? nil : metadata
        )
        try await store.save(sample)
        await refreshToday()
    }

    func logRestingHeartRate(_ bpm: Double) async throws {
        guard let type = HKQuantityType.quantityType(forIdentifier: .restingHeartRate) else { return }
        let unit = HKUnit.count().unitDivided(by: .minute())
        let sample = HKQuantitySample(
            type: type,
            quantity: HKQuantity(unit: unit, doubleValue: bpm),
            start: Date(),
            end: Date()
        )
        try await store.save(sample)
        await refreshToday()
    }

    // MARK: - Queries

    private func sum(
        _ id: HKQuantityTypeIdentifier,
        unit: HKUnit,
        start: Date,
        end: Date
    ) async -> Double {
        guard let type = HKQuantityType.quantityType(forIdentifier: id) else { return 0 }
        let predicate = HKQuery.predicateForSamples(withStart: start, end: end)

        return await withCheckedContinuation { continuation in
            let query = HKStatisticsQuery(
                quantityType: type,
                quantitySamplePredicate: predicate,
                options: .cumulativeSum
            ) { _, stats, _ in
                let value = stats?.sumQuantity()?.doubleValue(for: unit) ?? 0
                continuation.resume(returning: value)
            }
            store.execute(query)
        }
    }

    private func latest(_ id: HKQuantityTypeIdentifier, unit: HKUnit) async -> Double? {
        guard let type = HKQuantityType.quantityType(forIdentifier: id) else { return nil }
        let sort = NSSortDescriptor(key: HKSampleSortIdentifierEndDate, ascending: false)

        return await withCheckedContinuation { continuation in
            let query = HKSampleQuery(
                sampleType: type,
                predicate: nil,
                limit: 1,
                sortDescriptors: [sort]
            ) { _, samples, _ in
                guard let sample = samples?.first as? HKQuantitySample else {
                    continuation.resume(returning: nil)
                    return
                }
                continuation.resume(returning: sample.quantity.doubleValue(for: unit))
            }
            store.execute(query)
        }
    }

    private func sleepHours(start: Date, end: Date) async -> Double? {
        guard let type = HKCategoryType.categoryType(forIdentifier: .sleepAnalysis) else { return nil }
        let predicate = HKQuery.predicateForSamples(withStart: start, end: end)

        return await withCheckedContinuation { continuation in
            let query = HKSampleQuery(
                sampleType: type,
                predicate: predicate,
                limit: HKObjectQueryNoLimit,
                sortDescriptors: nil
            ) { _, samples, _ in
                let asleepValues: Set<Int> = [
                    HKCategoryValueSleepAnalysis.asleepUnspecified.rawValue,
                    HKCategoryValueSleepAnalysis.asleepCore.rawValue,
                    HKCategoryValueSleepAnalysis.asleepDeep.rawValue,
                    HKCategoryValueSleepAnalysis.asleepREM.rawValue,
                ]
                let seconds = (samples as? [HKCategorySample] ?? [])
                    .filter { asleepValues.contains($0.value) }
                    .reduce(0.0) { $0 + $1.endDate.timeIntervalSince($1.startDate) }
                continuation.resume(returning: seconds > 0 ? seconds / 3600.0 : nil)
            }
            store.execute(query)
        }
    }
}
