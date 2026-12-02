# Vitality iOS (HealthKit companion)

Native SwiftUI companion that **reads and writes Apple Health**, and uses the Vitality web `/api/analyze-food` endpoint for meal photo estimates.

## What it syncs with Apple Health

| Direction | Types |
|-----------|--------|
| **Write** | Dietary energy, protein, carbs, fat, fiber, water, body mass, sleep analysis, resting heart rate |
| **Read** | Same plus steps & active energy (for Today rings) |

Flow: **photo → web AI estimate → confirm → HealthKit dietary samples**. Rings always refresh from HealthKit so Apple Watch / other apps stay aligned.

## Requirements

- Mac with **Xcode 15+**
- Physical iPhone (HealthKit + camera; Simulator has limited Health support)
- Apple Developer team (free account works for personal device installs)
- Vitality web app running (`npm run dev` in repo root) for AI food analysis

## Open in Xcode (recommended)

### Option A — XcodeGen

```bash
brew install xcodegen
cd ios
xcodegen generate
open Vitality.xcodeproj
```

### Option B — New project + drop in sources

1. Xcode → File → New → Project → **App** (SwiftUI, Swift, iOS 17)
2. Product name: `Vitality`
3. Replace the generated files with the contents of `ios/Vitality/`
4. Target → **Signing & Capabilities** → add **HealthKit**
5. Ensure `Info.plist` usage strings and `Vitality.entitlements` are attached

## Configure & run

1. Select your **Team** under Signing
2. Run on a device
3. Allow Health access when prompted
4. In the **Health** tab, set **API base URL**:
   - Simulator talking to Mac: `http://127.0.0.1:3000`
   - Physical iPhone: `http://<your-mac-lan-ip>:3000` (same Wi‑Fi)
5. Start the web app: `cd .. && npm run dev -- --hostname 0.0.0.0 --port 3000`

Without `OPENAI_API_KEY` on the server, estimates are labeled sample data — meals still write into Health when you save.

## Notes

- This companion is the **live HealthKit bridge**. The web app keeps XML import/export for desktop workflows.
- Background delivery entitlement is included for future silent refreshes; Today currently refreshes on launch and pull-to-refresh style toolbar action.
