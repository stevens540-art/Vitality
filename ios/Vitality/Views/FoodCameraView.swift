import SwiftUI

struct FoodCameraView: View {
    @EnvironmentObject private var health: HealthKitManager
    @EnvironmentObject private var settings: AppSettings

    @State private var mealType: MealType = .lunch
    @State private var pickedImage: UIImage?
    @State private var showCamera = false
    @State private var showLibrary = false
    @State private var busy = false
    @State private var result: AnalyzeFoodResponse?
    @State private var errorMessage: String?
    @State private var savedMessage: String?

    var body: some View {
        NavigationStack {
            ScrollView {
                VStack(alignment: .leading, spacing: 18) {
                    Text("Snap a meal")
                        .font(.system(size: 34, weight: .medium, design: .serif))
                    Text("Estimates use your Vitality web API, then write dietary samples into Apple Health.")
                        .foregroundStyle(VitalityTheme.inkSoft)

                    Picker("Meal", selection: $mealType) {
                        ForEach(MealType.allCases) { meal in
                            Text(meal.title).tag(meal)
                        }
                    }
                    .pickerStyle(.segmented)

                    preview

                    HStack {
                        Button {
                            showCamera = true
                        } label: {
                            Label("Camera", systemImage: "camera.fill")
                                .frame(maxWidth: .infinity)
                        }
                        .buttonStyle(PrimaryButtonStyle())

                        Button {
                            showLibrary = true
                        } label: {
                            Label("Gallery", systemImage: "photo.on.rectangle")
                                .frame(maxWidth: .infinity)
                        }
                        .buttonStyle(SecondaryButtonStyle())
                    }

                    if busy {
                        HStack {
                            ProgressView()
                            Text("Estimating portions…")
                                .foregroundStyle(VitalityTheme.inkSoft)
                        }
                    }

                    if let errorMessage {
                        Text(errorMessage)
                            .foregroundStyle(VitalityTheme.clay)
                            .font(.subheadline)
                    }

                    if let result {
                        resultCard(result)
                    }

                    if let savedMessage {
                        Text(savedMessage)
                            .font(.subheadline)
                            .foregroundStyle(VitalityTheme.leaf)
                    }
                }
                .padding()
            }
            .background(VitalityTheme.foam.ignoresSafeArea())
            .navigationTitle("Food")
            .sheet(isPresented: $showCamera) {
                ImagePicker(source: .camera, image: $pickedImage)
                    .ignoresSafeArea()
            }
            .sheet(isPresented: $showLibrary) {
                ImagePicker(source: .photoLibrary, image: $pickedImage)
                    .ignoresSafeArea()
            }
            .onChange(of: pickedImage) { _, image in
                guard let image else { return }
                Task { await analyze(image) }
            }
        }
    }

    @ViewBuilder
    private var preview: some View {
        ZStack {
            RoundedRectangle(cornerRadius: 28, style: .continuous)
                .fill(VitalityTheme.leafDeep)
                .frame(height: 280)
            if let pickedImage {
                Image(uiImage: pickedImage)
                    .resizable()
                    .scaledToFill()
                    .frame(height: 280)
                    .clipShape(RoundedRectangle(cornerRadius: 28, style: .continuous))
            } else {
                VStack(spacing: 8) {
                    Image(systemName: "fork.knife.circle.fill")
                        .font(.system(size: 44))
                        .foregroundStyle(.white.opacity(0.9))
                    Text("Your plate preview")
                        .foregroundStyle(.white.opacity(0.85))
                }
            }
        }
    }

    private func resultCard(_ result: AnalyzeFoodResponse) -> some View {
        GlassCard {
            VStack(alignment: .leading, spacing: 12) {
                Text(result.source == "ai" ? "AI estimate" : "Sample estimate")
                    .font(.caption)
                    .foregroundStyle(VitalityTheme.inkSoft)
                Text("\(Int(result.totals.calories)) kcal")
                    .font(.system(size: 32, weight: .medium, design: .serif))
                Text("P \(Int(result.totals.proteinG))g · C \(Int(result.totals.carbsG))g · F \(Int(result.totals.fatG))g")
                    .foregroundStyle(VitalityTheme.inkSoft)
                if let note = result.note {
                    Text(note)
                        .font(.caption)
                        .foregroundStyle(VitalityTheme.clay)
                }
                ForEach(result.items) { item in
                    HStack {
                        VStack(alignment: .leading) {
                            Text(item.name).fontWeight(.medium)
                            Text(item.portionLabel)
                                .font(.caption)
                                .foregroundStyle(VitalityTheme.inkSoft)
                        }
                        Spacer()
                        Text("\(Int(item.macros.calories)) kcal")
                    }
                    .padding(.vertical, 4)
                }

                Button("Save to Apple Health") {
                    Task { await saveToHealth(result) }
                }
                .buttonStyle(PrimaryButtonStyle())
            }
        }
    }

    private func analyze(_ image: UIImage) async {
        errorMessage = nil
        savedMessage = nil
        result = nil
        busy = true
        defer { busy = false }

        guard let base = settings.normalizedBaseURL else {
            errorMessage = FoodAnalyzerError.missingBaseURL.localizedDescription
            return
        }

        do {
            let prepared = ImageDownsampler.prepare(image)
            let response = try await FoodAnalyzer(baseURL: base).analyze(image: prepared, mealType: mealType)
            result = response
            mealType = response.mealType
        } catch {
            errorMessage = error.localizedDescription
        }
    }

    private func saveToHealth(_ response: AnalyzeFoodResponse) async {
        do {
            try await health.logMeal(
                totals: response.totals,
                mealType: mealType,
                note: response.items.map(\.name).joined(separator: ", ")
            )
            savedMessage = "Saved dietary energy and macros to Apple Health."
        } catch {
            errorMessage = error.localizedDescription
        }
    }
}

struct PrimaryButtonStyle: ButtonStyle {
    func makeBody(configuration: Configuration) -> some View {
        configuration.label
            .font(.subheadline.weight(.semibold))
            .padding(.vertical, 12)
            .padding(.horizontal, 14)
            .foregroundStyle(.white)
            .background(VitalityTheme.leafDeep, in: RoundedRectangle(cornerRadius: 16, style: .continuous))
            .opacity(configuration.isPressed ? 0.85 : 1)
    }
}

struct SecondaryButtonStyle: ButtonStyle {
    func makeBody(configuration: Configuration) -> some View {
        configuration.label
            .font(.subheadline.weight(.semibold))
            .padding(.vertical, 12)
            .padding(.horizontal, 14)
            .foregroundStyle(VitalityTheme.leafDeep)
            .background(Color.white.opacity(0.8), in: RoundedRectangle(cornerRadius: 16, style: .continuous))
            .overlay(
                RoundedRectangle(cornerRadius: 16, style: .continuous)
                    .stroke(Color.black.opacity(0.08), lineWidth: 1)
            )
            .opacity(configuration.isPressed ? 0.85 : 1)
    }
}
