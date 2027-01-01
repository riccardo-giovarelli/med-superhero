"use client";

import { useState, type FormEvent } from "react";
import { useTranslations } from "next-intl";
import { AlertCircle, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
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
import { JsonApiClientError, jsonApiRequest } from "@/lib/jsonapi/client";
import { getDisplayUnitKey } from "@/lib/medications/format";
import {
  MEDICATION_UNIT_TYPES,
  type MedicationUnitType,
} from "@/lib/medications/types";
import { validateMedicationFormValues } from "./MedicationFormDialog.lib";
import type {
  MedicationFormDialogProps,
  MedicationFormErrors,
} from "./MedicationFormDialog.type";

/** Stateful form body for creating or editing a medication (remounted per dialog open). */
function MedicationFormBody({
  medication,
  onSaved,
  onClose,
}: {
  medication: MedicationFormDialogProps["medication"];
  onSaved: MedicationFormDialogProps["onSaved"];
  onClose: () => void;
}) {
  const t = useTranslations("Medications");
  const isEditing = medication !== null;

  const [name, setName] = useState(medication?.name ?? "");
  const [activeIngredient, setActiveIngredient] = useState(
    medication?.activeIngredient ?? ""
  );
  const [dosage, setDosage] = useState(medication?.dosage ?? "");
  const [dosageUnit, setDosageUnit] = useState(medication?.dosageUnit ?? "");
  const [unitType, setUnitType] = useState<MedicationUnitType>(
    medication?.unitType ?? "tablet"
  );
  const [unitsPerBox, setUnitsPerBox] = useState(
    medication ? String(medication.unitsPerBox) : "30"
  );
  const [reorderLeadDays, setReorderLeadDays] = useState(
    medication?.reorderLeadDays != null ? String(medication.reorderLeadDays) : ""
  );
  const [notes, setNotes] = useState(medication?.notes ?? "");
  const [errors, setErrors] = useState<MedicationFormErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  /** Validates fields and dispatches `POST` or `PATCH` to the JSON:API medications endpoints. */
  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmitting) return;

    setSubmitError(null);
    const validation = validateMedicationFormValues({
      name,
      activeIngredient,
      dosage,
      dosageUnit,
      unitType,
      unitsPerBox,
      reorderLeadDays,
      notes,
    });

    if (!validation.valid || !validation.parsed) {
      setErrors(validation.errors);
      return;
    }

    setErrors({});
    setIsSubmitting(true);

    try {
      if (isEditing && medication) {
        await jsonApiRequest(`/api/v1/medications/${medication.id}`, {
          method: "PATCH",
          body: {
            data: {
              type: "medications",
              id: medication.id,
              attributes: validation.parsed,
            },
          },
        });
      } else {
        await jsonApiRequest("/api/v1/medications", {
          method: "POST",
          body: {
            data: {
              type: "medications",
              attributes: validation.parsed,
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

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
      <DialogHeader>
        <DialogTitle>
          {isEditing
            ? t("medicationForm.editTitle")
            : t("medicationForm.createTitle")}
        </DialogTitle>
        <DialogDescription>
          {isEditing
            ? t("medicationForm.editDescription")
            : t("medicationForm.createDescription")}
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
        <Label htmlFor="med-name" className="gap-1">
          {t("medicationForm.name")}
          <span className="text-destructive" aria-hidden="true">*</span>
        </Label>
        <Input
          id="med-name"
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder={t("medicationForm.namePlaceholder")}
          aria-invalid={Boolean(errors.name)}
          disabled={isSubmitting}
          className="h-9"
          required
        />
        {errors.name ? (
          <p className="text-xs text-destructive">
            {t(`errors.${errors.name}`)}
          </p>
        ) : null}
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="med-dosage" className="gap-1">
            {t("medicationForm.dosage")}
            <span className="text-destructive" aria-hidden="true">*</span>
          </Label>
          <Input
            id="med-dosage"
            value={dosage}
            onChange={(event) => setDosage(event.target.value)}
            placeholder={t("medicationForm.dosagePlaceholder")}
            aria-invalid={Boolean(errors.dosage)}
            disabled={isSubmitting}
            className="h-9"
            required
          />
          {errors.dosage ? (
            <p className="text-xs text-destructive">
              {t(`errors.${errors.dosage}`)}
            </p>
          ) : null}
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="med-dosage-unit">
            {t("medicationForm.dosageUnit")}
          </Label>
          <Input
            id="med-dosage-unit"
            value={dosageUnit}
            onChange={(event) => setDosageUnit(event.target.value)}
            placeholder={t("medicationForm.dosageUnitPlaceholder")}
            maxLength={30}
            disabled={isSubmitting}
            className="h-9"
          />
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="med-unit-type" className="gap-1">
            {t("medicationForm.unitType")}
            <span className="text-destructive" aria-hidden="true">*</span>
          </Label>
          <Select
            value={unitType}
            onValueChange={(value) => {
              if (value) setUnitType(value as MedicationUnitType);
            }}
            disabled={isSubmitting}
          >
            <SelectTrigger id="med-unit-type" className="h-9 w-full">
              <SelectValue>{t(`units.${unitType}`)}</SelectValue>
            </SelectTrigger>
            <SelectContent>
              {MEDICATION_UNIT_TYPES.map((unit) => (
                <SelectItem key={unit} value={unit}>
                  {t(`units.${unit}`)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="med-units-per-box" className="gap-1">
            {t("medicationForm.unitsPerBox", {
              unit: t(`units.${getDisplayUnitKey(unitType)}`),
            })}
            <span className="text-destructive" aria-hidden="true">*</span>
          </Label>
          <Input
            id="med-units-per-box"
            type="number"
            min="0.5"
            step="any"
            value={unitsPerBox}
            onChange={(event) => setUnitsPerBox(event.target.value)}
            placeholder={t("medicationForm.unitsPerBoxPlaceholder")}
            aria-invalid={Boolean(errors.unitsPerBox)}
            disabled={isSubmitting}
            className="h-9 tabular-nums"
            required
          />
          {errors.unitsPerBox ? (
            <p className="text-xs text-destructive">
              {t(`errors.${errors.unitsPerBox}`)}
            </p>
          ) : null}
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="med-active-ingredient">
            {t("medicationForm.activeIngredient")}
          </Label>
          <Input
            id="med-active-ingredient"
            value={activeIngredient}
            onChange={(event) => setActiveIngredient(event.target.value)}
            placeholder={t("medicationForm.activeIngredientPlaceholder")}
            disabled={isSubmitting}
            className="h-9"
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="med-reorder-days">
            {t("medicationForm.reorderLeadDays")}
          </Label>
          <Input
            id="med-reorder-days"
            type="number"
            min="1"
            max="365"
            step="1"
            value={reorderLeadDays}
            onChange={(event) => setReorderLeadDays(event.target.value)}
            placeholder={t("medicationForm.reorderLeadDaysPlaceholder")}
            aria-invalid={Boolean(errors.reorderLeadDays)}
            disabled={isSubmitting}
            className="h-9 tabular-nums"
          />
          {errors.reorderLeadDays ? (
            <p className="text-xs text-destructive">
              {t(`errors.${errors.reorderLeadDays}`)}
            </p>
          ) : null}
        </div>
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="med-notes">{t("medicationForm.notes")}</Label>
        <textarea
          id="med-notes"
          rows={3}
          value={notes}
          onChange={(event) => setNotes(event.target.value)}
          placeholder={t("medicationForm.notesPlaceholder")}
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
              {t("medicationForm.saving")}
            </>
          ) : isEditing ? (
            t("medicationForm.editSubmit")
          ) : (
            t("medicationForm.createSubmit")
          )}
        </Button>
      </DialogFooter>
    </form>
  );
}

/** Modal dialog wrapper for creating or editing a medication catalog entry. */
export function MedicationFormDialog({
  open,
  onOpenChange,
  medication,
  onSaved,
}: MedicationFormDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        {open ? (
          <MedicationFormBody
            key={medication?.id ?? "new"}
            medication={medication}
            onSaved={onSaved}
            onClose={() => onOpenChange(false)}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
