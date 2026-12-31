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
import { Switch } from "@/components/ui/switch";
import { JsonApiClientError, jsonApiRequest } from "@/lib/jsonapi/client";
import { getTodayIsoDate } from "@/lib/therapies/coverage";
import { validateTherapyFormValues } from "./TherapyFormDialog.lib";
import type {
  TherapyFormDialogProps,
  TherapyFormErrors,
} from "./TherapyFormDialog.type";

/** Stateful form body for creating or editing a therapy plan (remounted per dialog open). */
function TherapyFormBody({
  therapy,
  onSaved,
  onClose,
}: {
  therapy: TherapyFormDialogProps["therapy"];
  onSaved: TherapyFormDialogProps["onSaved"];
  onClose: () => void;
}) {
  const t = useTranslations("Therapies");
  const isEditing = therapy !== null;

  const [name, setName] = useState(therapy?.name ?? "");
  const [description, setDescription] = useState(therapy?.description ?? "");
  const [startDate, setStartDate] = useState(
    therapy?.startDate ?? getTodayIsoDate()
  );
  const [endDate, setEndDate] = useState(therapy?.endDate ?? "");
  const [isActive, setIsActive] = useState(therapy?.isActive ?? true);
  const [errors, setErrors] = useState<TherapyFormErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  /** Validates fields and dispatches `POST` or `PATCH` to the JSON:API therapies endpoints. */
  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmitting) return;

    setSubmitError(null);
    const validation = validateTherapyFormValues({
      name,
      description,
      startDate,
      endDate,
      isActive,
    });

    if (!validation.valid || !validation.parsed) {
      setErrors(validation.errors);
      return;
    }

    setErrors({});
    setIsSubmitting(true);

    try {
      if (isEditing && therapy) {
        await jsonApiRequest(`/api/v1/therapies/${therapy.id}`, {
          method: "PATCH",
          body: {
            data: {
              type: "therapies",
              id: therapy.id,
              attributes: validation.parsed,
            },
          },
        });
      } else {
        await jsonApiRequest("/api/v1/therapies", {
          method: "POST",
          body: {
            data: {
              type: "therapies",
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
            ? t("therapyForm.editTitle")
            : t("therapyForm.createTitle")}
        </DialogTitle>
        <DialogDescription>
          {isEditing
            ? t("therapyForm.editDescription")
            : t("therapyForm.createDescription")}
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
        <Label htmlFor="therapy-name" className="gap-1">
          {t("therapyForm.name")}
          <span className="text-destructive" aria-hidden="true">
            *
          </span>
        </Label>
        <Input
          id="therapy-name"
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder={t("therapyForm.namePlaceholder")}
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

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="therapy-description">
          {t("therapyForm.description")}
        </Label>
        <textarea
          id="therapy-description"
          rows={3}
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          placeholder={t("therapyForm.descriptionPlaceholder")}
          disabled={isSubmitting}
          className="w-full min-w-0 resize-y rounded-lg border border-input bg-transparent px-2.5 py-2 text-base transition-colors outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:cursor-not-allowed disabled:bg-input/50 disabled:opacity-50 md:text-sm dark:bg-input/30 dark:disabled:bg-input/80"
        />
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="therapy-start-date" className="gap-1">
            {t("therapyForm.startDate")}
            <span className="text-destructive" aria-hidden="true">
              *
            </span>
          </Label>
          <Input
            id="therapy-start-date"
            type="date"
            value={startDate}
            onChange={(event) => setStartDate(event.target.value)}
            aria-invalid={Boolean(errors.startDate)}
            disabled={isSubmitting}
            className="h-9 tabular-nums"
            required
          />
          {errors.startDate ? (
            <p className="text-xs text-destructive">
              {t(`errors.${errors.startDate}`)}
            </p>
          ) : null}
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="therapy-end-date">{t("therapyForm.endDate")}</Label>
          <Input
            id="therapy-end-date"
            type="date"
            value={endDate}
            onChange={(event) => setEndDate(event.target.value)}
            aria-invalid={Boolean(errors.endDate)}
            disabled={isSubmitting}
            className="h-9 tabular-nums"
          />
          <p className="text-xs text-muted-foreground">
            {t("therapyForm.endDateHint")}
          </p>
          {errors.endDate ? (
            <p className="text-xs text-destructive">
              {t(`errors.${errors.endDate}`)}
            </p>
          ) : null}
        </div>
      </div>

      <div className="flex items-center justify-between gap-3 rounded-lg border border-border/80 bg-muted/40 px-3 py-2.5">
        <Label htmlFor="therapy-is-active" className="cursor-pointer">
          {t("therapyForm.isActive")}
        </Label>
        <Switch
          id="therapy-is-active"
          checked={isActive}
          onCheckedChange={(checked) => setIsActive(Boolean(checked))}
          disabled={isSubmitting}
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
              {t("therapyForm.saving")}
            </>
          ) : isEditing ? (
            t("therapyForm.editSubmit")
          ) : (
            t("therapyForm.createSubmit")
          )}
        </Button>
      </DialogFooter>
    </form>
  );
}

/** Modal dialog wrapper for creating or editing a therapy plan. */
export function TherapyFormDialog({
  open,
  onOpenChange,
  therapy,
  onSaved,
}: TherapyFormDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        {open ? (
          <TherapyFormBody
            key={therapy?.id ?? "new"}
            therapy={therapy}
            onSaved={onSaved}
            onClose={() => onOpenChange(false)}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
