import { Pencil, Plus } from "lucide-react";
import { useState } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";


import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Tabs,
  TabsContent,
} from "@/components/ui/tabs";
import {
  CenteredCell,
  InlineRow,
  LargeTableBox,
  LargeTabsBox,
} from "@/src/components/layout/LayoutPrimitives";
import type {
  Ingredient,
  LabelTemplateConfig,
  PrepTemplate,
} from "@/src/types/restaurant";

import { formatDateVn } from "./inventoryHelpers";
import { InventoryShelfLifeDialogs } from "./sub/InventoryShelfLifeDialogs";

/** Props for Shelf-Life Rules, Primary Expiry Governance & Label Designer. */
export interface InventoryShelfLifeSectionProps {
  /** Whether current user belongs to Admin/HTTT governance role. */
  readonly isAdmin: boolean;
  /** Active branch ingredients list. */
  readonly branchIngredients: readonly Ingredient[];
  /** Standardized prep batch templates. */
  readonly prepTemplates: readonly PrepTemplate[];
  /** Admin updates standard post-open hours and optional primary expiry date. */
  readonly onUpdatePostOpenHours: (
    ingId: string,
    hours: number,
    primaryExpiryDate?: string,
    storageCondition?: string,
  ) => void;
  /** Admin creates or updates a standardized prep batch template. */
  readonly onUpsertPrepTemplate: (payload: {
    /** Existing template ID when editing. */
    readonly id?: string;
    /** Standardized prep batch name. */
    readonly name: string;
    /** Source ingredient identifier (optional). */
    readonly sourceIngredientId?: string;
    /** Output batch unit. */
    readonly unit: string;
    /** Standard post-prep shelf-life hours. */
    readonly prepShelfLifeHours: number;
    /** Storage temperature/condition. */
    readonly storageCondition?: string;
  }) => void;
  /** Thermal label layout configuration governed by Admin/HTTT. */
  readonly labelTemplateConfig?: LabelTemplateConfig;
  /** Admin updates the thermal label layout configuration. */
  readonly onSaveLabelTemplateConfig?: (config: LabelTemplateConfig) => void;
}

export type ShelfLifeTimeUnit = "HOUR" | "DAY" | "MONTH";

/** Converts a duration value + unit into canonical hours. */
function toHours(val: number, unit: ShelfLifeTimeUnit): number {
  if (unit === "MONTH") return Math.round(val * 30 * 24);
  if (unit === "DAY") return Math.round(val * 24);
  return Math.round(val);
}

/** Splits canonical hours into the cleanest human-friendly (value, unit) pair. */
function fromHours(hours: number): { value: string; unit: ShelfLifeTimeUnit } {
  if (hours >= 720 && hours % 720 === 0) {
    return { value: String(hours / 720), unit: "MONTH" };
  }
  if (hours >= 48 && hours % 24 === 0) {
    return { value: String(hours / 24), unit: "DAY" };
  }
  return { value: String(hours), unit: "HOUR" };
}

/** Formats canonical hours cleanly in Vietnamese (e.g. "3 tháng", "3 ngày", "24 giờ"). */
function formatShelfLifeDuration(hours: number): string {
  if (hours >= 720 && hours % 720 === 0) return `${hours / 720} tháng`;
  if (hours >= 48 && hours % 24 === 0) return `${hours / 24} ngày`;
  return `${hours} giờ`;
}

/** Normalizes user temperature input (e.g. "-17" or "0-5") to always end with °C. */
function normalizeStorageTemp(raw: string): string {
  const cleaned = raw.trim().replace(/[°º]?\s*[cC]$/, "").trim();
  if (!cleaned) {
    return "0–5°C";
  }
  return `${cleaned}°C`;
}

/** Strips trailing °C for clean editing in the numeric/range input. */
function stripStorageTempUnit(val?: string): string {
  if (!val) {
    return "";
  }
  return val.trim().replace(/[°º]?\s*[cC]$/, "").trim();
}

/** Renders Shelf-Life Rules Governance tabs (NVL and BTP). */
export function InventoryShelfLifeSection({
  isAdmin,
  branchIngredients,
  prepTemplates,
  onUpdatePostOpenHours,
  onUpsertPrepTemplate,
}: InventoryShelfLifeSectionProps): React.JSX.Element {
  const [activeTab, setActiveTab] = useState<"nvl" | "btp">("nvl");
  const [ruleModalIng, setRuleModalIng] = useState<Ingredient | null>(null);
  const [ruleHoursInput, setRuleHoursInput] = useState<string>("48");
  const [ruleTimeUnit, setRuleTimeUnit] = useState<ShelfLifeTimeUnit>("HOUR");
  const [ruleExpiryInput, setRuleExpiryInput] = useState<string>("");
  const [ruleStorageInput, setRuleStorageInput] = useState<string>("0–5°C");
  const [ruleError, setRuleError] = useState<string>("");

  const [prepModalOpen, setPrepModalOpen] = useState<boolean>(false);
  const [editingPrepId, setEditingPrepId] = useState<string | null>(null);
  const [prepName, setPrepName] = useState<string>("");
  const [prepUnit, setPrepUnit] = useState<string>("");
  const [prepHours, setPrepHours] = useState<string>("");
  const [prepTimeUnit, setPrepTimeUnit] = useState<ShelfLifeTimeUnit>("HOUR");
  const [prepStorage, setPrepStorage] = useState<string>("");
  const [prepErrors, setPrepErrors] = useState<Map<string, string>>(
    () => new Map<string, string>(),
  );

  /** Opens Admin modal to edit post-open hours and primary expiry date. */
  function openRuleModal(ing: Ingredient): void {
    const parsed = fromHours(ing.openedShelfLifeHours ?? 48);
    setRuleModalIng(ing);
    setRuleHoursInput(parsed.value);
    setRuleTimeUnit(parsed.unit);
    setRuleExpiryInput(ing.primaryExpiryDate ?? "");
    setRuleStorageInput(stripStorageTempUnit(ing.storageCondition ?? "0–5°C"));
    setRuleError("");
  }

  /** Saves Admin post-open hours and optional primary expiry date. */
  function handleSaveRule(): void {
    if (!ruleModalIng) {
      return;
    }
    const rawNum = Number(ruleHoursInput);
    if (
      ruleHoursInput.trim().length === 0 ||
      Number.isNaN(rawNum) ||
      rawNum <= 0
    ) {
      setRuleError("Vui lòng nhập thời gian hợp lệ (> 0).");
      return;
    }
    onUpdatePostOpenHours(
      ruleModalIng.id,
      toHours(rawNum, ruleTimeUnit),
      ruleExpiryInput,
      normalizeStorageTemp(ruleStorageInput),
    );
    setRuleModalIng(null);
  }

  /** Opens Admin modal to create or edit a standardized prep batch template. */
  function openPrepModal(existing?: PrepTemplate): void {
    setEditingPrepId(existing?.id ?? null);
    setPrepName(existing?.name ?? "");
    setPrepUnit(existing?.unit ?? "PAK");
    if (existing) {
      const parsed = fromHours(existing.prepShelfLifeHours);
      setPrepHours(parsed.value);
      setPrepTimeUnit(parsed.unit);
    } else {
      setPrepHours("");
      setPrepTimeUnit("HOUR");
    }
    setPrepStorage(existing ? stripStorageTempUnit(existing.storageCondition) : "");
    setPrepErrors(new Map<string, string>());
    setPrepModalOpen(true);
  }

  /** Validates and saves Admin prep batch template. */
  function handleSavePrepTemplate(): void {
    const nextErrors = new Map<string, string>();
    if (prepName.trim().length === 0) {
      nextErrors.set("name", "Vui lòng nhập tên bán thành phẩm.");
    }
    if (prepStorage.trim().length === 0) {
      nextErrors.set("storage", "Vui lòng nhập nhiệt độ bảo quản.");
    }
    const rawNum = Number(prepHours);
    if (prepHours.trim().length === 0 || Number.isNaN(rawNum) || rawNum <= 0) {
      nextErrors.set("hours", "Vui lòng nhập thời gian chuẩn (> 0).");
    }
    if (nextErrors.size > 0) {
      setPrepErrors(nextErrors);
      return;
    }
    onUpsertPrepTemplate({
      id: editingPrepId ?? undefined,
      name: prepName,
      unit: prepUnit || "PAK",
      prepShelfLifeHours: toHours(rawNum, prepTimeUnit),
      storageCondition: normalizeStorageTemp(prepStorage),
    });
    setPrepModalOpen(false);
  }

  return (
    <>
      <LargeTabsBox>
        <Tabs
          value={activeTab}
          onValueChange={(v) => {
            if (v === "nvl" || v === "btp") setActiveTab(v);
          }}
        >
          <div className="flex justify-center">
            <div
              className={
                "flex items-center gap-1.5 rounded-full border bg-card p-1 shadow-xs"
              }
            >
              <button
                type="button"
                onClick={() => setActiveTab("nvl")}
                className={
                  "inline-flex items-center h-9 px-4 rounded-full " +
                  "text-xs sm:text-sm font-bold transition-all cursor-pointer " +
                  (activeTab === "nvl"
                    ? "bg-primary text-primary-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground")
                }
              >
                Nguyên vật liệu (NVL)
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("btp")}
                className={
                  "inline-flex items-center h-9 px-4 rounded-full " +
                  "text-xs sm:text-sm font-bold transition-all cursor-pointer " +
                  (activeTab === "btp"
                    ? "bg-primary text-primary-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground")
                }
              >
                Bán thành phẩm (BTP)
              </button>
            </div>
          </div>

          <TabsContent value="nvl">
            <Card>
              <CardHeader>
                <CardTitle>
                  HSD gốc (NCC) &amp; Quy chuẩn sau khui (NVL)
                </CardTitle>
              </CardHeader>
              <CardContent>
                <LargeTableBox>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Nguyên vật liệu</TableHead>
                        <TableHead>HSD gốc NCC</TableHead>
                        <TableHead>
                          <CenteredCell>Chuẩn sau khui</CenteredCell>
                        </TableHead>
                        <TableHead>
                          <CenteredCell>Nhiệt độ bảo quản</CenteredCell>
                        </TableHead>
                        {isAdmin ? (
                          <TableHead>
                            <CenteredCell>Thao tác</CenteredCell>
                          </TableHead>
                        ) : null}
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {branchIngredients.map((ing) => (
                        <TableRow key={ing.id}>
                          <TableCell>
                            <strong>{ing.name}</strong>
                          </TableCell>
                          <TableCell>
                            {ing.primaryExpiryDate
                              ? formatDateVn(ing.primaryExpiryDate)
                              : "Chưa cập nhật"}
                          </TableCell>
                          <TableCell>
                            <CenteredCell>
                              <Badge variant="outline">
                                {formatShelfLifeDuration(
                                  ing.openedShelfLifeHours ?? 48,
                                )}
                              </Badge>
                            </CenteredCell>
                          </TableCell>
                          <TableCell>
                            <CenteredCell>
                              {ing.storageCondition || "0–5°C"}
                            </CenteredCell>
                          </TableCell>
                          {isAdmin ? (
                            <TableCell>
                              <CenteredCell>
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => openRuleModal(ing)}
                                >
                                  Chỉnh chuẩn
                                </Button>
                              </CenteredCell>
                            </TableCell>
                          ) : null}
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </LargeTableBox>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="btp">
            <Card>
              <CardHeader>
                <InlineRow justify="between">
                  <CardTitle>Quy chuẩn Bán thành phẩm (BTP)</CardTitle>
                  {isAdmin ? (
                    <Button variant="outline" onClick={() => openPrepModal()}>
                      <Plus />
                      Thêm chuẩn BTP
                    </Button>
                  ) : null}
                </InlineRow>
              </CardHeader>
              <CardContent>
                <LargeTableBox>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Bán thành phẩm</TableHead>
                        <TableHead>
                          <CenteredCell>HSD chuẩn sau sơ chế</CenteredCell>
                        </TableHead>
                        <TableHead>
                          <CenteredCell>Nhiệt độ bảo quản</CenteredCell>
                        </TableHead>
                        {isAdmin ? (
                          <TableHead>
                            <CenteredCell>Thao tác</CenteredCell>
                          </TableHead>
                        ) : null}
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {prepTemplates.map((tpl) => (
                        <TableRow key={tpl.id}>
                          <TableCell>
                            <strong>{tpl.name}</strong>
                          </TableCell>
                          <TableCell>
                            <CenteredCell>
                              <Badge variant="secondary">
                                {formatShelfLifeDuration(
                                  tpl.prepShelfLifeHours,
                                )}
                              </Badge>
                            </CenteredCell>
                          </TableCell>
                          <TableCell>
                            <CenteredCell>
                              {tpl.storageCondition || "0–5°C"}
                            </CenteredCell>
                          </TableCell>
                          {isAdmin ? (
                            <TableCell>
                              <CenteredCell>
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => openPrepModal(tpl)}
                                >
                                  <Pencil />
                                  Chỉnh chuẩn
                                </Button>
                              </CenteredCell>
                            </TableCell>
                          ) : null}
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </LargeTableBox>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </LargeTabsBox>

      <InventoryShelfLifeDialogs
        ruleModalIng={ruleModalIng}
        onCloseRuleModal={() => setRuleModalIng(null)}
        ruleExpiryInput={ruleExpiryInput}
        onRuleExpiryChange={setRuleExpiryInput}
        ruleHoursInput={ruleHoursInput}
        onRuleHoursChange={(val) => {
          setRuleHoursInput(val);
          setRuleError("");
        }}
        ruleTimeUnit={ruleTimeUnit}
        onRuleTimeUnitChange={setRuleTimeUnit}
        ruleStorageInput={ruleStorageInput}
        onRuleStorageChange={setRuleStorageInput}
        ruleError={ruleError}
        onSaveRule={handleSaveRule}
        prepModalOpen={prepModalOpen}
        onPrepModalOpenChange={setPrepModalOpen}
        prepEditingId={editingPrepId ?? undefined}
        prepName={prepName}
        onPrepNameChange={(val) => {
          setPrepName(val);
          setPrepErrors((p) => { const n = new Map(p); n.delete("name"); return n; });
        }}
        prepHours={prepHours}
        onPrepHoursChange={(val) => {
          setPrepHours(val);
          setPrepErrors((p) => { const n = new Map(p); n.delete("hours"); return n; });
        }}
        prepTimeUnit={prepTimeUnit}
        onPrepTimeUnitChange={setPrepTimeUnit}
        prepStorage={prepStorage}
        onPrepStorageChange={(val) => {
          setPrepStorage(val);
          setPrepErrors((p) => { const n = new Map(p); n.delete("storage"); return n; });
        }}
        prepErrors={prepErrors}
        onSavePrepTemplate={handleSavePrepTemplate}
      />
    </>
  );
}