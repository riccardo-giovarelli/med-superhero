"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  Minus,
  Package,
  Pencil,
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
import {
  formatMedicationDisplayName,
  getDisplayUnitKey,
} from "@/lib/medications/format";
import { cn } from "@/lib/utils";
import {
  EXPIRY_TIER_COUNT,
  formatShortDate,
  formatUnits,
  getBoxExpiryTier,
  getBoxProgressPercent,
  getDaysUntilDate,
  getMedicationSummary,
  isBoxExpired,
  isBoxExpiringSoon,
  type ExpiryTierTone,
} from "./MedicationCard.lib";
import type { MedicationCardProps, StockStatus } from "./MedicationCard.type";
import "./MedicationCard.style.css";

const STOCK_BADGE_CLASSES: Record<StockStatus, string> = {
  inStock: "bg-success-subtle text-success-subtle-foreground",
  expiringSoon: "bg-warning-subtle text-warning-subtle-foreground",
  expired: "bg-destructive-subtle text-destructive-subtle-foreground",
  outOfStock: "bg-muted text-muted-foreground",
};

const EXPIRY_TIER_FILL_CLASSES: Record<ExpiryTierTone, string> = {
  expired: "bg-destructive/25",
  critical: "bg-destructive",
  caution: "bg-warning",
  good: "bg-success",
};

/** Displays a medication summary with stock status, box list, quick unit steppers, and inline delete confirmations. */
export function MedicationCard({
  medication,
  onEditMedication,
  onDeleteMedication,
  onAddBox,
  onEditBox,
  onDeleteBox,
  onAdjustBoxUnits,
}: MedicationCardProps) {
  const t = useTranslations("Medications");
  const locale = useLocale();
  const [confirmDeleteMed, setConfirmDeleteMed] = useState(false);
  const [confirmDeleteBoxId, setConfirmDeleteBoxId] = useState<string | null>(
    null
  );
  const [busyBoxId, setBusyBoxId] = useState<string | null>(null);
  const [isDeletingMed, setIsDeletingMed] = useState(false);

  const summary = getMedicationSummary(medication);
  const displayName = formatMedicationDisplayName(
    medication.name,
    medication.dosage,
    medication.dosageUnit
  );
  const displayUnitLabel = t(`units.${getDisplayUnitKey(medication.unitType)}`);
  const displayUnitLower = displayUnitLabel.toLowerCase();

  /** Deletes the medication after inline confirmation and resets busy state. */
  async function handleConfirmDeleteMedication() {
    setIsDeletingMed(true);
    try {
      await onDeleteMedication(medication.id);
    } finally {
      setIsDeletingMed(false);
      setConfirmDeleteMed(false);
    }
  }

  /** Deletes the specified box after inline confirmation and resets busy state. */
  async function handleConfirmDeleteBox(boxId: string) {
    setBusyBoxId(boxId);
    try {
      await onDeleteBox(boxId);
    } finally {
      setBusyBoxId(null);
      setConfirmDeleteBoxId(null);
    }
  }

  /** Applies a quick unit delta adjustment (`-1` / `+1`) to a box while tracking per-box busy state. */
  async function handleAdjustUnits(
    box: MedicationCardProps["medication"]["boxes"][number],
    delta: number
  ) {
    setBusyBoxId(box.id);
    try {
      await onAdjustBoxUnits(box, delta);
    } finally {
      setBusyBoxId(null);
    }
  }

  return (
    <Card className="flex flex-col">
      <CardHeader className="gap-3">
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 flex-col gap-1">
            <div className="flex flex-wrap items-center gap-2">
              <CardTitle className="truncate text-lg font-semibold">
                {displayName}
              </CardTitle>
            </div>
            <CardDescription className="truncate">
              {[
                medication.activeIngredient,
                t("card.unitsPerBox", {
                  count: `${formatUnits(medication.unitsPerBox)} ${t(`units.${medication.unitType}`).toLowerCase()}`,
                }),
                medication.reorderLeadDays != null
                  ? t("card.reorderLeadDays", {
                      days: medication.reorderLeadDays,
                    })
                  : null,
              ]
                .filter(Boolean)
                .join(" · ")}
            </CardDescription>
          </div>

          <Badge
            variant="ghost"
            className={cn(
              "shrink-0 gap-1 border-transparent",
              STOCK_BADGE_CLASSES[summary.stockStatus]
            )}
          >
            {summary.stockStatus === "inStock" ? (
              <CheckCircle2 className="size-3" aria-hidden="true" />
            ) : (
              <AlertTriangle className="size-3" aria-hidden="true" />
            )}
            {t(`stockStatus.${summary.stockStatus}`)}
          </Badge>
        </div>

        <div className="grid grid-cols-3 gap-2 rounded-lg bg-muted/60 p-2.5 text-center">
          <div className="flex flex-col gap-0.5">
            <span className="text-[11px] text-muted-foreground">
              {displayUnitLabel}
            </span>
            <span className="text-sm font-semibold tabular-nums text-foreground">
              {formatUnits(summary.totalRemaining)}
            </span>
          </div>
          <div className="flex flex-col gap-0.5 border-x border-border/70">
            <span className="text-[11px] text-muted-foreground">
              {t("card.activeBoxesLabel")}
            </span>
            <span className="text-sm font-semibold tabular-nums text-foreground">
              {summary.activeBoxCount}
            </span>
          </div>
          <div className="flex flex-col gap-0.5">
            <span className="text-[11px] text-muted-foreground">
              {t("card.nextExpiryLabel")}
            </span>
            <span className="text-xs font-semibold tabular-nums text-foreground">
              {summary.nextExpiry
                ? formatShortDate(summary.nextExpiry, locale)
                : t("card.noExpiry")}
            </span>
          </div>
        </div>

        {medication.notes ? (
          <p className="text-xs text-muted-foreground">{medication.notes}</p>
        ) : null}

        {confirmDeleteMed ? (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-destructive-subtle px-3 py-2 text-xs text-destructive-subtle-foreground">
            <span>
              {t("card.confirmDeleteMedication", { name: displayName })}
            </span>
            <div className="flex items-center gap-1.5">
              <Button
                type="button"
                size="xs"
                variant="ghost"
                disabled={isDeletingMed}
                onClick={() => setConfirmDeleteMed(false)}
              >
                {t("card.cancel")}
              </Button>
              <Button
                type="button"
                size="xs"
                variant="destructive"
                disabled={isDeletingMed}
                onClick={handleConfirmDeleteMedication}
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
              onClick={() => onAddBox(medication)}
            >
              <Plus className="size-3.5" aria-hidden="true" />
              {t("card.addBox")}
            </Button>

            <div className="flex items-center gap-1">
              <Button
                type="button"
                size="icon-sm"
                variant="ghost"
                aria-label={t("card.editMedication")}
                onClick={() => onEditMedication(medication)}
              >
                <Pencil className="size-3.5" aria-hidden="true" />
              </Button>
              <Button
                type="button"
                size="icon-sm"
                variant="ghost"
                aria-label={t("card.deleteMedication")}
                onClick={() => setConfirmDeleteMed(true)}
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
          <Package className="size-3.5" aria-hidden="true" />
          {t("card.boxesTitle", { count: medication.boxes.length })}
        </span>

        {medication.boxes.length === 0 ? (
          <p className="rounded-lg border border-dashed border-border px-3 py-4 text-center text-xs text-muted-foreground">
            {t("card.noBoxes")}
          </p>
        ) : (
          <ul className="flex flex-col gap-2">
            {medication.boxes.map((box) => {
              const expired = isBoxExpired(box);
              const expiringSoon = isBoxExpiringSoon(box);
              const progress = getBoxProgressPercent(box);
              const daysUntilExpiry = getDaysUntilDate(box.expiresAt);
              const expiryTier = getBoxExpiryTier(box);
              const isBusy = busyBoxId === box.id;
              const expiryCountdownLabel = expired
                ? t("card.expiredLabel")
                : daysUntilExpiry === 0
                  ? t("card.expiresToday")
                  : t("card.expiryRemainingDays", { days: daysUntilExpiry });

              return (
                <li
                  key={box.id}
                  className="flex flex-col gap-3.5 rounded-lg border border-border/80 bg-background/60 p-3"
                >
                  <div className="flex flex-col gap-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex min-w-0 flex-wrap items-center gap-1.5">
                        <span className="text-sm font-semibold tabular-nums text-foreground">
                          {formatUnits(box.remainingUnits)} /{" "}
                          {formatUnits(box.initialUnits)}{" "}
                          <span className="text-xs font-normal text-muted-foreground">
                            {displayUnitLower}
                          </span>
                        </span>
                        <Badge
                          variant="outline"
                          className={cn(
                            "h-5 text-[11px]",
                            expired
                              ? "border-transparent bg-destructive-subtle text-destructive-subtle-foreground"
                              : expiringSoon
                                ? "border-transparent bg-warning-subtle text-warning-subtle-foreground"
                                : box.status === "active"
                                  ? "border-transparent bg-success-subtle text-success-subtle-foreground"
                                  : "text-muted-foreground"
                          )}
                        >
                          {t(
                            `boxStatus.${expired && box.status === "active" ? "expired" : box.status}`
                          )}
                        </Badge>
                      </div>

                      <div className="flex items-center gap-1">
                        <Button
                          type="button"
                          size="icon-xs"
                          variant="outline"
                          disabled={isBusy || box.remainingUnits <= 0}
                          aria-label={t("card.decrementUnit")}
                          onClick={() => handleAdjustUnits(box, -1)}
                        >
                          <Minus className="size-3" aria-hidden="true" />
                        </Button>
                        <Button
                          type="button"
                          size="icon-xs"
                          variant="outline"
                          disabled={
                            isBusy || box.remainingUnits >= box.initialUnits
                          }
                          aria-label={t("card.incrementUnit")}
                          onClick={() => handleAdjustUnits(box, 1)}
                        >
                          <Plus className="size-3" aria-hidden="true" />
                        </Button>
                        <Button
                          type="button"
                          size="icon-xs"
                          variant="ghost"
                          disabled={isBusy}
                          aria-label={t("card.editBox")}
                          onClick={() => onEditBox(medication, box)}
                        >
                          <Pencil className="size-3" aria-hidden="true" />
                        </Button>
                        <Button
                          type="button"
                          size="icon-xs"
                          variant="ghost"
                          disabled={isBusy}
                          aria-label={t("card.deleteBox")}
                          onClick={() => setConfirmDeleteBoxId(box.id)}
                          className="text-muted-foreground hover:text-destructive"
                        >
                          <Trash2 className="size-3" aria-hidden="true" />
                        </Button>
                      </div>
                    </div>

                    <div
                      className="medication-card__progress-track"
                      role="progressbar"
                      aria-label={t("card.stockProgressLabel")}
                      aria-valuenow={progress}
                      aria-valuemin={0}
                      aria-valuemax={100}
                    >
                      <div
                        className="medication-card__progress-fill bg-primary"
                        style={{ width: `${progress}%` }}
                      />
                    </div>
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <div className="flex min-w-0 flex-wrap items-center gap-1.5">
                      <CalendarClock
                        className="size-3.5 shrink-0 text-muted-foreground"
                        aria-hidden="true"
                      />
                      <span className="text-sm font-semibold tabular-nums text-foreground">
                        {t("card.expiresOn", {
                          date: formatShortDate(box.expiresAt, locale),
                        })}{" "}
                        <span
                          className={cn(
                            "text-xs font-normal",
                            expired
                              ? "text-destructive"
                              : expiringSoon || daysUntilExpiry === 0
                                ? "text-warning-subtle-foreground"
                                : "text-muted-foreground"
                          )}
                        >
                          · {expiryCountdownLabel}
                        </span>
                      </span>
                    </div>

                    <div
                      className="medication-card__expiry-segments"
                      role="meter"
                      aria-label={t("card.expiryProgressLabel")}
                      aria-valuenow={expiryTier.level}
                      aria-valuemin={0}
                      aria-valuemax={EXPIRY_TIER_COUNT}
                      aria-valuetext={expiryCountdownLabel}
                    >
                      {Array.from({ length: EXPIRY_TIER_COUNT }, (_, index) => {
                        const isFilled = index < expiryTier.level;
                        return (
                          <span
                            key={index}
                            className={cn(
                              "medication-card__expiry-segment",
                              expiryTier.tone === "expired"
                                ? EXPIRY_TIER_FILL_CLASSES.expired
                                : isFilled
                                  ? EXPIRY_TIER_FILL_CLASSES[expiryTier.tone]
                                  : "bg-muted"
                            )}
                          />
                        );
                      })}
                    </div>
                  </div>

                  {box.notes ? (
                    <p className="truncate text-[11px] text-muted-foreground">
                      {box.notes}
                    </p>
                  ) : null}

                  {confirmDeleteBoxId === box.id ? (
                    <div className="flex items-center justify-between gap-2 rounded-md bg-destructive-subtle px-2.5 py-1.5 text-[11px] text-destructive-subtle-foreground">
                      <span>{t("card.confirmDeleteBox")}</span>
                      <div className="flex items-center gap-1">
                        <Button
                          type="button"
                          size="xs"
                          variant="ghost"
                          disabled={isBusy}
                          onClick={() => setConfirmDeleteBoxId(null)}
                        >
                          {t("card.cancel")}
                        </Button>
                        <Button
                          type="button"
                          size="xs"
                          variant="destructive"
                          disabled={isBusy}
                          onClick={() => handleConfirmDeleteBox(box.id)}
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
