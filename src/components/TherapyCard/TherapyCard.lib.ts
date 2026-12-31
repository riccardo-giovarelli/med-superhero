import type { TherapyItemView, TimeSlot } from "@/lib/therapies/types";

const TIME_SLOT_ORDER: Record<TimeSlot, number> = {
  morning: 0,
  lunch: 1,
  dinner: 2,
  evening: 3,
  bedtime: 4,
  custom: 5,
};

/** Returns a new array of therapy items sorted by time slot order, scheduled time, and custom label. */
export function sortTherapyItems(items: TherapyItemView[]): TherapyItemView[] {
  return [...items].sort((a, b) => {
    const slotDiff = TIME_SLOT_ORDER[a.timeSlot] - TIME_SLOT_ORDER[b.timeSlot];
    if (slotDiff !== 0) return slotDiff;

    const aTime = a.scheduledTime ?? "99:99";
    const bTime = b.scheduledTime ?? "99:99";
    if (aTime !== bTime) return aTime.localeCompare(bTime);

    const aLabel = a.customTimeLabel ?? "";
    const bLabel = b.customTimeLabel ?? "";
    return aLabel.localeCompare(bLabel);
  });
}

/** Formats an ISO `YYYY-MM-DD` date string into a localized short date without timezone drift. */
export function formatTherapyDate(isoDate: string, locale: string): string {
  const [year, month, day] = isoDate.split("-").map(Number);
  const date = new Date(Date.UTC(year, (month ?? 1) - 1, day ?? 1));
  return new Intl.DateTimeFormat(locale, {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}

/** Formats numeric dose amounts cleanly as integers or single-decimal strings. */
export function formatDoseAmount(value: number): string {
  return Number.isInteger(value) ? String(value) : value.toFixed(1);
}
