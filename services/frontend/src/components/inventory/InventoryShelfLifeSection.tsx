import {
  Clock,
  Pencil,
  Plus,
  ShieldAlert,
  Trash2,
} from "lucide-react";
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
import { Switch } from "@/components/ui/switch";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import {
  CenteredCell,
  CenteredFormDialog,
  EmptyState,
  FormFieldError,
  FormTwoColGrid,
  FullWidthSelectBox,
  InlineRow,
  LargeTableBox,
  LargeTabsBox,
  MetricValue,
  MutedText,
  PaginationBar,
  ScrollRow,
  Stack,
  SurfaceBox,
} from "@/src/components/layout/LayoutPrimitives";
import type {
  Ingredient,
  LabelTemplateConfig,
  PrepTemplate,
  ShelfLifeLabel,
} from "@/src/types/restaurant";

import { formatDateTimeVn, formatDateVn } from "./inventoryHelpers";

/** Props for the Inventory Shelf-Life, Disposal Approval, & Admin Rules tab. */
export interface InventoryShelfLifeSectionProps {
  /** Whether current user belongs to Admin/HTTT governance role. */
  readonly isAdmin: boolean;
  /** Active branch ingredients list. */
  readonly branchIngredients: readonly Ingredient[];
  /** Standardized prep batch templates. */
  readonly prepTemplates: readonly PrepTemplate[];
  /** Shelf-life labels for active branch. */
  readonly branchLabels: readonly ShelfLifeLabel[];
  /** Approves kitchen disposal report and deducts physical stock. */
  readonly onApproveDisposal: (labelId: string) => void;
  /** Admin cancels an erroneously printed active label without deduction. */
  readonly onAdminCancelLabel: (labelId: string) => void;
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

const DEFAULT_LABEL_CONFIG: LabelTemplateConfig = {
  headerTitle: "LẨU À LA CARTE",
  showTypeBadge: true,
  showStartedAt: true,
  showCreatedBy: true,
  storageNote: "Bảo quản lạnh 0–4°C · Dùng theo FIFO",
};

/** Status filter options for active shelf-life labels. */
type LabelStatusFilter = "ALL" | "EXPIRING" | "EXPIRED";

const LABELS_PER_PAGE = 6;

/** Computes remaining hours until label expiry. */
function getRemainingHours(label: ShelfLifeLabel): number {
  return Math.round(
    (new Date(label.effectiveExpiryAt).getTime() - Date.now()) / 3600000,
  );
}

/** Computes concise status badge for a shelf-life label. */
function renderLabelStatusBadge(label: ShelfLifeLabel): React.JSX.Element {
  if (label.status === "DISPOSED") {
    return <Badge variant="secondary">Đã đóng / hủy</Badge>;
  }
  const diffHours = getRemainingHours(label);
  if (diffHours <= 0) {
    return <Badge variant="destructive">Quá hạn {Math.abs(diffHours)}h</Badge>;
  }
  if (diffHours <= 12) {
    return <Badge variant="outline">Sắp hết · còn {diffHours}h</Badge>;
  }
  return <Badge variant="secondary">Còn hạn · {diffHours}h</Badge>;
}

/** Renders Shelf-Life Tracking, Disposal Approval & Admin Governance tab. */
export function InventoryShelfLifeSection({
  isAdmin,
  branchIngredients,
  prepTemplates,
  branchLabels,
  onApproveDisposal,
  onAdminCancelLabel,
  onUpdatePostOpenHours,
  onUpsertPrepTemplate,
  labelTemplateConfig,
  onSaveLabelTemplateConfig,
}: InventoryShelfLifeSectionProps): React.JSX.Element {
  const activeConfig = labelTemplateConfig ?? DEFAULT_LABEL_CONFIG;
  const [tplHeader, setTplHeader] = useState<string>(activeConfig.headerTitle);
  const [tplShowType, setTplShowType] = useState<boolean>(
    activeConfig.showTypeBadge,
  );
  const [tplShowStarted, setTplShowStarted] = useState<boolean>(
    activeConfig.showStartedAt,
  );
  const [tplShowCreator, setTplShowCreator] = useState<boolean>(
    activeConfig.showCreatedBy,
  );
  const [tplStorageNote, setTplStorageNote] = useState<string>(
    activeConfig.storageNote,
  );

  const [labelFilter, setLabelFilter] = useState<LabelStatusFilter>("ALL");
  const [labelPage, setLabelPage] = useState<number>(1);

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

  const activeLabels = branchLabels.filter((l) => l.status !== "DISPOSED");
  const filteredLabels = activeLabels.filter((lbl) => {
    const diffHours = getRemainingHours(lbl);
    if (labelFilter === "EXPIRED") {
      return diffHours <= 0;
    }
    if (labelFilter === "EXPIRING") {
      return diffHours > 0 && diffHours <= 12;
    }
    return true;
  });
  const totalLabelPages = Math.max(
    1,
    Math.ceil(filteredLabels.length / LABELS_PER_PAGE),
  );
  const safeLabelPage = Math.min(labelPage, totalLabelPages);
  const pagedLabels = filteredLabels.slice(
    (safeLabelPage - 1) * LABELS_PER_PAGE,
    safeLabelPage * LABELS_PER_PAGE,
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

  /** Saves Admin thermal label layout & content settings. */
  function handleSaveLabelTemplate(): void {
    onSaveLabelTemplateConfig?.({
      headerTitle: tplHeader,
      showTypeBadge: tplShowType,
      showStartedAt: tplShowStarted,
      showCreatedBy: tplShowCreator,
      storageNote: tplStorageNote,
    });
  }

  const sampleIng = branchIngredients[0];
  const sampleStartedIso = new Date().toISOString();
  const sampleExpiryIso = new Date(
    Date.now() + (sampleIng?.openedShelfLifeHours ?? 24) * 3600000,
  ).toISOString();

  return (
    <>
      <LargeTabsBox>
        <Tabs defaultValue="tracking">
          <ScrollRow>
            <TabsList>
              <TabsTrigger value="tracking">
                Tem đang theo dõi ({activeLabels.length})
              </TabsTrigger>
              <TabsTrigger value="rules">Quy chuẩn & HSD gốc</TabsTrigger>
              {isAdmin ? (
                <TabsTrigger value="template">Mẫu tem Date</TabsTrigger>
              ) : null}
            </TabsList>
          </ScrollRow>

          <TabsContent value="tracking">
            <Card>
            <CardHeader>
              <InlineRow justify="between">
                <Stack gap="xs">
                  <CardTitle>
                    Tem Date đang theo dõi ({filteredLabels.length})
                  </CardTitle>
                  <CardDescription>
                    Bếp in tem khi khui bao bì hoặc sơ chế BTP. Quản lý theo dõi
                    hạn dùng để nhắc Bếp đẩy hàng sớm (FIFO), hoặc đóng / hủy
                    tem khi lô hàng đã dùng hết hay tiêu hủy.
                  </CardDescription>
                </Stack>
                <InlineRow>
                  <Button
                    size="sm"
                    variant={labelFilter === "ALL" ? "default" : "outline"}
                    onClick={() => {
                      setLabelFilter("ALL");
                      setLabelPage(1);
                    }}
                  >
                    Tất cả
                  </Button>
                  <Button
                    size="sm"
                    variant={labelFilter === "EXPIRING" ? "default" : "outline"}
                    onClick={() => {
                      setLabelFilter("EXPIRING");
                      setLabelPage(1);
                    }}
                  >
                    Sắp hết hạn
                  </Button>
                  <Button
                    size="sm"
                    variant={labelFilter === "EXPIRED" ? "default" : "outline"}
                    onClick={() => {
                      setLabelFilter("EXPIRED");
                      setLabelPage(1);
                    }}
                  >
                    Quá hạn
                  </Button>
                </InlineRow>
              </InlineRow>
            </CardHeader>
            <CardContent>
              {filteredLabels.length === 0 ? (
                <EmptyState
                  icon={<Clock />}
                  title="Không có tem phù hợp bộ lọc"
                  description={
                    "Chưa có tem NVL khui hoặc BTP nào đang theo dõi theo " +
                    "điều kiện lọc hiện tại."
                  }
                />
              ) : (
                <Stack gap="md">
                  <LargeTableBox>
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Loại</TableHead>
                          <TableHead>Tên hàng / Mẻ sơ chế</TableHead>
                          <TableHead>Định lượng</TableHead>
                          <TableHead>Mở / Làm lúc</TableHead>
                          <TableHead>Hạn hiệu lực</TableHead>
                          <TableHead>Trạng thái</TableHead>
                          <TableHead>
                            <CenteredCell>Xử lý</CenteredCell>
                          </TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {pagedLabels.map((lbl) => (
                          <TableRow key={lbl.id}>
                            <TableCell>
                              <Badge variant="outline">
                                {lbl.labelType === "RAW_OPENED"
                                  ? "NVL khui"
                                  : "BTP sơ chế"}
                              </Badge>
                            </TableCell>
                            <TableCell>
                              <Stack gap="xs">
                                <strong>{lbl.itemName}</strong>
                                <MutedText>Tạo bởi: {lbl.createdBy}</MutedText>
                              </Stack>
                            </TableCell>
                            <TableCell>
                              <MetricValue>{lbl.batchQtyLabel}</MetricValue>
                            </TableCell>
                            <TableCell>
                              {formatDateTimeVn(lbl.startedAt)}
                            </TableCell>
                            <TableCell>
                              <strong>
                                {formatDateTimeVn(lbl.effectiveExpiryAt)}
                              </strong>
                            </TableCell>
                            <TableCell>{renderLabelStatusBadge(lbl)}</TableCell>
                            <TableCell>
                              <CenteredCell>
                                <InlineRow>
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={() => onAdminCancelLabel(lbl.id)}
                                  >
                                    Đóng tem
                                  </Button>
                                  <Button
                                    size="sm"
                                    variant="destructive"
                                    onClick={() => onApproveDisposal(lbl.id)}
                                  >
                                    <Trash2 />
                                    Hủy (-{lbl.deductStockQty} {lbl.unit})
                                  </Button>
                                </InlineRow>
                              </CenteredCell>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </LargeTableBox>

                  <PaginationBar
                    currentPage={safeLabelPage}
                    totalPages={totalLabelPages}
                    onPageChange={setLabelPage}
                  />
                </Stack>
              )}
            </CardContent>
          </Card>
          </TabsContent>

          <TabsContent value="rules">
          <Card>
            <CardHeader>
              <InlineRow justify="between">
                <Stack gap="xs">
                  <CardTitle>
                    HSD gốc (NCC) & Quy chuẩn sau khui / Bán thành phẩm
                  </CardTitle>
                  <CardDescription>
                    HSD gốc nhập từ bao bì NCC khi nhận hàng PO. Chuẩn giờ sau
                    khui và BTP do bộ phận HTTT (Admin) ban hành.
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
              <Stack gap="lg">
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
              </Stack>
            </CardContent>
          </Card>
          </TabsContent>

          {isAdmin ? (
            <TabsContent value="template">
              <Card>
                <CardHeader>
                  <CardTitle>Mẫu tem Date hiển thị (Cấu hình HTTT)</CardTitle>
                  <CardDescription>
                    Quản trị HTTT thiết kế bố cục và thông tin in trên tem
                    nhiệt để Bếp in và dán đồng bộ tại chi nhánh.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div
                    className={
                      "grid grid-cols-1 lg:grid-cols-5 gap-6 items-stretch"
                    }
                  >
                    <div
                      className={
                        "lg:col-span-2 rounded-2xl border border-border/70 " +
                        "bg-muted/40 p-6 flex items-center justify-center"
                      }
                    >
                      <div
                        className={
                          "w-full max-w-xs rounded-xl border-2 border-dashed " +
                          "border-foreground/30 bg-card p-5 flex flex-col " +
                          "justify-between gap-3 shadow-xs"
                        }
                      >
                        <div className="flex flex-col gap-1">
                          <span
                            className={
                              "text-[10px] font-bold tracking-wider " +
                              "text-muted-foreground uppercase"
                            }
                          >
                            {tplHeader.trim() || "LẨU À LA CARTE"}
                          </span>
                          {tplShowType ? (
                            <Badge variant="outline" className="w-fit">
                              NVL KHUI
                            </Badge>
                          ) : null}
                        </div>

                        <strong className="text-base font-extrabold text-foreground">
                          {sampleIng?.name ?? "Tôm sú tươi sống"}
                        </strong>

                        <div
                          className={
                            "border-t border-border/80 pt-2.5 flex flex-col gap-1"
                          }
                        >
                          {tplShowStarted ? (
                            <div className="flex items-center justify-between text-xs">
                              <span className="text-muted-foreground">
                                Mở / Làm:
                              </span>
                              <span className="font-medium tabular-nums">
                                {formatDateTimeVn(sampleStartedIso)}
                              </span>
                            </div>
                          ) : null}
                          <div className="flex items-center justify-between text-sm">
                            <span className="font-bold text-foreground">
                              HSD:
                            </span>
                            <strong
                              className={
                                "font-extrabold text-destructive tabular-nums"
                              }
                            >
                              {formatDateTimeVn(sampleExpiryIso)}
                            </strong>
                          </div>
                          {tplShowCreator ? (
                            <span className="text-[11px] text-muted-foreground pt-0.5">
                              Người in: Trần Thanh Tâm (Bếp trưởng)
                            </span>
                          ) : null}
                          {tplStorageNote.trim().length > 0 ? (
                            <span className="text-[11px] text-muted-foreground">
                              {tplStorageNote}
                            </span>
                          ) : null}
                        </div>
                      </div>
                    </div>

                    <div className="lg:col-span-3">
                      <Stack gap="md">
                        <Stack gap="xs">
                          <Label htmlFor="it-tpl-header">Tiêu đề đầu tem</Label>
                          <Input
                            id="it-tpl-header"
                            value={tplHeader}
                            onChange={(e) => setTplHeader(e.target.value)}
                            placeholder="VD: LẨU À LA CARTE"
                          />
                        </Stack>
                        <SurfaceBox>
                          <InlineRow justify="between">
                            <Label htmlFor="it-tpl-type">
                              Hiển thị nhãn loại (NVL / BTP)
                            </Label>
                            <Switch
                              id="it-tpl-type"
                              checked={tplShowType}
                              onCheckedChange={setTplShowType}
                            />
                          </InlineRow>
                        </SurfaceBox>
                        <SurfaceBox>
                          <InlineRow justify="between">
                            <Label htmlFor="it-tpl-started">
                              Hiển thị thời điểm Mở / Làm
                            </Label>
                            <Switch
                              id="it-tpl-started"
                              checked={tplShowStarted}
                              onCheckedChange={setTplShowStarted}
                            />
                          </InlineRow>
                        </SurfaceBox>
                        <SurfaceBox>
                          <InlineRow justify="between">
                            <Label htmlFor="it-tpl-creator">
                              Hiển thị tên người in tem
                            </Label>
                            <Switch
                              id="it-tpl-creator"
                              checked={tplShowCreator}
                              onCheckedChange={setTplShowCreator}
                            />
                          </InlineRow>
                        </SurfaceBox>
                        <Stack gap="xs">
                          <Label htmlFor="it-tpl-note">
                            Dòng ghi chú bảo quản cuối tem
                          </Label>
                          <Input
                            id="it-tpl-note"
                            value={tplStorageNote}
                            onChange={(e) => setTplStorageNote(e.target.value)}
                            placeholder="VD: Bảo quản lạnh 0–4°C · Dùng theo FIFO"
                          />
                        </Stack>
                        <div className="flex justify-end pt-1">
                          <Button onClick={handleSaveLabelTemplate}>
                            Lưu mẫu tem
                          </Button>
                        </div>
                      </Stack>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          ) : null}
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
