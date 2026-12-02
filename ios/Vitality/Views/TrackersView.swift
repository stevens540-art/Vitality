import SwiftUI

struct TrackersView: View {
    @EnvironmentObject private var health: HealthKitManager

    @State private var waterMl = 250.0
    @State private var weightKg = 74.0
    @State private var sleepHours = 7.5
    @State private var restingHR = 58.0
    @State private var status: String?

    var body: some View {
        NavigationStack {
            Form {
                Section("Water") {
                    Stepper(value: $waterMl, in: 100...1000, step: 50) {
                        Text("\(Int(waterMl)) ml")
                    }
                    Button("Add water to Health") {
                        Task {
                            do {
                                try await health.logWater(ml: waterMl)
                                status = "Logged \(Int(waterMl)) ml water."
                            } catch {
                                status = error.localizedDescription
                            }
                        }
                    }
                }

                Section("Weight") {
                    HStack {
                        TextField("kg", value: $weightKg, format: .number)
                            .keyboardType(.decimalPad)
                        Text("kg")
                    }
                    Button("Save weight to Health") {
                        Task {
                            do {
                                try await health.logWeight(kg: weightKg)
                                status = String(format: "Saved %.1f kg.", weightKg)
                            } catch {
                                status = error.localizedDescription
                            }
                        }
                    }
                }

                Section("Sleep") {
                    Stepper(value: $sleepHours, in: 0.5...14, step: 0.1) {
                        Text(String(format: "%.1f hours", sleepHours))
                    }
                    Button("Save sleep to Health") {
                        Task {
                            do {
                                try await health.logSleep(hours: sleepHours)
                                status = "Saved sleep analysis sample."
                            } catch {
                                status = error.localizedDescription
                            }
                        }
                    }
                }

                Section("Resting heart rate") {
                    Stepper(value: $restingHR, in: 30...140, step: 1) {
                        Text("\(Int(restingHR)) bpm")
                    }
                    Button("Save resting HR") {
                        Task {
                            do {
                                try await health.logRestingHeartRate(restingHR)
                                status = "Saved resting heart rate."
                            } catch {
                                status = error.localizedDescription
                            }
                        }
                    }
                }

                if let status {
                    Section {
                        Text(status)
                    }
                }
            }
            .navigationTitle("Trackers")
        }
    }
}
