import type { HealthState } from "./types";
import { uid } from "./id";

/** Build a simplified Apple Health–compatible export XML from Vitality data. */
export function exportAppleHealthXml(state: HealthState): string {
  const now = new Date().toISOString().replace(/\.\d{3}Z$/, "Z");
  const records: string[] = [];

  for (const w of state.weight) {
    records.push(
      `<Record type="HKQuantityTypeIdentifierBodyMass" sourceName="Vitality" unit="kg" creationDate="${w.createdAt}" startDate="${w.createdAt}" endDate="${w.createdAt}" value="${w.kg}"/>`,
    );
  }

  for (const a of state.activity) {
    records.push(
      `<Record type="HKQuantityTypeIdentifierStepCount" sourceName="Vitality" unit="count" creationDate="${a.createdAt}" startDate="${a.createdAt}" endDate="${a.createdAt}" value="${a.steps}"/>`,
    );
    records.push(
      `<Record type="HKQuantityTypeIdentifierActiveEnergyBurned" sourceName="Vitality" unit="kcal" creationDate="${a.createdAt}" startDate="${a.createdAt}" endDate="${a.createdAt}" value="${a.caloriesBurned}"/>`,
    );
  }

  for (const water of state.water) {
    records.push(
      `<Record type="HKQuantityTypeIdentifierDietaryWater" sourceName="Vitality" unit="mL" creationDate="${water.createdAt}" startDate="${water.createdAt}" endDate="${water.createdAt}" value="${water.ml}"/>`,
    );
  }

  for (const food of state.food) {
    records.push(
      `<Record type="HKQuantityTypeIdentifierDietaryEnergyConsumed" sourceName="Vitality" unit="kcal" creationDate="${food.createdAt}" startDate="${food.createdAt}" endDate="${food.createdAt}" value="${food.totals.calories}"/>`,
    );
    records.push(
      `<Record type="HKQuantityTypeIdentifierDietaryProtein" sourceName="Vitality" unit="g" creationDate="${food.createdAt}" startDate="${food.createdAt}" endDate="${food.createdAt}" value="${food.totals.proteinG}"/>`,
    );
    records.push(
      `<Record type="HKQuantityTypeIdentifierDietaryCarbohydrates" sourceName="Vitality" unit="g" creationDate="${food.createdAt}" startDate="${food.createdAt}" endDate="${food.createdAt}" value="${food.totals.carbsG}"/>`,
    );
    records.push(
      `<Record type="HKQuantityTypeIdentifierDietaryFatTotal" sourceName="Vitality" unit="g" creationDate="${food.createdAt}" startDate="${food.createdAt}" endDate="${food.createdAt}" value="${food.totals.fatG}"/>`,
    );
  }

  for (const s of state.sleep) {
    const end = new Date(`${s.date}T07:00:00Z`);
    const start = new Date(end.getTime() - s.hours * 3600_000);
    records.push(
      `<Record type="HKCategoryTypeIdentifierSleepAnalysis" sourceName="Vitality" value="HKCategoryValueSleepAnalysisAsleep" creationDate="${end.toISOString()}" startDate="${start.toISOString()}" endDate="${end.toISOString()}"/>`,
    );
  }

  for (const v of state.vitals) {
    if (v.restingHeartRate) {
      records.push(
        `<Record type="HKQuantityTypeIdentifierRestingHeartRate" sourceName="Vitality" unit="count/min" creationDate="${v.createdAt}" startDate="${v.createdAt}" endDate="${v.createdAt}" value="${v.restingHeartRate}"/>`,
      );
    }
    if (v.systolic && v.diastolic) {
      records.push(
        `<Record type="HKQuantityTypeIdentifierBloodPressureSystolic" sourceName="Vitality" unit="mmHg" creationDate="${v.createdAt}" startDate="${v.createdAt}" endDate="${v.createdAt}" value="${v.systolic}"/>`,
      );
      records.push(
        `<Record type="HKQuantityTypeIdentifierBloodPressureDiastolic" sourceName="Vitality" unit="mmHg" creationDate="${v.createdAt}" startDate="${v.createdAt}" endDate="${v.createdAt}" value="${v.diastolic}"/>`,
      );
    }
  }

  return `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE HealthData [
<!ELEMENT HealthData (ExportDate,Me,Record*)>
<!ATTLIST HealthData locale CDATA #REQUIRED>
<!ELEMENT ExportDate EMPTY>
<!ATTLIST ExportDate value CDATA #REQUIRED>
<!ELEMENT Me EMPTY>
<!ELEMENT Record EMPTY>
<!ATTLIST Record type CDATA #REQUIRED>
<!ATTLIST Record sourceName CDATA #REQUIRED>
<!ATTLIST Record unit CDATA #IMPLIED>
<!ATTLIST Record creationDate CDATA #IMPLIED>
<!ATTLIST Record startDate CDATA #REQUIRED>
<!ATTLIST Record endDate CDATA #REQUIRED>
<!ATTLIST Record value CDATA #IMPLIED>
]>
<HealthData locale="en_US">
  <ExportDate value="${now}"/>
  <Me/>
  ${records.join("\n  ")}
</HealthData>`;
}

function attr(tag: string, name: string): string | undefined {
  const m = tag.match(new RegExp(`${name}="([^"]*)"`));
  return m?.[1];
}

/** Parse a subset of Apple Health export.xml into Vitality entries. */
export function importAppleHealthXml(xml: string, state: HealthState): { state: HealthState; imported: number } {
  const next: HealthState = {
    ...state,
    food: [...state.food],
    water: [...state.water],
    weight: [...state.weight],
    activity: [...state.activity],
    sleep: [...state.sleep],
    vitals: [...state.vitals],
  };

  let imported = 0;
  const recordRe = /<Record\b[^>]*\/?>/g;
  const matches = xml.match(recordRe) ?? [];

  const stepsByDay = new Map<string, { steps: number; calories: number; createdAt: string }>();

  for (const tag of matches) {
    const type = attr(tag, "type");
    const value = attr(tag, "value");
    const startDate = attr(tag, "startDate") ?? attr(tag, "creationDate");
    const unit = attr(tag, "unit");
    if (!type || !startDate) continue;

    if (type === "HKQuantityTypeIdentifierBodyMass" && value) {
      let kg = Number(value);
      if (unit === "lb") kg = kg * 0.453592;
      if (!Number.isFinite(kg)) continue;
      next.weight.push({ id: uid("wt"), createdAt: new Date(startDate).toISOString(), kg: Math.round(kg * 10) / 10 });
      imported++;
    } else if (type === "HKQuantityTypeIdentifierDietaryWater" && value) {
      let ml = Number(value);
      if (unit === "L" || unit === "l") ml *= 1000;
      if (unit === "fl_oz" || unit === "fl oz") ml *= 29.5735;
      if (!Number.isFinite(ml)) continue;
      next.water.push({ id: uid("h2o"), createdAt: new Date(startDate).toISOString(), ml: Math.round(ml) });
      imported++;
    } else if (type === "HKQuantityTypeIdentifierStepCount" && value) {
      const day = startDate.slice(0, 10);
      const cur = stepsByDay.get(day) ?? { steps: 0, calories: 0, createdAt: new Date(startDate).toISOString() };
      cur.steps += Number(value) || 0;
      stepsByDay.set(day, cur);
    } else if (type === "HKQuantityTypeIdentifierActiveEnergyBurned" && value) {
      const day = startDate.slice(0, 10);
      const cur = stepsByDay.get(day) ?? { steps: 0, calories: 0, createdAt: new Date(startDate).toISOString() };
      cur.calories += Number(value) || 0;
      stepsByDay.set(day, cur);
    } else if (type === "HKQuantityTypeIdentifierRestingHeartRate" && value) {
      next.vitals.push({
        id: uid("vit"),
        createdAt: new Date(startDate).toISOString(),
        restingHeartRate: Math.round(Number(value)),
      });
      imported++;
    } else if (type === "HKCategoryTypeIdentifierSleepAnalysis") {
      const end = attr(tag, "endDate");
      if (!end) continue;
      const start = new Date(startDate).getTime();
      const endMs = new Date(end).getTime();
      const hours = Math.round(((endMs - start) / 3600_000) * 10) / 10;
      if (hours <= 0 || hours > 24) continue;
      next.sleep.push({
        id: uid("slp"),
        date: end.slice(0, 10),
        hours,
        quality: 3,
      });
      imported++;
    } else if (type === "HKQuantityTypeIdentifierDietaryEnergyConsumed" && value) {
      const calories = Math.round(Number(value));
      if (!Number.isFinite(calories)) continue;
      next.food.push({
        id: uid("food"),
        createdAt: new Date(startDate).toISOString(),
        mealType: "snack",
        items: [
          {
            id: uid("item"),
            name: "Apple Health meal",
            portionLabel: "Imported",
            confidence: 1,
            macros: { calories, proteinG: 0, carbsG: 0, fatG: 0 },
          },
        ],
        source: "manual",
        totals: { calories, proteinG: 0, carbsG: 0, fatG: 0 },
      });
      imported++;
    }
  }

  for (const [, day] of stepsByDay) {
    if (day.steps <= 0 && day.calories <= 0) continue;
    next.activity.push({
      id: uid("act"),
      createdAt: day.createdAt,
      steps: Math.round(day.steps),
      activeMinutes: Math.round(day.steps / 100),
      caloriesBurned: Math.round(day.calories),
    });
    imported++;
  }

  next.appleHealth = {
    ...next.appleHealth,
    lastImportAt: new Date().toISOString(),
    importedRecords: next.appleHealth.importedRecords + imported,
  };

  return { state: next, imported };
}
