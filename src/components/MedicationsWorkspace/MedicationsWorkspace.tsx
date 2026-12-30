"use client";

import { useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import {
  AlertCircle,
  AlertTriangle,
  Package,
  Pill,
  Plus,
  RefreshCw,
  Search,
} from "lucide-react";
import { MedicationBoxDialog } from "@/components/MedicationBoxDialog/MedicationBoxDialog";
import { MedicationCard } from "@/components/MedicationCard/MedicationCard";
import { MedicationFormDialog } from "@/components/MedicationFormDialog/MedicationFormDialog";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { jsonApiRequest } from "@/lib/jsonapi/client";
import type { JsonApiDocument } from "@/lib/jsonapi/types";
import { deserializeMedicationsDocument } from "@/lib/medications/serializer";
import type {
  MedicationBoxResource,
  MedicationBoxView,
  MedicationResource,
  MedicationWithBoxes,
} from "@/lib/medications/types";
import {
  computeWorkspaceStats,
  filterMedications,
} from "./MedicationsWorkspace.lib";
import type { MedicationsWorkspaceProps } from "./MedicationsWorkspace.type";
import "./MedicationsWorkspace.style.css";

/** Client workspace coordinating medication search, stats, JSON:API mutations, and CRUD dialogs. */
export function MedicationsWorkspace({
  initialMedications,
}: MedicationsWorkspaceProps) {
  const t = useTranslations("Medications");

  const [medications, setMedications] =
    useState<MedicationWithBoxes[]>(initialMedications);
  const [searchQuery, setSearchQuery] = useState("");
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const [medDialogOpen, setMedDialogOpen] = useState(false);
  const [editingMedication, setEditingMedication] =
    useState<MedicationWithBoxes | null>(null);

  const [boxDialogOpen, setBoxDialogOpen] = useState(false);
  const [boxMedication, setBoxMedication] =
    useState<MedicationWithBoxes | null>(null);
  const [editingBox, setEditingBox] = useState<MedicationBoxView | null>(null);

  const stats = useMemo(
    () => computeWorkspaceStats(medications),
    [medications]
  );

  const filteredMedications = useMemo(
    () => filterMedications(medications, searchQuery),
    [medications, searchQuery]
  );

  /** Reloads medications and included boxes from `/api/v1/medications?include=boxes`. */
  async function refreshMedications() {
    setIsRefreshing(true);
    setActionError(null);
    try {
      const doc = await jsonApiRequest<
        JsonApiDocument<MedicationResource[], MedicationBoxResource>
      >("/api/v1/medications?include=boxes");
      setMedications(deserializeMedicationsDocument(doc));
    } catch {
      setActionError(t("errors.loadFailed"));
    } finally {
      setIsRefreshing(false);
    }
  }

  /** Opens the medication dialog in creation mode. */
  function handleOpenCreateMedication() {
    setEditingMedication(null);
    setMedDialogOpen(true);
  }

  /** Opens the medication dialog prefilled for editing an existing medication. */
  function handleOpenEditMedication(medication: MedicationWithBoxes) {
    setEditingMedication(medication);
    setMedDialogOpen(true);
  }

  /** Opens the box dialog in creation mode for the selected medication. */
  function handleOpenAddBox(medication: MedicationWithBoxes) {
    setBoxMedication(medication);
    setEditingBox(null);
    setBoxDialogOpen(true);
  }

  /** Opens the box dialog prefilled for editing an existing box. */
  function handleOpenEditBox(
    medication: MedicationWithBoxes,
    box: MedicationBoxView
  ) {
    setBoxMedication(medication);
    setEditingBox(box);
    setBoxDialogOpen(true);
  }

  /** Deletes a medication via JSON:API and refreshes workspace state. */
  async function handleDeleteMedication(medicationId: string) {
    setActionError(null);
    try {
      await jsonApiRequest(`/api/v1/medications/${medicationId}`, {
        method: "DELETE",
      });
      await refreshMedications();
    } catch {
      setActionError(t("errors.deleteFailed"));
    }
  }

  /** Deletes a medication box via JSON:API and refreshes workspace state. */
  async function handleDeleteBox(boxId: string) {
    setActionError(null);
    try {
      await jsonApiRequest(`/api/v1/medication-boxes/${boxId}`, {
        method: "DELETE",
      });
      await refreshMedications();
    } catch {
      setActionError(t("errors.deleteFailed"));
    }
  }

  /** Clamps and persists a quick unit adjustment (`delta`) for a box via `PATCH`. */
  async function handleAdjustBoxUnits(box: MedicationBoxView, delta: number) {
    const nextUnits = Math.max(
      0,
      Math.min(box.initialUnits, Number((box.remainingUnits + delta).toFixed(2)))
    );
    if (nextUnits === box.remainingUnits) return;

    setActionError(null);
    try {
      await jsonApiRequest(`/api/v1/medication-boxes/${box.id}`, {
        method: "PATCH",
        body: {
          data: {
            type: "medication-boxes",
            id: box.id,
            attributes: {
              remainingUnits: nextUnits,
            },
          },
        },
      });
      await refreshMedications();
    } catch {
      setActionError(t("errors.saveFailed"));
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <section className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
            {t("title")}
          </h1>
          <p className="text-sm text-muted-foreground sm:text-base">
            {t("subtitle")}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={isRefreshing}
            onClick={refreshMedications}
            aria-label={t("refresh")}
          >
            <RefreshCw
              className={isRefreshing ? "size-4 animate-spin" : "size-4"}
              aria-hidden="true"
            />
            <span className="hidden sm:inline">{t("refresh")}</span>
          </Button>
          <Button type="button" size="sm" onClick={handleOpenCreateMedication}>
            <Plus className="size-4" aria-hidden="true" />
            {t("addMedication")}
          </Button>
        </div>
      </section>

      <section className="grid grid-cols-3 gap-3 sm:gap-4">
        <Card size="sm">
          <CardHeader className="gap-1">
            <CardDescription className="flex items-center gap-1.5 text-xs">
              <Pill className="size-3.5 text-primary" aria-hidden="true" />
              {t("stats.medications")}
            </CardDescription>
            <CardTitle className="text-2xl font-semibold tabular-nums">
              {stats.totalMedications}
            </CardTitle>
          </CardHeader>
        </Card>

        <Card size="sm">
          <CardHeader className="gap-1">
            <CardDescription className="flex items-center gap-1.5 text-xs">
              <Package className="size-3.5 text-success" aria-hidden="true" />
              {t("stats.activeBoxes")}
            </CardDescription>
            <CardTitle className="text-2xl font-semibold tabular-nums">
              {stats.activeBoxes}
            </CardTitle>
          </CardHeader>
        </Card>

        <Card size="sm">
          <CardHeader className="gap-1">
            <CardDescription className="flex items-center gap-1.5 text-xs">
              <AlertTriangle
                className="size-3.5 text-warning"
                aria-hidden="true"
              />
              {t("stats.expiringSoon")}
            </CardDescription>
            <CardTitle className="text-2xl font-semibold tabular-nums">
              {stats.expiringOrExpiredBoxes}
            </CardTitle>
          </CardHeader>
        </Card>
      </section>

      {actionError ? (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-lg bg-destructive-subtle px-3 py-2.5 text-sm text-destructive-subtle-foreground"
        >
          <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <span>{actionError}</span>
        </div>
      ) : null}

      {medications.length > 0 ? (
        <div className="relative">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            type="search"
            value={searchQuery}
            onChange={(event) => setSearchQuery(event.target.value)}
            placeholder={t("searchPlaceholder")}
            className="h-10 pl-9"
          />
        </div>
      ) : null}

      {medications.length === 0 ? (
        <Card className="border-dashed">
          <CardHeader className="items-center py-10 text-center">
            <span className="mb-2 flex size-12 items-center justify-center rounded-2xl bg-secondary text-secondary-foreground">
              <Pill className="size-6" aria-hidden="true" />
            </span>
            <CardTitle className="text-lg">{t("empty.title")}</CardTitle>
            <CardDescription className="max-w-md">
              {t("empty.description")}
            </CardDescription>
            <Button
              type="button"
              className="mt-4"
              onClick={handleOpenCreateMedication}
            >
              <Plus className="size-4" aria-hidden="true" />
              {t("empty.action")}
            </Button>
          </CardHeader>
        </Card>
      ) : filteredMedications.length === 0 ? (
        <Card className="border-dashed">
          <CardHeader className="items-center py-8 text-center">
            <CardTitle className="text-base">{t("noResults.title")}</CardTitle>
            <CardDescription>{t("noResults.description")}</CardDescription>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="mt-3"
              onClick={() => setSearchQuery("")}
            >
              {t("noResults.clear")}
            </Button>
          </CardHeader>
        </Card>
      ) : (
        <section className="medications-workspace__grid">
          {filteredMedications.map((medication) => (
            <MedicationCard
              key={medication.id}
              medication={medication}
              onEditMedication={handleOpenEditMedication}
              onDeleteMedication={handleDeleteMedication}
              onAddBox={handleOpenAddBox}
              onEditBox={handleOpenEditBox}
              onDeleteBox={handleDeleteBox}
              onAdjustBoxUnits={handleAdjustBoxUnits}
            />
          ))}
        </section>
      )}

      <MedicationFormDialog
        open={medDialogOpen}
        onOpenChange={setMedDialogOpen}
        medication={editingMedication}
        onSaved={refreshMedications}
      />

      <MedicationBoxDialog
        open={boxDialogOpen}
        onOpenChange={setBoxDialogOpen}
        medication={boxMedication}
        box={editingBox}
        onSaved={refreshMedications}
      />
    </div>
  );
}
