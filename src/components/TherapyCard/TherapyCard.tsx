"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import {
  CalendarDays,
  Clock,
  PauseCircle,
  Pencil,
  Pill,
  Plus,
  Trash2,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Switch } from "@/components/ui/switch";
import { formatMedicationDisplayName } from "@/lib/medications/format";
import { getTherapyLifecycleStatus } from "@/lib/therapies/coverage";
import type {
  TherapyItemView,
  TherapyLifecycleStatus,
} from "@/lib/therapies/types";
import { cn } from "@/lib/utils";
import {
  formatDoseAmount,
  formatTherapyDate,
  sortTherapyItems,
} from "./TherapyCard.lib";
import type { TherapyCardProps } from "./TherapyCard.type";
import "./TherapyCard.style.css";

const LIFECYCLE_BADGE_CLASSES: Record<TherapyLifecycleStatus, string> = {
  active: "bg-success-subtle text-success-subtle-foreground",
  paused: "bg-muted text-muted-foreground",
  scheduled: "bg-secondary text-secondary-foreground",
  ended: "bg-warning-subtle text-warning-subtle-foreground",
};

/** Displays a therapy plan with lifecycle status, active toggle, date range, and sorted dose schedule. */
export function TherapyCard({
  therapy,
  medicationsById,
  onToggleTherapyActive,
  onEditTherapy,
  onDeleteTherapy,
  onAddItem,
  onEditItem,
  onToggleItemActive,
  onDeleteItem,
}: TherapyCardProps) {
  const t = useTranslations("Therapies");
  const tMed = useTranslations("Medications");
  const locale = useLocale();

  const [confirmDeleteTherapy, setConfirmDeleteTherapy] = useState(false);
  const [confirmDeleteItemId, setConfirmDeleteItemId] = useState<string | null>(
    null
  );
  const [busyTherapy, setBusyTherapy] = useState(false);
  const [busyItemId, setBusyItemId] = useState<string | null>(null);

  const lifecycle = getTherapyLifecycleStatus(therapy);
  const sortedItems = sortTherapyItems(therapy.items);

  const dateRangeLabel = t("card.dateRange", {
    start: formatTherapyDate(therapy.startDate, locale),
    end: therapy.endDate
      ? formatTherapyDate(therapy.endDate, locale)
      : t("card.ongoing"),
  });

  /** Persists active/paused toggle for the therapy while tracking busy state. */
  async function handleToggleTherapy(checked: boolean) {
    setBusyTherapy(true);
    try {
      await onToggleTherapyActive(therapy, checked);
    } finally {
      setBusyTherapy(false);
    }
  }

  /** Deletes the therapy after inline confirmation. */
  async function handleConfirmDeleteTherapy() {
    setBusyTherapy(true);
    try {
      await onDeleteTherapy(therapy.id);
    } finally {
      setBusyTherapy(false);
      setConfirmDeleteTherapy(false);
    }
  }

  /** Persists active/paused toggle for a single dose item. */
  async function handleToggleItem(item: TherapyItemView, checked: boolean) {
    setBusyItemId(item.id);
    try {
      await onToggleItemActive(item, checked);
    } finally {
      setBusyItemId(null);
    }
  }

  /** Deletes a single dose item after inline confirmation. */
  async function handleConfirmDeleteItem(itemId: string) {
    setBusyItemId(itemId);
    try {
      await onDeleteItem(itemId);
    } finally {
      setBusyItemId(null);
      setConfirmDeleteItemId(null);
    }
  }

  return (
    <Card className="flex flex-col">
      <CardHeader className="gap-3">
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 flex-col gap-1">
            <div className="flex flex-wrap items-center gap-2">
              <CardTitle className="truncate text-lg font-semibold">
                {therapy.name}
              </CardTitle>
              <Badge
                variant="ghost"
                className={cn(
                  "shrink-0 border-transparent",
                  LIFECYCLE_BADGE_CLASSES[lifecycle]
                )}
              >
                {t(`lifecycle.${lifecycle}`)}
              </Badge>
            </div>
            <CardDescription className="inline-flex items-center gap-1.5 tabular-nums">
              <CalendarDays className="size-3.5 shrink-0" aria-hidden="true" />
              <span>{dateRangeLabel}</span>
            </CardDescription>
          </div>

          <Switch
            size="sm"
            checked={therapy.isActive}
            disabled={busyTherapy}
            aria-label={t("card.toggleActive")}
            onCheckedChange={(checked) => handleToggleTherapy(Boolean(checked))}
          />
        </div>

        {therapy.description ? (
          <p className="text-xs text-muted-foreground">{therapy.description}</p>
        ) : null}

        {confirmDeleteTherapy ? (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-destructive-subtle px-3 py-2 text-xs text-destructive-subtle-foreground">
            <span>
              {t("card.confirmDeleteTherapy", { name: therapy.name })}
            </span>
            <div className="flex items-center gap-1.5">
              <Button
                type="button"
                size="xs"
                variant="ghost"
                disabled={busyTherapy}
                onClick={() => setConfirmDeleteTherapy(false)}
              >
                {t("card.cancel")}
              </Button>
              <Button
                type="button"
                size="xs"
                variant="destructive"
                disabled={busyTherapy}
                onClick={handleConfirmDeleteTherapy}
              >
                {t("card.confirm")}
              </Button>
            </div>
          </div>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Button
              type="button"
              size="sm"
              variant="secondary"
              onClick={() => onAddItem(therapy)}
            >
              <Plus className="size-3.5" aria-hidden="true" />
              {t("card.addDose")}
            </Button>

            <div className="flex items-center gap-1">
              <Button
                type="button"
                size="icon-sm"
                variant="ghost"
                disabled={busyTherapy}
                aria-label={t("card.editTherapy")}
                onClick={() => onEditTherapy(therapy)}
              >
                <Pencil className="size-3.5" aria-hidden="true" />
              </Button>
              <Button
                type="button"
                size="icon-sm"
                variant="ghost"
                disabled={busyTherapy}
                aria-label={t("card.deleteTherapy")}
                onClick={() => setConfirmDeleteTherapy(true)}
                className="text-muted-foreground hover:text-destructive"
              >
                <Trash2 className="size-3.5" aria-hidden="true" />
              </Button>
            </div>
          </div>
        )}
      </CardHeader>

      <Separator />

      <CardContent className="flex flex-col gap-2.5 pt-1">
        <span className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
          <Pill className="size-3.5" aria-hidden="true" />
          {t("card.dosesTitle", { count: sortedItems.length })}
        </span>

        {sortedItems.length === 0 ? (
          <p className="rounded-lg border border-dashed border-border px-3 py-4 text-center text-xs text-muted-foreground">
            {t("card.noDoses")}
          </p>
        ) : (
          <ul className="flex flex-col gap-2">
            {sortedItems.map((item) => {
              const medication = medicationsById.get(item.medicationId);
              const isBusy = busyItemId === item.id;
              const slotLabel =
                item.timeSlot === "custom" && item.customTimeLabel
                  ? item.customTimeLabel
                  : t(`timeSlots.${item.timeSlot}`);
              const isEveryDay = item.daysOfWeek.length === 7;

              return (
                <li
                  key={item.id}
                  className={cn(
                    "therapy-card__item flex flex-col gap-2 rounded-lg border border-border/80 bg-background/60 p-2.5",
                    !item.isActive && "therapy-card__item--paused"
                  )}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex min-w-0 flex-col gap-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="truncate text-sm font-semibold text-foreground">
                          {medication
                            ? formatMedicationDisplayName(
                                medication.name,
                                medication.dosage,
                                medication.dosageUnit
                              )
                            : t("card.unknownMedication")}
                        </span>
                        {!item.isActive ? (
                          <Badge
                            variant="ghost"
                            className="h-5 gap-1 border-transparent bg-muted text-[11px] text-muted-foreground"
                          >
                            <PauseCircle className="size-3" aria-hidden="true" />
                            {t("card.pausedBadge")}
                          </Badge>
                        ) : null}
                      </div>

                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
                        <span className="font-medium text-foreground tabular-nums">
                          {t("card.doseSummary", {
                            amount: formatDoseAmount(item.doseAmount),
                            unit: medication
                              ? tMed(`units.${medication.unitType}`).toLowerCase()
                              : "",
                          }).trim()}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="inline-flex items-center gap-1 tabular-nums">
                          <Clock className="size-3" aria-hidden="true" />
                          {item.scheduledTime
                            ? `${slotLabel} (${item.scheduledTime})`
                            : slotLabel}
                        </span>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-1">
                      <Switch
                        size="sm"
                        checked={item.isActive}
                        disabled={isBusy}
                        aria-label={t("card.toggleItemActive")}
                        onCheckedChange={(checked) =>
                          handleToggleItem(item, Boolean(checked))
                        }
                      />
                      <Button
                        type="button"
                        size="icon-xs"
                        variant="ghost"
                        disabled={isBusy}
                        aria-label={t("card.editDose")}
                        onClick={() => onEditItem(therapy, item)}
                      >
                        <Pencil className="size-3" aria-hidden="true" />
                      </Button>
                      <Button
                        type="button"
                        size="icon-xs"
                        variant="ghost"
                        disabled={isBusy}
                        aria-label={t("card.deleteDose")}
                        onClick={() => setConfirmDeleteItemId(item.id)}
                        className="text-muted-foreground hover:text-destructive"
                      >
                        <Trash2 className="size-3" aria-hidden="true" />
                      </Button>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-1">
                    {isEveryDay ? (
                      <Badge
                        variant="secondary"
                        className="h-5 text-[11px] font-normal"
                      >
                        {t("everyDay")}
                      </Badge>
                    ) : (
                      item.daysOfWeek.map((day) => (
                        <Badge
                          key={day}
                          variant="outline"
                          className="h-5 px-1.5 text-[10px] font-normal"
                        >
                          {t(
                            `daysShort.${String(day) as "1" | "2" | "3" | "4" | "5" | "6" | "7"}`
                          )}
                        </Badge>
                      ))
                    )}
                  </div>

                  {item.notes ? (
                    <p className="text-[11px] text-muted-foreground">
                      {item.notes}
                    </p>
                  ) : null}

                  {confirmDeleteItemId === item.id ? (
                    <div className="flex items-center justify-between gap-2 rounded-md bg-destructive-subtle px-2.5 py-1.5 text-[11px] text-destructive-subtle-foreground">
                      <span>{t("card.confirmDeleteDose")}</span>
                      <div className="flex items-center gap-1">
                        <Button
                          type="button"
                          size="xs"
                          variant="ghost"
                          disabled={isBusy}
                          onClick={() => setConfirmDeleteItemId(null)}
                        >
                          {t("card.cancel")}
                        </Button>
                        <Button
                          type="button"
                          size="xs"
                          variant="destructive"
                          disabled={isBusy}
                          onClick={() => handleConfirmDeleteItem(item.id)}
                        >
                          {t("card.confirm")}
                        </Button>
                      </div>
                    </div>
                  ) : null}
                </li>
              );
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
