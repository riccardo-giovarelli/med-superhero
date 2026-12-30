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
import {
  BOX_STATUSES,
  type BoxStatus,
  type MedicationBoxView,
  type MedicationWithBoxes,
} from "@/lib/medications/types";
import {
  getDefaultExpiryDate,
  validateMedicationBoxFormValues,
} from "./MedicationBoxDialog.lib";
import type {
  MedicationBoxDialogProps,
  MedicationBoxFormErrors,
} from "./MedicationBoxDialog.type";

/** Stateful form body for creating or editing a medication box (remounted per dialog open). */
function MedicationBoxFormBody({
  medication,
  box,
  onSaved,
  onClose,
}: {
  medication: MedicationWithBoxes;
  box: MedicationBoxView | null;
  onSaved: () => Promise<void>;
  onClose: () => void;
}) {
  const t = useTranslations("Medications");
  const isEditing = box !== null;

  const [initialUnits, setInitialUnits] = useState(
    box ? String(box.initialUnits) : String(medication.unitsPerBox)
  );
  const [remainingUnits, setRemainingUnits] = useState(
    box ? String(box.remainingUnits) : String(medication.unitsPerBox)
  );
  const [expiresAt, setExpiresAt] = useState(
    box?.expiresAt ?? getDefaultExpiryDate()
  );
  const [status, setStatus] = useState<BoxStatus>(box?.status ?? "active");
  const [notes, setNotes] = useState(box?.notes ?? "");
  const [errors, setErrors] = useState<MedicationBoxFormErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  /** Validates input and dispatches `POST` or `PATCH` to the JSON:API medication-boxes endpoints. */
  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmitting) return;

    setSubmitError(null);
    const validation = validateMedicationBoxFormValues({
      initialUnits,
      remainingUnits,
      expiresAt,
      status,
      notes,
    });

    if (!validation.valid || !validation.parsed) {
      setErrors(validation.errors);
      return;
    }

    setErrors({});
    setIsSubmitting(true);

    try {
      if (isEditing && box) {
        await jsonApiRequest(`/api/v1/medication-boxes/${box.id}`, {
          method: "PATCH",
          body: {
            data: {
              type: "medication-boxes",
              id: box.id,
              attributes: validation.parsed,
            },
          },
        });
      } else {
        await jsonApiRequest("/api/v1/medication-boxes", {
          method: "POST",
          body: {
            data: {
              type: "medication-boxes",
              attributes: {
                initialUnits: validation.parsed.initialUnits,
                remainingUnits: validation.parsed.remainingUnits,
                expiresAt: validation.parsed.expiresAt,
                notes: validation.parsed.notes,
              },
              relationships: {
                medication: {
                  data: {
                    type: "medications",
                    id: medication.id,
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

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
      <DialogHeader>
        <DialogTitle>
          {isEditing ? t("boxForm.editTitle") : t("boxForm.createTitle")}
        </DialogTitle>
        <DialogDescription>
          {isEditing
            ? t("boxForm.editDescription", { name: medication.name })
            : t("boxForm.createDescription", { name: medication.name })}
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

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="box-initial-units" className="gap-1">
            {t("boxForm.initialUnits")}
            <span className="text-destructive" aria-hidden="true">*</span>
          </Label>
          <Input
            id="box-initial-units"
            type="number"
            min="0.5"
            step="any"
            value={initialUnits}
            onChange={(event) => setInitialUnits(event.target.value)}
            aria-invalid={Boolean(errors.initialUnits)}
            disabled={isSubmitting}
            className="h-9 tabular-nums"
            required
          />
          {errors.initialUnits ? (
            <p className="text-xs text-destructive">
              {t(`errors.${errors.initialUnits}`)}
            </p>
          ) : null}
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="box-remaining-units" className="gap-1">
            {t("boxForm.remainingUnits")}
            <span className="text-destructive" aria-hidden="true">*</span>
          </Label>
          <Input
            id="box-remaining-units"
            type="number"
            min="0"
            step="any"
            value={remainingUnits}
            onChange={(event) => setRemainingUnits(event.target.value)}
            aria-invalid={Boolean(errors.remainingUnits)}
            disabled={isSubmitting}
            className="h-9 tabular-nums"
            required
          />
          {errors.remainingUnits ? (
            <p className="text-xs text-destructive">
              {t(`errors.${errors.remainingUnits}`)}
            </p>
          ) : null}
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="box-expires-at" className="gap-1">
            {t("boxForm.expiresAt")}
            <span className="text-destructive" aria-hidden="true">*</span>
          </Label>
          <Input
            id="box-expires-at"
            type="date"
            value={expiresAt}
            onChange={(event) => setExpiresAt(event.target.value)}
            aria-invalid={Boolean(errors.expiresAt)}
            disabled={isSubmitting}
            className="h-9 tabular-nums"
            required
          />
          {errors.expiresAt ? (
            <p className="text-xs text-destructive">
              {t(`errors.${errors.expiresAt}`)}
            </p>
          ) : null}
        </div>

        {isEditing ? (
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="box-status" className="gap-1">
              {t("boxForm.status")}
              <span className="text-destructive" aria-hidden="true">*</span>
            </Label>
            <Select
              value={status}
              onValueChange={(value) => {
                if (value) setStatus(value as BoxStatus);
              }}
              disabled={isSubmitting}
            >
              <SelectTrigger id="box-status" className="h-9 w-full">
                <SelectValue>{t(`boxStatus.${status}`)}</SelectValue>
              </SelectTrigger>
              <SelectContent>
                {BOX_STATUSES.map((item) => (
                  <SelectItem key={item} value={item}>
                    {t(`boxStatus.${item}`)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        ) : null}
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="box-notes">{t("boxForm.notes")}</Label>
        <textarea
          id="box-notes"
          rows={3}
          value={notes}
          onChange={(event) => setNotes(event.target.value)}
          placeholder={t("boxForm.notesPlaceholder")}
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
              {t("boxForm.saving")}
            </>
          ) : isEditing ? (
            t("boxForm.editSubmit")
          ) : (
            t("boxForm.createSubmit")
          )}
        </Button>
      </DialogFooter>
    </form>
  );
}

/** Modal dialog wrapper for adding or updating a medication box. */
export function MedicationBoxDialog({
  open,
  onOpenChange,
  medication,
  box,
  onSaved,
}: MedicationBoxDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        {open && medication ? (
          <MedicationBoxFormBody
            key={`${medication.id}-${box?.id ?? "new"}`}
            medication={medication}
            box={box}
            onSaved={onSaved}
            onClose={() => onOpenChange(false)}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
