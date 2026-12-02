import Foundation
import UIKit

enum FoodAnalyzerError: LocalizedError {
    case missingBaseURL
    case invalidResponse
    case server(String)

    var errorDescription: String? {
        switch self {
        case .missingBaseURL: return "Set your Vitality web API URL in Settings."
        case .invalidResponse: return "Unexpected response from the food analyzer."
        case .server(let message): return message
        }
    }
}

struct FoodAnalyzer {
    let baseURL: URL

    func analyze(image: UIImage, mealType: MealType) async throws -> AnalyzeFoodResponse {
        guard let jpeg = image.jpegData(compressionQuality: 0.85) else {
            throw FoodAnalyzerError.invalidResponse
        }

        let dataUrl = "data:image/jpeg;base64," + jpeg.base64EncodedString()
        let endpoint = baseURL.appendingPathComponent("api/analyze-food")
        var request = URLRequest(url: endpoint)
        request.httpMethod = "POST"
        request.setValue("application/json", forHTTPHeaderField: "Content-Type")
        request.timeoutInterval = 60

        let body: [String: Any] = [
            "imageDataUrl": dataUrl,
            "mealType": mealType.rawValue,
        ]
        request.httpBody = try JSONSerialization.data(withJSONObject: body)

        let (data, response) = try await URLSession.shared.data(for: request)
        guard let http = response as? HTTPURLResponse else { throw FoodAnalyzerError.invalidResponse }

        if !(200..<300).contains(http.statusCode) {
            let message = String(data: data, encoding: .utf8) ?? "HTTP \(http.statusCode)"
            throw FoodAnalyzerError.server(message)
        }

        return try JSONDecoder().decode(AnalyzeFoodResponse.self, from: data)
    }
}

enum ImageDownsampler {
    static func prepare(_ image: UIImage, maxDimension: CGFloat = 1280) -> UIImage {
        let size = image.size
        let longest = max(size.width, size.height)
        guard longest > maxDimension else { return image }
        let scale = maxDimension / longest
        let newSize = CGSize(width: size.width * scale, height: size.height * scale)
        let renderer = UIGraphicsImageRenderer(size: newSize)
        return renderer.image { _ in
            image.draw(in: CGRect(origin: .zero, size: newSize))
        }
    }
}
