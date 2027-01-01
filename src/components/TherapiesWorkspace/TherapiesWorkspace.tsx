"use client";

import { useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import {
  Activity,
  AlertCircle,
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  ClipboardList,
  Plus,
  RefreshCw,
  Search,
} from "lucide-react";
import { formatDoseAmount } from "@/components/TherapyCard/TherapyCard.lib";
import { TherapyCard } from "@/components/TherapyCard/TherapyCard";
import { TherapyFormDialog } from "@/components/TherapyFormDialog/TherapyFormDialog";
import { TherapyItemDialog } from "@/components/TherapyItemDialog/TherapyItemDialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { jsonApiRequest } from "@/lib/jsonapi/client";
import type { JsonApiDocument } from "@/lib/jsonapi/types";
import { formatMedicationDisplayName } from "@/lib/medications/format";
import type { MedicationWithBoxes } from "@/lib/medications/types";
import { computeMedicationCoverage } from "@/lib/therapies/coverage";
import { deserializeTherapiesDocument } from "@/lib/therapies/serializer";
import type {
  CoverageStatus,
  TherapyIncludedResource,
  TherapyItemView,
  TherapyResource,
  TherapyWithItems,
} from "@/lib/therapies/types";
import { cn } from "@/lib/utils";
import {
  computeTherapyWorkspaceStats,
  filterTherapies,
  getCoverageBarPercent,
} from "./TherapiesWorkspace.lib";
import type { TherapiesWorkspaceProps } from "./TherapiesWorkspace.type";
import "./TherapiesWorkspace.style.css";

const COVERAGE_BADGE_CLASSES: Record<CoverageStatus, string> = {
  healthy: "bg-success-subtle text-success-subtle-foreground",
  reorderSoon: "bg-warning-subtle text-warning-subtle-foreground",
  outOfStock: "bg-destructive-subtle text-destructive-subtle-foreground",
};

const COVERAGE_BAR_CLASSES: Record<CoverageStatus, string> = {
  healthy: "bg-success",
  reorderSoon: "bg-warning",
  outOfStock: "bg-destructive",
};

/** Client workspace coordinating therapy search, autonomy coverage, JSON:API mutations, and CRUD dialogs. */
export function TherapiesWorkspace({
  initialTherapies,
  initialMedications,
  defaultReorderLeadDays: initialDefaultReorderLeadDays,
}: TherapiesWorkspaceProps) {
  const t = useTranslations("Therapies");
  const tMed = useTranslations("Medications");

  const [therapies, setTherapies] =
    useState<TherapyWithItems[]>(initialTherapies);
  const [medications, setMedications] =
    useState<MedicationWithBoxes[]>(initialMedications);
  const [defaultReorderLeadDays, setDefaultReorderLeadDays] = useState(
    initialDefaultReorderLeadDays
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const [therapyDialogOpen, setTherapyDialogOpen] = useState(false);
  const [editingTherapy, setEditingTherapy] =
    useState<TherapyWithItems | null>(null);

  const [itemDialogOpen, setItemDialogOpen] = useState(false);
  const [itemTherapy, setItemTherapy] = useState<TherapyWithItems | null>(null);
  const [editingItem, setEditingItem] = useState<TherapyItemView | null>(null);

  const medicationsById = useMemo(
    () => new Map(medications.map((med) => [med.id, med])),
    [medications]
  );

  const coverage = useMemo(
    () =>
      computeMedicationCoverage(
        therapies,
        medications,
        defaultReorderLeadDays
      ),
    [therapies, medications, defaultReorderLeadDays]
  );

  const stats = useMemo(
    () => computeTherapyWorkspaceStats(therapies, coverage),
    [therapies, coverage]
  );

  const filteredTherapies = useMemo(
    () => filterTherapies(therapies, medicationsById, searchQuery),
    [therapies, medicationsById, searchQuery]
  );

  /** Reloads therapies, items, medications, and boxes from `/api/v1/therapies?include=items,medications,boxes`. */
  async function refreshTherapies() {
    setIsRefreshing(true);
    setActionError(null);
    try {
      const doc = await jsonApiRequest<
        JsonApiDocument<
          TherapyResource[],
          TherapyIncludedResource,
          { total?: number; defaultReorderLeadDays?: number }
        >
      >("/api/v1/therapies?include=items,medications,boxes");
      const data = deserializeTherapiesDocument(doc);
      setTherapies(data.therapies);
      setMedications(data.medications);
      setDefaultReorderLeadDays(data.defaultReorderLeadDays);
    } catch {
      setActionError(t("errors.loadFailed"));
    } finally {
      setIsRefreshing(false);
    }
  }

  /** Opens the therapy dialog in creation mode. */
  function handleOpenCreateTherapy() {
    setEditingTherapy(null);
    setTherapyDialogOpen(true);
  }

  /** Opens the therapy dialog prefilled for editing an existing therapy. */
  function handleOpenEditTherapy(therapy: TherapyWithItems) {
    setEditingTherapy(therapy);
    setTherapyDialogOpen(true);
  }

  /** Opens the dose item dialog in creation mode for the selected therapy. */
  function handleOpenAddItem(therapy: TherapyWithItems) {
    setItemTherapy(therapy);
    setEditingItem(null);
    setItemDialogOpen(true);
  }

  /** Opens the dose item dialog prefilled for editing an existing dose. */
  function handleOpenEditItem(
    therapy: TherapyWithItems,
    item: TherapyItemView
  ) {
    setItemTherapy(therapy);
    setEditingItem(item);
    setItemDialogOpen(true);
  }

  /** Updates a therapy's active flag via JSON:API `PATCH`. */
  async function handleToggleTherapyActive(
    therapy: TherapyWithItems,
    nextActive: boolean
  ) {
    setActionError(null);
    try {
      await jsonApiRequest(`/api/v1/therapies/${therapy.id}`, {
        method: "PATCH",
        body: {
          data: {
            type: "therapies",
            id: therapy.id,
            attributes: { isActive: nextActive },
          },
        },
      });
      await refreshTherapies();
    } catch {
      setActionError(t("errors.saveFailed"));
    }
  }

  /** Deletes a therapy via JSON:API `DELETE` and refreshes state. */
  async function handleDeleteTherapy(therapyId: string) {
    setActionError(null);
    try {
      await jsonApiRequest(`/api/v1/therapies/${therapyId}`, {
        method: "DELETE",
      });
      await refreshTherapies();
    } catch {
      setActionError(t("errors.deleteFailed"));
    }
  }

  /** Updates a dose item's active flag via JSON:API `PATCH`. */
  async function handleToggleItemActive(
    item: TherapyItemView,
    nextActive: boolean
  ) {
    setActionError(null);
    try {
      await jsonApiRequest(`/api/v1/therapy-items/${item.id}`, {
        method: "PATCH",
        body: {
          data: {
            type: "therapy-items",
            id: item.id,
            attributes: { isActive: nextActive },
          },
        },
      });
      await refreshTherapies();
    } catch {
      setActionError(t("errors.saveFailed"));
    }
  }

  /** Deletes a dose item via JSON:API `DELETE` and refreshes state. */
  async function handleDeleteItem(itemId: string) {
    setActionError(null);
    try {
      await jsonApiRequest(`/api/v1/therapy-items/${itemId}`, {
        method: "DELETE",
      });
      await refreshTherapies();
    } catch {
      setActionError(t("errors.deleteFailed"));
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
            onClick={refreshTherapies}
            aria-label={t("refresh")}
          >
            <RefreshCw
              className={isRefreshing ? "size-4 animate-spin" : "size-4"}
              aria-hidden="true"
            />
            <span className="hidden sm:inline">{t("refresh")}</span>
          </Button>
          <Button type="button" size="sm" onClick={handleOpenCreateTherapy}>
            <Plus className="size-4" aria-hidden="true" />
            {t("addTherapy")}
          </Button>
        </div>
      </section>

      <section className="grid grid-cols-3 gap-3 sm:gap-4">
        <Card size="sm">
          <CardHeader className="gap-1">
            <CardDescription className="flex items-center gap-1.5 text-xs">
              <ClipboardList className="size-3.5 text-primary" aria-hidden="true" />
              {t("stats.activeTherapies")}
            </CardDescription>
            <CardTitle className="text-2xl font-semibold tabular-nums">
              {stats.activeTherapies}
            </CardTitle>
          </CardHeader>
        </Card>

        <Card size="sm">
          <CardHeader className="gap-1">
            <CardDescription className="flex items-center gap-1.5 text-xs">
              <CalendarClock className="size-3.5 text-success" aria-hidden="true" />
              {t("stats.scheduledDoses")}
            </CardDescription>
            <CardTitle className="text-2xl font-semibold tabular-nums">
              {stats.scheduledDoses}
            </CardTitle>
          </CardHeader>
        </Card>

        <Card size="sm">
          <CardHeader className="gap-1">
            <CardDescription className="flex items-center gap-1.5 text-xs">
              <AlertTriangle className="size-3.5 text-warning" aria-hidden="true" />
              {t("stats.reorderAlerts")}
            </CardDescription>
            <CardTitle className="text-2xl font-semibold tabular-nums">
              {stats.reorderAlerts}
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

      <Card>
        <CardHeader className="gap-1">
          <CardTitle className="flex items-center gap-2 text-base font-semibold">
            <Activity className="size-4 text-primary" aria-hidden="true" />
            {t("coverage.title")}
          </CardTitle>
          <CardDescription>{t("coverage.subtitle")}</CardDescription>
        </CardHeader>
        <CardContent>
          {coverage.length === 0 ? (
            <p className="rounded-lg border border-dashed border-border px-3 py-4 text-center text-xs text-muted-foreground">
              {t("coverage.noActiveUsage")}
            </p>
          ) : (
            <div className="therapies-workspace__coverage-grid">
              {coverage.map((entry) => {
                const unitLabel = tMed(
                  `units.${entry.unitType}`
                ).toLowerCase();
                const barWidth = getCoverageBarPercent(entry);

                return (
                  <div
                    key={entry.medicationId}
                    className="flex flex-col gap-2 rounded-lg border border-border/80 bg-background/60 p-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-foreground">
                          {formatMedicationDisplayName(
                            entry.medicationName,
                            entry.dosage,
                            entry.dosageUnit
                          )}
                        </p>
                      </div>
                      <Badge
                        variant="ghost"
                        className={cn(
                          "shrink-0 gap-1 border-transparent",
                          COVERAGE_BADGE_CLASSES[entry.status]
                        )}
                      >
                        {entry.status === "healthy" ? (
                          <CheckCircle2 className="size-3" aria-hidden="true" />
                        ) : (
                          <AlertTriangle className="size-3" aria-hidden="true" />
                        )}
                        {entry.status === "outOfStock"
                          ? t("coverage.outOfStock")
                          : entry.daysRemaining !== null
                            ? t("coverage.daysRemaining", {
                                days: entry.daysRemaining,
                              })
                            : t("coverage.healthy")}
                      </Badge>
                    </div>

                    <div className="therapies-workspace__coverage-track">
                      <div
                        className={cn(
                          "therapies-workspace__coverage-fill",
                          COVERAGE_BAR_CLASSES[entry.status]
                        )}
                        style={{ width: `${barWidth}%` }}
                      />
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 text-[11px] text-muted-foreground tabular-nums">
                      <span>
                        {t("coverage.unitsLeft", {
                          count: `${formatDoseAmount(entry.usableRemainingUnits)} ${unitLabel}`,
                        })}
                      </span>
                      <span>
                        {t("coverage.weeklyUsage", {
                          count: `${formatDoseAmount(entry.weeklyUsage)} ${unitLabel}`,
                        })}{" "}
                        ·{" "}
                        {t("coverage.alertThreshold", {
                          days: entry.reorderLeadDays,
                        })}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {therapies.length > 0 ? (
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

      {therapies.length === 0 ? (
        <Card className="border-dashed">
          <CardHeader className="items-center justify-items-center py-10 text-center">
            <span className="mb-2 flex size-12 items-center justify-center rounded-2xl bg-secondary text-secondary-foreground">
              <ClipboardList className="size-6" aria-hidden="true" />
            </span>
            <CardTitle className="text-lg">{t("empty.title")}</CardTitle>
            <CardDescription className="max-w-md">
              {t("empty.description")}
            </CardDescription>
            <Button
              type="button"
              className="mt-4"
              onClick={handleOpenCreateTherapy}
            >
              <Plus className="size-4" aria-hidden="true" />
              {t("empty.action")}
            </Button>
          </CardHeader>
        </Card>
      ) : filteredTherapies.length === 0 ? (
        <Card className="border-dashed">
          <CardHeader className="items-center justify-items-center py-8 text-center">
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
        <section className="therapies-workspace__grid">
          {filteredTherapies.map((therapy) => (
            <TherapyCard
              key={therapy.id}
              therapy={therapy}
              medicationsById={medicationsById}
              onToggleTherapyActive={handleToggleTherapyActive}
              onEditTherapy={handleOpenEditTherapy}
              onDeleteTherapy={handleDeleteTherapy}
              onAddItem={handleOpenAddItem}
              onEditItem={handleOpenEditItem}
              onToggleItemActive={handleToggleItemActive}
              onDeleteItem={handleDeleteItem}
            />
          ))}
        </section>
      )}

      <TherapyFormDialog
        open={therapyDialogOpen}
        onOpenChange={setTherapyDialogOpen}
        therapy={editingTherapy}
        onSaved={refreshTherapies}
      />

      <TherapyItemDialog
        open={itemDialogOpen}
        onOpenChange={setItemDialogOpen}
        therapy={itemTherapy}
        item={editingItem}
        medications={medications}
        onSaved={refreshTherapies}
      />
    </div>
  );
}
