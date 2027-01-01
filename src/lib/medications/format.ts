import type { MedicationUnitType } from "./types";

/**
 * Combines a medication dosage value with its optional unit label (e.g. `"400"`, `"mg"` -> `"400 mg"`).
 */
export function formatMedicationDosage(
  dosage: string,
  dosageUnit?: string | null
): string {
  const cleanDosage = dosage.trim();
  const cleanUnit = dosageUnit?.trim();
  return cleanUnit ? `${cleanDosage} ${cleanUnit}` : cleanDosage;
}

/**
 * Combines a medication name with its formatted dosage and optional unit (e.g. `"Tachipirina 100 mg"`).
 */
export function formatMedicationDisplayName(
  name: string,
  dosage?: string | null,
  dosageUnit?: string | null
): string {
  const cleanName = name.trim();
  const formattedDosage = dosage ? formatMedicationDosage(dosage, dosageUnit) : "";
  return formattedDosage ? `${cleanName} ${formattedDosage}` : cleanName;
}

/**
 * Maps a medication unit type to a display translation key, falling back from `"other"` to `"unit"`
 * so dynamic labels never read `"Other in box"` / `"Altro presenti"`.
 */
export function getDisplayUnitKey(
  unitType: MedicationUnitType
): Exclude<MedicationUnitType, "other"> {
  return unitType === "other" ? "unit" : unitType;
}
