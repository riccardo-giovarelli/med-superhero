import type {
  MedicationBoxView,
  MedicationWithBoxes,
} from "@/lib/medications/types";
import type { StockStatus } from "./MedicationCard.type";

const EXPIRING_WARNING_DAYS = 14;
export const EXPIRY_TIER_COUNT = 4;
const MS_PER_DAY = 24 * 60 * 60 * 1000;

export type ExpiryTierTone = "expired" | "critical" | "caution" | "good";

/** Computes whole UTC days between today and an ISO `YYYY-MM-DD` date string. */
export function getDaysUntilDate(isoDate: string): number {
  const [year, month, day] = isoDate.split("-").map(Number);
  const now = new Date();
  const todayUtc = Date.UTC(
    now.getUTCFullYear(),
    now.getUTCMonth(),
    now.getUTCDate()
  );
  const targetUtc = Date.UTC(year, (month ?? 1) - 1, day ?? 1);
  return Math.round((targetUtc - todayUtc) / MS_PER_DAY);
}

/** Returns `true` when a box is explicitly marked expired or past its expiration date. */
export function isBoxExpired(box: MedicationBoxView): boolean {
  return box.status === "expired" || getDaysUntilDate(box.expiresAt) < 0;
}

/** Returns `true` when an active non-empty box expires within the warning window. */
export function isBoxExpiringSoon(box: MedicationBoxView): boolean {
  if (box.status !== "active" || box.remainingUnits <= 0) {
    return false;
  }
  const days = getDaysUntilDate(box.expiresAt);
  return days >= 0 && days <= EXPIRING_WARNING_DAYS;
}

/** Formats an ISO `YYYY-MM-DD` date string into a localized short date without timezone drift. */
export function formatShortDate(isoDate: string, locale: string): string {
  const [year, month, day] = isoDate.split("-").map(Number);
  const date = new Date(Date.UTC(year, (month ?? 1) - 1, day ?? 1));
  return new Intl.DateTimeFormat(locale, {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}

/** Formats numeric medication quantities as integers or single-decimal strings. */
export function formatUnits(value: number): string {
  return Number.isInteger(value) ? String(value) : value.toFixed(1);
}

/** Calculates the clamped `0–100` fill percentage for a medication box progress bar. */
export function getBoxProgressPercent(box: MedicationBoxView): number {
  if (box.initialUnits <= 0) return 0;
  return Math.max(
    0,
    Math.min(100, Math.round((box.remainingUnits / box.initialUnits) * 100))
  );
}

/**
 * Maps a box's remaining days until expiration to a 4-segment discrete urgency meter
 * (`0` = expired, `1` = ≤14d, `2` = 15–60d, `3` = 61–180d, `4` = >180d).
 */
export function getBoxExpiryTier(box: MedicationBoxView): {
  level: number;
  tone: ExpiryTierTone;
} {
  const days = getDaysUntilDate(box.expiresAt);
  if (box.status === "expired" || days < 0) {
    return { level: 0, tone: "expired" };
  }
  if (days <= EXPIRING_WARNING_DAYS) {
    return { level: 1, tone: "critical" };
  }
  if (days <= 60) {
    return { level: 2, tone: "caution" };
  }
  if (days <= 180) {
    return { level: 3, tone: "good" };
  }
  return { level: 4, tone: "good" };
}

/** Aggregates usable units, active box count, earliest expiry date, and overall stock badge status. */
export function getMedicationSummary(medication: MedicationWithBoxes): {
  totalRemaining: number;
  activeBoxCount: number;
  nextExpiry: string | null;
  stockStatus: StockStatus;
} {
  const activeBoxes = medication.boxes.filter(
    (box) => box.status === "active" && box.remainingUnits > 0
  );
  const usableActiveBoxes = activeBoxes.filter((box) => !isBoxExpired(box));
  const totalRemaining = usableActiveBoxes.reduce(
    (sum, box) => sum + box.remainingUnits,
    0
  );

  const sortedDates = activeBoxes
    .map((box) => box.expiresAt)
    .sort((a, b) => a.localeCompare(b));
  const nextExpiry = sortedDates[0] ?? null;

  const hasExpiredWithUnits = activeBoxes.some((box) => isBoxExpired(box));
  const hasExpiringSoon = activeBoxes.some((box) => isBoxExpiringSoon(box));

  let stockStatus: StockStatus = "inStock";
  if (usableActiveBoxes.length === 0) {
    stockStatus = hasExpiredWithUnits ? "expired" : "outOfStock";
  } else if (hasExpiringSoon || hasExpiredWithUnits) {
    stockStatus = "expiringSoon";
  }

  return {
    totalRemaining,
    activeBoxCount: usableActiveBoxes.length,
    nextExpiry,
    stockStatus,
  };
}
