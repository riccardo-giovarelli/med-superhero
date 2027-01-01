"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { AlertCircle, Loader2, Pill } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { JsonApiClientError, jsonApiRequest } from "@/lib/jsonapi/client";
import { formatMedicationDisplayName } from "@/lib/medications/format";
import {
  ISO_DAYS_OF_WEEK,
  TIME_SLOTS,
  type TimeSlot,
} from "@/lib/therapies/types";
import { cn } from "@/lib/utils";
import {
  toggleDayOfWeek,
  validateTherapyItemFormValues,
} from "./TherapyItemDialog.lib";
import type {
  TherapyItemDialogProps,
  TherapyItemFormErrors,
} from "./TherapyItemDialog.type";

/** Stateful form body for adding or editing a scheduled dose inside a therapy. */
function TherapyItemFormBody({
  therapy,
  item,
  medications,
  onSaved,
  onClose,
}: {
  therapy: NonNullable<TherapyItemDialogProps["therapy"]>;
  item: TherapyItemDialogProps["item"];
  medications: TherapyItemDialogProps["medications"];
  onSaved: TherapyItemDialogProps["onSaved"];
  onClose: () => void;
}) {
  const t = useTranslations("Therapies");
  const tMed = useTranslations("Medications");
  const isEditing = item !== null;

  const [medicationId, setMedicationId] = useState(
    item?.medicationId ?? medications[0]?.id ?? ""
  );
  const [doseAmount, setDoseAmount] = useState(
    item ? String(item.doseAmount) : "1"
  );
  const [timeSlot, setTimeSlot] = useState<TimeSlot>(
    item?.timeSlot ?? "morning"
  );
  const [customTimeLabel, setCustomTimeLabel] = useState(
    item?.customTimeLabel ?? ""
  );
  const [scheduledTime, setScheduledTime] = useState(item?.scheduledTime ?? "");
  const [daysOfWeek, setDaysOfWeek] = useState<number[]>(
    item ? [...item.daysOfWeek] : [...ISO_DAYS_OF_WEEK]
  );
  const [isActive, setIsActive] = useState(item?.isActive ?? true);
  const [notes, setNotes] = useState(item?.notes ?? "");
  const [errors, setErrors] = useState<TherapyItemFormErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const selectedMedication = medications.find((med) => med.id === medicationId);

  /** Validates fields and dispatches `POST` or `PATCH` to the JSON:API therapy-items endpoints. */
  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmitting) return;

    setSubmitError(null);
    const validation = validateTherapyItemFormValues({
      medicationId,
      doseAmount,
      timeSlot,
      customTimeLabel,
      scheduledTime,
      daysOfWeek,
      notes,
      isActive,
    });

    if (!validation.valid || !validation.parsed) {
      setErrors(validation.errors);
      return;
    }

    setErrors({});
    setIsSubmitting(true);

    try {
      if (isEditing && item) {
        await jsonApiRequest(`/api/v1/therapy-items/${item.id}`, {
          method: "PATCH",
          body: {
            data: {
              type: "therapy-items",
              id: item.id,
              attributes: validation.parsed.attributes,
              relationships: {
                medication: {
                  data: {
                    type: "medications",
                    id: validation.parsed.medicationId,
                  },
                },
              },
            },
          },
        });
      } else {
        await jsonApiRequest("/api/v1/therapy-items", {
          method: "POST",
          body: {
            data: {
              type: "therapy-items",
              attributes: validation.parsed.attributes,
              relationships: {
                therapy: {
                  data: {
                    type: "therapies",
                    id: therapy.id,
                  },
                },
                medication: {
                  data: {
                    type: "medications",
                    id: validation.parsed.medicationId,
                  },
                },
              },
            },
          },
        });
      }

      await onSaved();
      onClose();
    } catch (error) {
      if (error instanceof JsonApiClientError) {
        setSubmitError(error.message || t("errors.saveFailed"));
      } else {
        setSubmitError(t("errors.saveFailed"));
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  if (medications.length === 0) {
    return (
      <div className="flex flex-col gap-4">
        <DialogHeader>
          <DialogTitle>{t("itemForm.createTitle")}</DialogTitle>
          <DialogDescription>
            {t("itemForm.createDescription", { name: therapy.name })}
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col items-center gap-3 rounded-lg border border-dashed border-border px-4 py-6 text-center">
          <span className="flex size-10 items-center justify-center rounded-xl bg-secondary text-secondary-foreground">
            <Pill className="size-5" aria-hidden="true" />
          </span>
          <div className="flex flex-col gap-1">
            <p className="text-sm font-medium text-foreground">
              {t("itemForm.noMedicationsTitle")}
            </p>
            <p className="text-xs text-muted-foreground">
              {t("itemForm.noMedicationsDescription")}
            </p>
          </div>
          <Link
            href="/medications"
            className={cn(buttonVariants({ size: "sm" }))}
            onClick={onClose}
          >
            {t("itemForm.goToMedications")}
          </Link>
        </div>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose}>
            {t("card.cancel")}
          </Button>
        </DialogFooter>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
      <DialogHeader>
        <DialogTitle>
          {isEditing ? t("itemForm.editTitle") : t("itemForm.createTitle")}
        </DialogTitle>
        <DialogDescription>
          {isEditing
            ? t("itemForm.editDescription", { name: therapy.name })
            : t("itemForm.createDescription", { name: therapy.name })}
        </DialogDescription>
      </DialogHeader>

      {submitError ? (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-lg bg-destructive-subtle px-3 py-2.5 text-sm text-destructive-subtle-foreground"
        >
          <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <span>{submitError}</span>
        </div>
      ) : null}

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="item-medication" className="gap-1">
          {t("itemForm.medication")}
          <span className="text-destructive" aria-hidden="true">
            *
          </span>
        </Label>
        <Select
          value={medicationId}
          onValueChange={(value) => {
            if (value) setMedicationId(value);
          }}
          disabled={isSubmitting}
        >
          <SelectTrigger id="item-medication" className="h-9 w-full">
            <SelectValue placeholder={t("itemForm.medicationPlaceholder")}>
              {selectedMedication
                ? formatMedicationDisplayName(
                    selectedMedication.name,
                    selectedMedication.dosage,
                    selectedMedication.dosageUnit
                  )
                : t("itemForm.medicationPlaceholder")}
            </SelectValue>
          </SelectTrigger>
          <SelectContent>
            {medications.map((med) => (
              <SelectItem key={med.id} value={med.id}>
                {formatMedicationDisplayName(
                  med.name,
                  med.dosage,
                  med.dosageUnit
                )}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {errors.medicationId ? (
          <p className="text-xs text-destructive">
            {t(`errors.${errors.medicationId}`)}
          </p>
        ) : null}
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="item-dose-amount" className="gap-1">
            {t("itemForm.doseAmount")}
            <span className="text-destructive" aria-hidden="true">
              *
            </span>
          </Label>
          <Input
            id="item-dose-amount"
            type="number"
            min="0.1"
            step="any"
            value={doseAmount}
            onChange={(event) => setDoseAmount(event.target.value)}
            aria-invalid={Boolean(errors.doseAmount)}
            disabled={isSubmitting}
            className="h-9 tabular-nums"
            required
          />
          {selectedMedication ? (
            <p className="text-xs text-muted-foreground">
              {t("itemForm.doseAmountUnit", {
                unit: tMed(`units.${selectedMedication.unitType}`).toLowerCase(),
              })}
            </p>
          ) : null}
          {errors.doseAmount ? (
            <p className="text-xs text-destructive">
              {t(`errors.${errors.doseAmount}`)}
            </p>
          ) : null}
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="item-time-slot" className="gap-1">
            {t("itemForm.timeSlot")}
            <span className="text-destructive" aria-hidden="true">
              *
            </span>
          </Label>
          <Select
            value={timeSlot}
            onValueChange={(value) => {
              if (value) setTimeSlot(value as TimeSlot);
            }}
            disabled={isSubmitting}
          >
            <SelectTrigger id="item-time-slot" className="h-9 w-full">
              <SelectValue>{t(`timeSlots.${timeSlot}`)}</SelectValue>
            </SelectTrigger>
            <SelectContent>
              {TIME_SLOTS.map((slot) => (
                <SelectItem key={slot} value={slot}>
                  {t(`timeSlots.${slot}`)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {timeSlot === "custom" ? (
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="item-custom-label" className="gap-1">
            {t("itemForm.customTimeLabel")}
            <span className="text-destructive" aria-hidden="true">
              *
            </span>
          </Label>
          <Input
            id="item-custom-label"
            value={customTimeLabel}
            onChange={(event) => setCustomTimeLabel(event.target.value)}
            placeholder={t("itemForm.customTimeLabelPlaceholder")}
            aria-invalid={Boolean(errors.customTimeLabel)}
            disabled={isSubmitting}
            className="h-9"
            required
          />
          {errors.customTimeLabel ? (
            <p className="text-xs text-destructive">
              {t(`errors.${errors.customTimeLabel}`)}
            </p>
          ) : null}
        </div>
      ) : null}

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="item-scheduled-time">
          {t("itemForm.scheduledTime")}
        </Label>
        <Input
          id="item-scheduled-time"
          type="time"
          value={scheduledTime}
          onChange={(event) => setScheduledTime(event.target.value)}
          aria-invalid={Boolean(errors.scheduledTime)}
          disabled={isSubmitting}
          className="h-9 tabular-nums"
        />
        {errors.scheduledTime ? (
          <p className="text-xs text-destructive">
            {t(`errors.${errors.scheduledTime}`)}
          </p>
        ) : null}
      </div>

      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between gap-2">
          <Label className="gap-1">
            {t("itemForm.daysOfWeek")}
            <span className="text-destructive" aria-hidden="true">
              *
            </span>
          </Label>
          <button
            type="button"
            onClick={() => setDaysOfWeek([...ISO_DAYS_OF_WEEK])}
            disabled={isSubmitting}
            className="text-xs font-medium text-primary hover:underline disabled:opacity-50"
          >
            {t("itemForm.selectAllDays")}
          </button>
        </div>

        <div
          className="grid grid-cols-7 gap-1.5"
          role="group"
          aria-label={t("itemForm.daysOfWeek")}
        >
          {ISO_DAYS_OF_WEEK.map((day) => {
            const selected = daysOfWeek.includes(day);
            return (
              <button
                key={day}
                type="button"
                aria-pressed={selected}
                disabled={isSubmitting}
                onClick={() => setDaysOfWeek((prev) => toggleDayOfWeek(prev, day))}
                className={cn(
                  "flex h-9 items-center justify-center rounded-lg border text-xs font-medium transition-colors outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-50",
                  selected
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-input bg-background text-muted-foreground hover:bg-muted hover:text-foreground"
                )}
              >
                {t(`daysShort.${String(day) as "1" | "2" | "3" | "4" | "5" | "6" | "7"}`)}
              </button>
            );
          })}
        </div>
        {errors.daysOfWeek ? (
          <p className="text-xs text-destructive">
            {t(`errors.${errors.daysOfWeek}`)}
          </p>
        ) : null}
      </div>

      <div className="flex items-center justify-between gap-3 rounded-lg border border-border/80 bg-muted/40 px-3 py-2.5">
        <Label htmlFor="item-is-active" className="cursor-pointer">
          {t("itemForm.isActive")}
        </Label>
        <Switch
          id="item-is-active"
          checked={isActive}
          onCheckedChange={(checked) => setIsActive(Boolean(checked))}
          disabled={isSubmitting}
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="item-notes">{t("itemForm.notes")}</Label>
        <textarea
          id="item-notes"
          rows={3}
          value={notes}
          onChange={(event) => setNotes(event.target.value)}
          placeholder={t("itemForm.notesPlaceholder")}
          disabled={isSubmitting}
          className="w-full min-w-0 resize-y rounded-lg border border-input bg-transparent px-2.5 py-2 text-base transition-colors outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:cursor-not-allowed disabled:bg-input/50 disabled:opacity-50 md:text-sm dark:bg-input/30 dark:disabled:bg-input/80"
        />
      </div>

      <DialogFooter>
        <Button
          type="button"
          variant="outline"
          onClick={onClose}
          disabled={isSubmitting}
        >
          {t("card.cancel")}
        </Button>
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? (
            <>
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              {t("itemForm.saving")}
            </>
          ) : isEditing ? (
            t("itemForm.editSubmit")
          ) : (
            t("itemForm.createSubmit")
          )}
        </Button>
      </DialogFooter>
    </form>
  );
}

/** Modal dialog wrapper for adding or editing a scheduled therapy dose. */
export function TherapyItemDialog({
  open,
  onOpenChange,
  therapy,
  item,
  medications,
  onSaved,
}: TherapyItemDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-md">
        {open && therapy ? (
          <TherapyItemFormBody
            key={item?.id ?? `new-${therapy.id}`}
            therapy={therapy}
            item={item}
            medications={medications}
            onSaved={onSaved}
            onClose={() => onOpenChange(false)}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
