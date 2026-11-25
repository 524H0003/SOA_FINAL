import { Pencil, Plus, ShieldAlert } from "lucide-react";
import { useState } from "react";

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
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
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
  CenteredFormDialog,
  FormFieldError,
  FormTwoColGrid,
  FullWidthSelectBox,
  InlineRow,
  LargeTableBox,
  LargeTabsBox,
  Stack,
} from "@/src/components/layout/LayoutPrimitives";
import type {
  Ingredient,
  LabelTemplateConfig,
  PrepTemplate,
} from "@/src/types/restaurant";

import { formatDateVn } from "./inventoryHelpers";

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
  ) => void;
  /** Admin creates or updates a standardized prep batch template. */
  readonly onUpsertPrepTemplate: (payload: {
    /** Existing template ID when editing. */
    readonly id?: string;
    /** Standardized prep batch name. */
    readonly name: string;
    /** Source ingredient identifier. */
    readonly sourceIngredientId: string;
    /** Output batch unit. */
    readonly unit: string;
    /** Standard post-prep shelf-life hours. */
    readonly prepShelfLifeHours: number;
  }) => void;
  /** Thermal label layout configuration governed by Admin/HTTT. */
  readonly labelTemplateConfig?: LabelTemplateConfig;
  /** Admin updates the thermal label layout configuration. */
  readonly onSaveLabelTemplateConfig?: (config: LabelTemplateConfig) => void;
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
  const [ruleExpiryInput, setRuleExpiryInput] = useState<string>("");
  const [ruleError, setRuleError] = useState<string>("");

  const [prepModalOpen, setPrepModalOpen] = useState<boolean>(false);
  const [editingPrepId, setEditingPrepId] = useState<string | null>(null);
  const [prepName, setPrepName] = useState<string>("");
  const [prepSourceId, setPrepSourceId] = useState<string>("");
  const [prepUnit, setPrepUnit] = useState<string>("Khay");
  const [prepHours, setPrepHours] = useState<string>("24");
  const [prepErrors, setPrepErrors] = useState<Map<string, string>>(
    () => new Map<string, string>(),
  );

  /** Opens Admin modal to edit post-open hours and primary expiry date. */
  function openRuleModal(ing: Ingredient): void {
    setRuleModalIng(ing);
    setRuleHoursInput(String(ing.openedShelfLifeHours ?? 48));
    setRuleExpiryInput(ing.primaryExpiryDate ?? "");
    setRuleError("");
  }

  /** Saves Admin post-open hours and optional primary expiry date. */
  function handleSaveRule(): void {
    if (!ruleModalIng) {
      return;
    }
    const hrs = Number(ruleHoursInput);
    if (ruleHoursInput.trim().length === 0 || Number.isNaN(hrs) || hrs <= 0) {
      setRuleError("Vui lòng nhập số giờ hợp lệ (> 0).");
      return;
    }
    onUpdatePostOpenHours(ruleModalIng.id, hrs, ruleExpiryInput);
    setRuleModalIng(null);
  }

  /** Opens Admin modal to create or edit a standardized prep batch template. */
  function openPrepModal(existing?: PrepTemplate): void {
    setEditingPrepId(existing?.id ?? null);
    setPrepName(existing?.name ?? "");
    setPrepSourceId(
      existing?.sourceIngredientId ?? branchIngredients[0]?.id ?? "",
    );
    setPrepUnit(existing?.unit ?? "Khay");
    setPrepHours(String(existing?.prepShelfLifeHours ?? 24));
    setPrepErrors(new Map<string, string>());
    setPrepModalOpen(true);
  }

  /** Validates and saves Admin prep batch template. */
  function handleSavePrepTemplate(): void {
    const nextErrors = new Map<string, string>();
    if (prepName.trim().length === 0) {
      nextErrors.set("name", "Vui lòng nhập tên bán thành phẩm.");
    }
    if (!prepSourceId) {
      nextErrors.set("sourceId", "Vui lòng chọn nguyên liệu gốc.");
    }
    const hrs = Number(prepHours);
    if (prepHours.trim().length === 0 || Number.isNaN(hrs) || hrs <= 0) {
      nextErrors.set("hours", "Vui lòng nhập số giờ chuẩn (> 0).");
    }
    if (nextErrors.size > 0) {
      setPrepErrors(nextErrors);
      return;
    }
    onUpsertPrepTemplate({
      id: editingPrepId ?? undefined,
      name: prepName,
      sourceIngredientId: prepSourceId,
      unit: prepUnit,
      prepShelfLifeHours: hrs,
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
                <InlineRow justify="between">
                  <Stack gap="xs">
                    <CardTitle>
                      HSD gốc (NCC) &amp; Quy chuẩn sau khui (NVL)
                    </CardTitle>
                    <CardDescription>
                      HSD gốc nhập từ bao bì NCC khi nhận hàng PO. Chuẩn giờ
                      sau khui do bộ phận HTTT (Admin) ban hành.
                    </CardDescription>
                  </Stack>
                  {!isAdmin ? (
                    <Badge variant="secondary">
                      <ShieldAlert />
                      Thông số chuẩn do HTTT khóa
                    </Badge>
                  ) : null}
                </InlineRow>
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
                        {isAdmin ? (
                          <TableHead>
                            <CenteredCell>Cấu hình HTTT</CenteredCell>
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
                                {ing.openedShelfLifeHours ?? 48} giờ
                              </Badge>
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
                  <Stack gap="xs">
                    <CardTitle>Quy chuẩn Bán thành phẩm (BTP)</CardTitle>
                    <CardDescription>
                      Danh sách bán thành phẩm sơ chế tại bếp và hạn sử dụng
                      chuẩn do bộ phận HTTT (Admin) ban hành.
                    </CardDescription>
                  </Stack>
                  {isAdmin ? (
                    <Button variant="outline" onClick={() => openPrepModal()}>
                      <Plus />
                      Thêm chuẩn BTP
                    </Button>
                  ) : (
                    <Badge variant="secondary">
                      <ShieldAlert />
                      Thông số chuẩn do HTTT khóa
                    </Badge>
                  )}
                </InlineRow>
              </CardHeader>
              <CardContent>
                <LargeTableBox>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Bán thành phẩm chuẩn (BTP)</TableHead>
                        <TableHead>NVL gốc cấu thành</TableHead>
                        <TableHead>
                          <CenteredCell>Đơn vị</CenteredCell>
                        </TableHead>
                        <TableHead>
                          <CenteredCell>HSD chuẩn sau sơ chế</CenteredCell>
                        </TableHead>
                        {isAdmin ? (
                          <TableHead>
                            <CenteredCell>Cấu hình HTTT</CenteredCell>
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
                          <TableCell>{tpl.sourceIngredientName}</TableCell>
                          <TableCell>
                            <CenteredCell>{tpl.unit}</CenteredCell>
                          </TableCell>
                          <TableCell>
                            <CenteredCell>
                              <Badge variant="secondary">
                                {tpl.prepShelfLifeHours} giờ
                              </Badge>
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
                                  Sửa chuẩn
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

      <CenteredFormDialog
        open={ruleModalIng !== null}
        onOpenChange={(open) => {
          if (!open) {
            setRuleModalIng(null);
          }
        }}
        title={`Quy chuẩn & HSD gốc — ${ruleModalIng?.name ?? ""}`}
        description="Quy định ATTP do HTTT ban hành và hiệu chỉnh HSD gốc NCC khi cần."
        footer={<Button onClick={handleSaveRule}>Lưu cấu hình</Button>}
      >
        <Stack gap="md">
          <Stack gap="xs">
            <Label htmlFor="rule-primary-expiry">HSD gốc bao bì NCC</Label>
            <Input
              id="rule-primary-expiry"
              type="date"
              value={ruleExpiryInput}
              onChange={(e) => setRuleExpiryInput(e.target.value)}
            />
          </Stack>
          <Stack gap="xs">
            <Label htmlFor="rule-hours">Số giờ sử dụng sau khi khui bao bì</Label>
            <Input
              id="rule-hours"
              type="number"
              min="1"
              aria-invalid={ruleError.length > 0}
              value={ruleHoursInput}
              onChange={(e) => {
                setRuleHoursInput(e.target.value);
                setRuleError("");
              }}
            />
            <FormFieldError message={ruleError || undefined} />
          </Stack>
        </Stack>
      </CenteredFormDialog>

      <CenteredFormDialog
        open={prepModalOpen}
        onOpenChange={setPrepModalOpen}
        title={
          editingPrepId
            ? "Cập nhật chuẩn Bán thành phẩm (BTP)"
            : "Ban hành chuẩn Bán thành phẩm (BTP)"
        }
        description="Thiết lập công thức sơ chế sẵn & hạn dùng tối đa cho Bếp."
        footer={
          <Button onClick={handleSavePrepTemplate}>Lưu chuẩn BTP</Button>
        }
      >
        <Stack gap="md">
          <Stack gap="xs">
            <Label htmlFor="prep-name">Tên bán thành phẩm</Label>
            <Input
              id="prep-name"
              placeholder="Nhập tên mẻ sơ chế..."
              aria-invalid={prepErrors.has("name")}
              value={prepName}
              onChange={(e) => {
                setPrepName(e.target.value);
                setPrepErrors((p) => {
                  const n = new Map(p);
                  n.delete("name");
                  return n;
                });
              }}
            />
            <FormFieldError message={prepErrors.get("name")} />
          </Stack>
          <Stack gap="xs">
            <Label>Nguyên liệu gốc cấu thành</Label>
            <FullWidthSelectBox>
              <Select
                value={prepSourceId}
                onValueChange={(val) => {
                  if (val !== null) {
                    setPrepSourceId(val);
                  }
                }}
              >
                <SelectTrigger aria-invalid={prepErrors.has("sourceId")}>
                  <SelectValue>
                    {branchIngredients.find((i) => i.id === prepSourceId)?.name ??
                      "Chọn nguyên liệu gốc..."}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {branchIngredients.map((i) => (
                    <SelectItem key={i.id} value={i.id}>
                      {i.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </FullWidthSelectBox>
            <FormFieldError message={prepErrors.get("sourceId")} />
          </Stack>
          <FormTwoColGrid>
            <Stack gap="xs">
              <Label htmlFor="prep-unit">Đơn vị mẻ</Label>
              <Input
                id="prep-unit"
                placeholder="VD: Nồi, Khay..."
                value={prepUnit}
                onChange={(e) => setPrepUnit(e.target.value)}
              />
            </Stack>
            <Stack gap="xs">
              <Label htmlFor="prep-hours">Hạn dùng chuẩn (giờ)</Label>
              <Input
                id="prep-hours"
                type="number"
                min="1"
                aria-invalid={prepErrors.has("hours")}
                value={prepHours}
                onChange={(e) => {
                  setPrepHours(e.target.value);
                  setPrepErrors((p) => {
                    const n = new Map(p);
                    n.delete("hours");
                    return n;
                  });
                }}
              />
              <FormFieldError message={prepErrors.get("hours")} />
            </Stack>
          </FormTwoColGrid>
        </Stack>
      </CenteredFormDialog>
    </>
  );
}
