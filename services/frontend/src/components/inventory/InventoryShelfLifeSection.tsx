import { CheckCircle2, Clock, Plus, ShieldAlert } from "lucide-react";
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
import { TabsContent } from "@/components/ui/tabs";
import {
  CenteredCell,
  CenteredFormDialog,
  EmptyState,
  FormFieldError,
  FormTwoColGrid,
  FullWidthSelectBox,
  InlineRow,
  LargeTableBox,
  MetricValue,
  MutedText,
  Stack,
} from "@/src/components/layout/LayoutPrimitives";
import type {
  Ingredient,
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
  /** Admin updates standard post-open shelf-life hours for an ingredient. */
  readonly onUpdatePostOpenHours: (ingId: string, hours: number) => void;
  /** Admin creates or updates a standardized prep batch template. */
  readonly onUpsertPrepTemplate: (payload: {
    /** Standardized prep batch name. */
    readonly name: string;
    /** Source ingredient identifier. */
    readonly sourceIngredientId: string;
    /** Output batch unit. */
    readonly unit: string;
    /** Standard post-prep shelf-life hours. */
    readonly prepShelfLifeHours: number;
  }) => void;
}

/** Computes concise status badge for a shelf-life label. */
function renderLabelStatusBadge(label: ShelfLifeLabel): React.JSX.Element {
  if (label.status === "PENDING_DISPOSAL") {
    return <Badge variant="destructive">Chờ Quản lý duyệt hủy</Badge>;
  }
  if (label.status === "DISPOSED") {
    return <Badge variant="secondary">Đã hủy & trừ kho</Badge>;
  }
  const diffHours = Math.round(
    (new Date(label.effectiveExpiryAt).getTime() - Date.now()) / 3600000,
  );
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
}: InventoryShelfLifeSectionProps): React.JSX.Element {
  const [ruleModalIng, setRuleModalIng] = useState<Ingredient | null>(null);
  const [ruleHoursInput, setRuleHoursInput] = useState<string>("48");
  const [ruleError, setRuleError] = useState<string>("");

  const [prepModalOpen, setPrepModalOpen] = useState<boolean>(false);
  const [prepName, setPrepName] = useState<string>("");
  const [prepSourceId, setPrepSourceId] = useState<string>("");
  const [prepUnit, setPrepUnit] = useState<string>("Khay");
  const [prepHours, setPrepHours] = useState<string>("24");
  const [prepErrors, setPrepErrors] = useState<Map<string, string>>(
    () => new Map<string, string>(),
  );

  const activeAndPending = branchLabels.filter(
    (l) => l.status !== "DISPOSED",
  );

  /** Opens Admin modal to edit post-open shelf-life hours. */
  function openRuleModal(ing: Ingredient): void {
    setRuleModalIng(ing);
    setRuleHoursInput(String(ing.openedShelfLifeHours ?? 48));
    setRuleError("");
  }

  /** Saves Admin post-open shelf-life hours rule. */
  function handleSaveRule(): void {
    if (!ruleModalIng) {
      return;
    }
    const hrs = Number(ruleHoursInput);
    if (ruleHoursInput.trim().length === 0 || Number.isNaN(hrs) || hrs <= 0) {
      setRuleError("Vui lòng nhập số giờ hợp lệ (> 0).");
      return;
    }
    onUpdatePostOpenHours(ruleModalIng.id, hrs);
    setRuleModalIng(null);
  }

  /** Opens Admin modal to add a standardized prep batch template. */
  function openPrepModal(): void {
    setPrepName("");
    setPrepSourceId(branchIngredients[0]?.id ?? "");
    setPrepUnit("Khay");
    setPrepHours("24");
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
      name: prepName,
      sourceIngredientId: prepSourceId,
      unit: prepUnit,
      prepShelfLifeHours: hrs,
    });
    setPrepModalOpen(false);
  }

  return (
    <>
      <TabsContent value="shelf-life">
        <Stack gap="lg">
          <Card>
            <CardHeader>
              <InlineRow justify="between">
                <Stack gap="xs">
                  <CardTitle>
                    Tem Date Bếp đang theo dõi & Chờ duyệt hủy (
                    {activeAndPending.length})
                  </CardTitle>
                  <CardDescription>
                    Bếp chỉ thao tác khui bao bì, tạo mẻ BTP và báo ngưng dùng
                    vật lý. Quản lý kiểm tra và bấm Duyệt hủy để trừ tồn kho.
                  </CardDescription>
                </Stack>
              </InlineRow>
            </CardHeader>
            <CardContent>
              {activeAndPending.length === 0 ? (
                <EmptyState
                  icon={<Clock />}
                  title="Chưa có tem NVL khui hoặc BTP nào đang mở"
                  description={
                    "Khi Bếp khui bao bì hoặc sơ chế mẻ BTP mới, tem hạn " +
                    "sử dụng sẽ đồng bộ về đây."
                  }
                />
              ) : (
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
                          <CenteredCell>Duyệt hủy</CenteredCell>
                        </TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {activeAndPending.map((lbl) => (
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
                              {lbl.disposalNote ? (
                                <MutedText>{lbl.disposalNote}</MutedText>
                              ) : (
                                <MutedText>Tạo bởi: {lbl.createdBy}</MutedText>
                              )}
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
                              {lbl.status === "PENDING_DISPOSAL" ? (
                                <Button
                                  size="sm"
                                  variant="destructive"
                                  onClick={() => onApproveDisposal(lbl.id)}
                                >
                                  <CheckCircle2 />
                                  Duyệt hủy (-{lbl.deductStockQty}{" "}
                                  {lbl.unit})
                                </Button>
                              ) : isAdmin ? (
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => onAdminCancelLabel(lbl.id)}
                                >
                                  Hủy tem
                                </Button>
                              ) : (
                                <MutedText>Đang theo dõi</MutedText>
                              )}
                            </CenteredCell>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </LargeTableBox>
              )}
            </CardContent>
          </Card>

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
                  <Button variant="outline" onClick={openPrepModal}>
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
                                  Đổi giờ chuẩn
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
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </LargeTableBox>
              </Stack>
            </CardContent>
          </Card>
        </Stack>
      </TabsContent>

      <CenteredFormDialog
        open={ruleModalIng !== null}
        onOpenChange={(open) => {
          if (!open) {
            setRuleModalIng(null);
          }
        }}
        title={`Chuẩn dùng sau khui — ${ruleModalIng?.name ?? ""}`}
        description="Quy định an toàn thực phẩm do HTTT/R&D ban hành cho toàn chuỗi."
        footer={
          <>
            <Button variant="outline" onClick={() => setRuleModalIng(null)}>
              Hủy
            </Button>
            <Button onClick={handleSaveRule}>Lưu chuẩn giờ</Button>
          </>
        }
      >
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
      </CenteredFormDialog>

      <CenteredFormDialog
        open={prepModalOpen}
        onOpenChange={setPrepModalOpen}
        title="Ban hành chuẩn Bán thành phẩm (BTP)"
        description="Thiết lập công thức sơ chế sẵn & hạn dùng tối đa cho Bếp."
        footer={
          <>
            <Button variant="outline" onClick={() => setPrepModalOpen(false)}>
              Hủy
            </Button>
            <Button onClick={handleSavePrepTemplate}>Lưu chuẩn BTP</Button>
          </>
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
