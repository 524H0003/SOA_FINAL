import { Pencil, Plus, TicketPercent, Trash2 } from "lucide-react";
import { useState } from "react";

import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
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
import { Switch } from "@/components/ui/switch";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { BackofficeLayout } from "@/components/layout/BackofficeLayout";
import {
  CenteredCell,
  CenteredFormDialog,
  DatePickerField,
  FormFieldError,
  FormTwoColGrid,
  FullWidthSelectBox,
  InlineRow,
  LargeTableBox,
  LargeTabsBox,
  MetricValue,
  MutedText,
  PageContainer,
  ScrollRow,
  SearchField,
  Stack,
} from "@/components/layout/LayoutPrimitives";
import { toast } from "@/components/layout/PillToaster";
import { useRestaurant } from "@/src/context/RestaurantContext";
import { restaurantService } from "@/src/services/RealRestaurantService";
import { PERMISSIONS, type Voucher } from "@/src/types/restaurant";
import { formatVnd } from "@/src/utils/formatters";

/** Formats YYYY-MM-DD date string into DD/MM/YYYY Vietnamese format. */
function formatDateVn(ymd: string): string {
  const parts = ymd.split("-");
  if (parts.length !== 3) {
    return ymd;
  }
  const year = parts.at(0) ?? "";
  const month = parts.at(1) ?? "";
  const day = parts.at(2) ?? "";
  return `${day}/${month}/${year}`;
}

/** Resolves human-friendly Vietnamese lifecycle status for a voucher. */
function getVoucherHealthLabel(
  voucher: Voucher,
  todayYmd: string,
): {
  /** Short Vietnamese status label. */
  readonly label: string;
  /** Visual badge variant. */
  readonly variant: "default" | "secondary" | "destructive" | "outline";
} {
  if (!voucher.isActive) {
    return { label: "Đang tắt", variant: "outline" };
  }
  if (voucher.validFrom && todayYmd < voucher.validFrom) {
    return { label: "Chờ mở", variant: "secondary" };
  }
  if (todayYmd > voucher.validUntil) {
    return { label: "Hết hạn", variant: "destructive" };
  }
  if (voucher.heldCount + voucher.consumedCount >= voucher.usageLimit) {
    return { label: "Hết lượt", variant: "destructive" };
  }
  return { label: "Đang chạy", variant: "default" };
}

/**
 * Marketing promotions & voucher analytics screen featuring campaign KPIs,
 * create/edit/delete voucher management, branch & visibility scoping, and
 * campaign effectiveness reporting.
 */
function PromotionsPage(): React.JSX.Element {
  const { state, refreshState } = useRestaurant();

  const [query, setQuery] = useState<string>("");
  const [modalOpen, setModalOpen] = useState<boolean>(false);
  const [editingCode, setEditingCode] = useState<string | undefined>(undefined);

  const [code, setCode] = useState<string>("");
  const [campaignName, setCampaignName] = useState<string>("");
  const [branchScope, setBranchScope] = useState<string>("ALL");
  const [visibilityMode, setVisibilityMode] = useState<"PUBLIC" | "PRIVATE">(
    "PUBLIC",
  );
  const [discountType, setDiscountType] = useState<"PERCENT" | "FIXED">(
    "PERCENT",
  );
  const [discountValue, setDiscountValue] = useState<string>("");
  const [maxDiscount, setMaxDiscount] = useState<string>("");
  const [minOrder, setMinOrder] = useState<string>("");
  const [usageLimit, setUsageLimit] = useState<string>("");
  const [validFrom, setValidFrom] = useState<string>("");
  const [validUntil, setValidUntil] = useState<string>("");
  const [fieldErrors, setFieldErrors] = useState<Map<string, string>>(
    () => new Map<string, string>(),
  );

  const todayYmd = new Date().toISOString().slice(0, 10);

  /** Clears inline validation error for a single field when user edits it. */
  function clearFieldError(key: string): void {
    setFieldErrors((prev) => {
      if (!prev.has(key)) {
        return prev;
      }
      const next = new Map(prev);
      next.delete(key);
      return next;
    });
  }

  /** Opens Create or Edit Voucher modal with clean empty or pre-loaded fields. */
  function openVoucherModal(existing?: Voucher): void {
    setFieldErrors(new Map<string, string>());
    if (existing) {
      setEditingCode(existing.code);
      setCode(existing.code);
      setCampaignName(existing.campaignName);
      setBranchScope(existing.branchId ?? "ALL");
      setVisibilityMode(existing.isPublic === false ? "PRIVATE" : "PUBLIC");
      setDiscountType(existing.discountType);
      setDiscountValue(String(existing.discountValue));
      setMaxDiscount(
        existing.maxDiscountAmount ? String(existing.maxDiscountAmount) : "",
      );
      setMinOrder(String(existing.minOrderAmount));
      setUsageLimit(String(existing.usageLimit));
      setValidFrom(existing.validFrom ?? "");
      setValidUntil(existing.validUntil);
    } else {
      setEditingCode(undefined);
      setCode("");
      setCampaignName("");
      setBranchScope("ALL");
      setVisibilityMode("PUBLIC");
      setDiscountType("PERCENT");
      setDiscountValue("");
      setMaxDiscount("");
      setMinOrder("");
      setUsageLimit("");
      setValidFrom("");
      setValidUntil("");
    }
    setModalOpen(true);
  }

  /** Validates inline fields and saves a new or updated voucher campaign. */
  async function handleSaveVoucher(): Promise<void> {
    const errs = new Map<string, string>();
    const cleanCode = code.trim().toUpperCase();
    const valNum = Number(discountValue);
    const minNum = Number(minOrder);
    const limNum = Number(usageLimit);
    const maxCapNum =
      maxDiscount.trim().length > 0 ? Number(maxDiscount) : null;

    if (cleanCode.length < 3) {
      errs.set("code", "Mã ưu đãi tối thiểu 3 ký tự.");
    }
    if (campaignName.trim().length === 0) {
      errs.set("campaignName", "Vui lòng nhập tên chiến dịch.");
    }
    if (
      discountValue.trim().length === 0 ||
      Number.isNaN(valNum) ||
      valNum <= 0
    ) {
      errs.set("discountValue", "Vui lòng nhập mức giảm lớn hơn 0.");
    } else if (discountType === "PERCENT" && valNum > 100) {
      errs.set("discountValue", "Mức giảm theo phần trăm tối đa 100%.");
    }
    if (maxCapNum !== null && (Number.isNaN(maxCapNum) || maxCapNum <= 0)) {
      errs.set("maxDiscount", "Mức giảm tối đa phải lớn hơn 0.");
    }
    if (minOrder.trim().length === 0 || Number.isNaN(minNum) || minNum < 0) {
      errs.set("minOrder", "Vui lòng nhập đơn tối thiểu hợp lệ (>= 0).");
    }
    if (usageLimit.trim().length === 0 || Number.isNaN(limNum) || limNum <= 0) {
      errs.set("usageLimit", "Vui lòng nhập giới hạn lượt (> 0).");
    }
    if (validUntil.trim().length === 0) {
      errs.set("validUntil", "Vui lòng chọn ngày kết thúc hiệu lực.");
    } else if (validFrom.trim().length > 0 && validFrom > validUntil) {
      errs.set("validFrom", "Ngày bắt đầu không được sau ngày kết thúc.");
    }

    if (errs.size > 0) {
      setFieldErrors(errs);
      return;
    }

    const res = await restaurantService.upsertVoucher({
      originalCode: editingCode,
      code: cleanCode,
      campaignName,
      discountType,
      discountValue: valNum,
      maxDiscountAmount: maxCapNum,
      minOrderAmount: minNum,
      usageLimit: limNum,
      validFrom: validFrom.trim() || undefined,
      validUntil,
      branchId: branchScope === "ALL" ? null : branchScope,
      isPublic: visibilityMode === "PUBLIC",
    });
    if (!res.ok) {
      setFieldErrors(new Map([["code", res.message]]));
      return;
    }
    setModalOpen(false);
    refreshState();
  }

  /** Deletes an unused voucher campaign after confirmation check in service. */
  async function handleDeleteVoucher(targetCode: string): Promise<void> {
    const res = await restaurantService.deleteVoucher(targetCode);
    if (!res.ok) {
      toast.error(res.message);
      return;
    }
    refreshState();
    toast.info(res.message);
  }

  const discountSumByCode = new Map<string, number>();
  for (const ord of state.orders) {
    if (ord.status === "CANCELLED" || ord.paymentStatus === "UNPAID") {
      continue;
    }
    if (ord.voucherCode && ord.discountAmount > 0) {
      const prev = discountSumByCode.get(ord.voucherCode) ?? 0;
      discountSumByCode.set(ord.voucherCode, prev + ord.discountAmount);
    }
  }

  const filteredVouchers = state.vouchers.filter((v) => {
    const q = query.trim().toLowerCase();
    return (
      q.length === 0 ||
      v.code.toLowerCase().includes(q) ||
      v.campaignName.toLowerCase().includes(q)
    );
  });

  return (
    <BackofficeLayout
      sectionTitle="Khuyến mãi & Voucher"
      requiredBit={PERMISSIONS.PROMO_MANAGE}
    >
      <PageContainer>
        <Stack gap="lg">
          <LargeTabsBox>
            <Tabs defaultValue="vouchers">
              <ScrollRow>
                <TabsList>
                  <TabsTrigger value="vouchers">
                    Danh sách Chiến dịch & Voucher
                  </TabsTrigger>
                  <TabsTrigger value="analytics">
                    Báo cáo Hiệu quả Chiến dịch
                  </TabsTrigger>
                </TabsList>
              </ScrollRow>

              <TabsContent value="vouchers">
                <Card>
                  <CardHeader>
                    <InlineRow justify="between">
                      <Stack gap="xs">
                        <CardTitle>
                          Chiến dịch đang cấu hình
                          {filteredVouchers.length > 0
                            ? ` (${filteredVouchers.length})`
                            : ""}
                        </CardTitle>
                        <CardDescription>
                          Mã Công khai tự hiển thị trên ví ưu đãi của khách và
                          POS; Mã độc quyền chỉ dùng khi khách tự nhập mã.
                        </CardDescription>
                      </Stack>
                      <InlineRow>
                        <SearchField
                          placeholder="Tìm mã hoặc chiến dịch..."
                          value={query}
                          onChange={setQuery}
                        />
                        <Button onClick={() => openVoucherModal()}>
                          <Plus />
                          Tạo chiến dịch / Voucher
                        </Button>
                      </InlineRow>
                    </InlineRow>
                  </CardHeader>
                  <CardContent>
                    {filteredVouchers.length === 0 ? (
                      <Empty className="mx-auto w-full max-w-xl py-6 sm:py-10">
                        <EmptyHeader>
                          <EmptyMedia variant="icon">
                            <TicketPercent />
                          </EmptyMedia>
                          <EmptyTitle>
                            Không tìm thấy chiến dịch phù hợp
                          </EmptyTitle>
                          <EmptyDescription>
                            Thử xóa từ khóa tìm kiếm hoặc bấm Tạo chiến dịch để
                            phát hành mã mới.
                          </EmptyDescription>
                        </EmptyHeader>
                      </Empty>
                    ) : (
                      <LargeTableBox>
                        <Table>
                          <TableHeader>
                            <TableRow>
                              <TableHead>Mã Voucher</TableHead>
                              <TableHead>Chiến dịch & Phạm vi</TableHead>
                              <TableHead>
                                <CenteredCell>Mức giảm</CenteredCell>
                              </TableHead>
                              <TableHead>
                                <CenteredCell>Đơn tối thiểu</CenteredCell>
                              </TableHead>
                              <TableHead>
                                <CenteredCell>Thời gian áp dụng</CenteredCell>
                              </TableHead>
                              <TableHead>
                                <CenteredCell>Kích hoạt</CenteredCell>
                              </TableHead>
                              <TableHead>
                                <CenteredCell>Thao tác</CenteredCell>
                              </TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {filteredVouchers.map((v) => {
                              const branchName = v.branchId
                                ? (state.branches.find(
                                    (b) => b.id === v.branchId,
                                  )?.name ?? v.branchId)
                                : "Toàn chuỗi";
                              const canDelete =
                                v.consumedCount === 0 && v.heldCount === 0;
                              return (
                                <TableRow key={v.code}>
                                  <TableCell>
                                    <Stack gap="xs">
                                      <Badge>{v.code}</Badge>
                                      <Badge variant="outline">
                                        {v.isPublic === false
                                          ? "Mã độc quyền"
                                          : "Công khai"}
                                      </Badge>
                                    </Stack>
                                  </TableCell>
                                  <TableCell>
                                    <Stack gap="xs">
                                      <strong>{v.campaignName}</strong>
                                      <MutedText>{branchName}</MutedText>
                                    </Stack>
                                  </TableCell>
                                  <TableCell>
                                    <CenteredCell>
                                      <Stack gap="xs">
                                        <MetricValue>
                                          {v.discountType === "PERCENT"
                                            ? `${v.discountValue}%`
                                            : formatVnd(v.discountValue)}
                                        </MetricValue>
                                        {v.discountType === "PERCENT" &&
                                        v.maxDiscountAmount ? (
                                          <MutedText>
                                            Tối đa{" "}
                                            {formatVnd(v.maxDiscountAmount)}
                                          </MutedText>
                                        ) : null}
                                      </Stack>
                                    </CenteredCell>
                                  </TableCell>
                                  <TableCell>
                                    <CenteredCell>
                                      <MetricValue>
                                        {formatVnd(v.minOrderAmount)}
                                      </MetricValue>
                                    </CenteredCell>
                                  </TableCell>
                                  <TableCell>
                                    <CenteredCell>
                                      <span>
                                        {formatDateVn(
                                          v.validFrom ?? "2026-01-01",
                                        )}{" "}
                                        → {formatDateVn(v.validUntil)}
                                      </span>
                                    </CenteredCell>
                                  </TableCell>
                                  <TableCell>
                                    <CenteredCell>
                                      <Switch
                                        checked={v.isActive}
                                        onCheckedChange={() => {
                                          restaurantService.toggleVoucher(
                                            v.code,
                                          );
                                          refreshState();
                                        }}
                                        aria-label={`Bật tắt mã ${v.code}`}
                                      />
                                    </CenteredCell>
                                  </TableCell>
                                  <TableCell>
                                    <CenteredCell>
                                      <InlineRow>
                                        <Button
                                          size="sm"
                                          variant="outline"
                                          onClick={() => openVoucherModal(v)}
                                        >
                                          <Pencil />
                                          Sửa
                                        </Button>
                                        {canDelete ? (
                                          <Button
                                            size="sm"
                                            variant="ghost"
                                            onClick={() =>
                                              handleDeleteVoucher(v.code)
                                            }
                                          >
                                            <Trash2 />
                                            Xóa
                                          </Button>
                                        ) : null}
                                      </InlineRow>
                                    </CenteredCell>
                                  </TableCell>
                                </TableRow>
                              );
                            })}
                          </TableBody>
                        </Table>
                      </LargeTableBox>
                    )}
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="analytics">
                <Card>
                  <CardHeader>
                    <CardTitle>Báo cáo Hiệu quả Chiến dịch</CardTitle>
                    <CardDescription>
                      Theo dõi tỷ lệ sử dụng, lượt còn lại và ngân sách thực tế
                      đã giảm trên hóa đơn khách hàng.
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <LargeTableBox>
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>Mã Voucher</TableHead>
                            <TableHead>Tên chiến dịch</TableHead>
                            <TableHead>
                              <CenteredCell>Đã dùng / Phát hành</CenteredCell>
                            </TableHead>
                            <TableHead>
                              <CenteredCell>Còn lại</CenteredCell>
                            </TableHead>
                            <TableHead>
                              <CenteredCell>Tổng tiền đã giảm</CenteredCell>
                            </TableHead>
                            <TableHead>
                              <CenteredCell>Trạng thái</CenteredCell>
                            </TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {state.vouchers.map((v) => {
                            const remaining = Math.max(
                              0,
                              v.usageLimit - v.heldCount - v.consumedCount,
                            );
                            const discountTotal =
                              discountSumByCode.get(v.code) ?? 0;
                            const health = getVoucherHealthLabel(v, todayYmd);
                            return (
                              <TableRow key={v.code}>
                                <TableCell>
                                  <Badge variant="outline">{v.code}</Badge>
                                </TableCell>
                                <TableCell>
                                  <strong>{v.campaignName}</strong>
                                </TableCell>
                                <TableCell>
                                  <CenteredCell>
                                    <MetricValue>
                                      {v.consumedCount} / {v.usageLimit} lượt
                                    </MetricValue>
                                  </CenteredCell>
                                </TableCell>
                                <TableCell>
                                  <CenteredCell>
                                    <Badge variant="secondary">
                                      {remaining} lượt
                                    </Badge>
                                  </CenteredCell>
                                </TableCell>
                                <TableCell>
                                  <CenteredCell>
                                    <MetricValue>
                                      {formatVnd(discountTotal)}
                                    </MetricValue>
                                  </CenteredCell>
                                </TableCell>
                                <TableCell>
                                  <CenteredCell>
                                    <Badge variant={health.variant}>
                                      {health.label}
                                    </Badge>
                                  </CenteredCell>
                                </TableCell>
                              </TableRow>
                            );
                          })}
                        </TableBody>
                      </Table>
                    </LargeTableBox>
                  </CardContent>
                </Card>
              </TabsContent>
            </Tabs>
          </LargeTabsBox>
        </Stack>
      </PageContainer>

      <CenteredFormDialog
        open={modalOpen}
        onOpenChange={setModalOpen}
        size="lg"
        title={
          editingCode
            ? `Chỉnh sửa chiến dịch ${editingCode}`
            : "Tạo chiến dịch khuyến mãi mới"
        }
        description={
          "Cấu hình đầy đủ phạm vi chi nhánh, trần giảm tối đa và thời gian " +
          "hiệu lực."
        }
        footer={
          <>
            <Button variant="outline" onClick={() => setModalOpen(false)}>
              Hủy
            </Button>
            <Button onClick={handleSaveVoucher}>
              {editingCode ? "Lưu cập nhật" : "Phát hành mã ưu đãi"}
            </Button>
          </>
        }
      >
        <Stack gap="md">
          <FormTwoColGrid>
            <Stack gap="xs">
              <Label htmlFor="v-code">Mã ưu đãi</Label>
              <Input
                id="v-code"
                aria-invalid={Boolean(fieldErrors.get("code"))}
                placeholder="Nhập mã ưu đãi..."
                value={code}
                onChange={(e) => {
                  setCode(e.target.value);
                  clearFieldError("code");
                }}
              />
              <FormFieldError message={fieldErrors.get("code")} />
            </Stack>
            <Stack gap="xs">
              <Label htmlFor="v-name">Tên chiến dịch</Label>
              <Input
                id="v-name"
                aria-invalid={Boolean(fieldErrors.get("campaignName"))}
                placeholder="Nhập tên chiến dịch..."
                value={campaignName}
                onChange={(e) => {
                  setCampaignName(e.target.value);
                  clearFieldError("campaignName");
                }}
              />
              <FormFieldError message={fieldErrors.get("campaignName")} />
            </Stack>
          </FormTwoColGrid>

          <FormTwoColGrid>
            <Stack gap="xs">
              <Label>Phạm vi áp dụng</Label>
              <FullWidthSelectBox>
                <Select
                  value={branchScope}
                  onValueChange={(val) => {
                    if (val !== null) {
                      setBranchScope(val);
                    }
                  }}
                >
                  <SelectTrigger>
                    <SelectValue>
                      {branchScope === "ALL"
                        ? "Toàn chuỗi nhà hàng"
                        : (state.branches.find((b) => b.id === branchScope)
                            ?.name ?? branchScope)}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ALL">Toàn chuỗi nhà hàng</SelectItem>
                    {state.branches.map((br) => (
                      <SelectItem key={br.id} value={br.id}>
                        {br.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </FullWidthSelectBox>
            </Stack>

            <Stack gap="xs">
              <Label>Kiểu phân phối</Label>
              <FullWidthSelectBox>
                <Select
                  value={visibilityMode}
                  onValueChange={(val) =>
                    setVisibilityMode(val === "PRIVATE" ? "PRIVATE" : "PUBLIC")
                  }
                >
                  <SelectTrigger>
                    <SelectValue>
                      {visibilityMode === "PUBLIC"
                        ? "Công khai (Hiện chọn nhanh)"
                        : "Mã độc quyền (Chỉ nhập tay)"}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="PUBLIC">
                      Công khai (Hiện chọn nhanh)
                    </SelectItem>
                    <SelectItem value="PRIVATE">
                      Mã độc quyền (Chỉ nhập tay)
                    </SelectItem>
                  </SelectContent>
                </Select>
              </FullWidthSelectBox>
            </Stack>
          </FormTwoColGrid>

          <FormTwoColGrid>
            <Stack gap="xs">
              <Label>Kiểu giảm giá</Label>
              <FullWidthSelectBox>
                <Select
                  value={discountType}
                  onValueChange={(val) =>
                    setDiscountType(val === "FIXED" ? "FIXED" : "PERCENT")
                  }
                >
                  <SelectTrigger>
                    <SelectValue>
                      {discountType === "PERCENT"
                        ? "Theo phần trăm (%)"
                        : "Số tiền cố định (VND)"}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="PERCENT">Theo phần trăm (%)</SelectItem>
                    <SelectItem value="FIXED">Số tiền cố định (VND)</SelectItem>
                  </SelectContent>
                </Select>
              </FullWidthSelectBox>
            </Stack>

            <Stack gap="xs">
              <Label htmlFor="v-val">
                Giá trị giảm ({discountType === "PERCENT" ? "%" : "VND"})
              </Label>
              <Input
                id="v-val"
                type="number"
                min="1"
                aria-invalid={Boolean(fieldErrors.get("discountValue"))}
                placeholder="Nhập mức giảm..."
                value={discountValue}
                onChange={(e) => {
                  setDiscountValue(e.target.value);
                  clearFieldError("discountValue");
                }}
              />
              <FormFieldError message={fieldErrors.get("discountValue")} />
            </Stack>
          </FormTwoColGrid>

          <FormTwoColGrid>
            {discountType === "PERCENT" ? (
              <Stack gap="xs">
                <Label htmlFor="v-cap">Giảm tối đa (VND)</Label>
                <Input
                  id="v-cap"
                  type="number"
                  min="1000"
                  step="1000"
                  aria-invalid={Boolean(fieldErrors.get("maxDiscount"))}
                  placeholder="Nhập mức trần (nếu có)..."
                  value={maxDiscount}
                  onChange={(e) => {
                    setMaxDiscount(e.target.value);
                    clearFieldError("maxDiscount");
                  }}
                />
                <FormFieldError message={fieldErrors.get("maxDiscount")} />
              </Stack>
            ) : (
              <Stack gap="xs">
                <Label htmlFor="v-lim">Giới hạn lượt sử dụng</Label>
                <Input
                  id="v-lim"
                  type="number"
                  min="1"
                  aria-invalid={Boolean(fieldErrors.get("usageLimit"))}
                  placeholder="Nhập số lượt tối đa..."
                  value={usageLimit}
                  onChange={(e) => {
                    setUsageLimit(e.target.value);
                    clearFieldError("usageLimit");
                  }}
                />
                <FormFieldError message={fieldErrors.get("usageLimit")} />
              </Stack>
            )}

            <Stack gap="xs">
              <Label htmlFor="v-min">Đơn tối thiểu (VND)</Label>
              <Input
                id="v-min"
                type="number"
                min="0"
                step="1000"
                aria-invalid={Boolean(fieldErrors.get("minOrder"))}
                placeholder="Nhập giá trị đơn tối thiểu..."
                value={minOrder}
                onChange={(e) => {
                  setMinOrder(e.target.value);
                  clearFieldError("minOrder");
                }}
              />
              <FormFieldError message={fieldErrors.get("minOrder")} />
            </Stack>
          </FormTwoColGrid>

          {discountType === "PERCENT" ? (
            <Stack gap="xs">
              <Label htmlFor="v-lim-pct">Giới hạn lượt sử dụng</Label>
              <Input
                id="v-lim-pct"
                type="number"
                min="1"
                aria-invalid={Boolean(fieldErrors.get("usageLimit"))}
                placeholder="Nhập số lượt tối đa..."
                value={usageLimit}
                onChange={(e) => {
                  setUsageLimit(e.target.value);
                  clearFieldError("usageLimit");
                }}
              />
              <FormFieldError message={fieldErrors.get("usageLimit")} />
            </Stack>
          ) : null}

          <FormTwoColGrid>
            <Stack gap="xs">
              <Label htmlFor="v-from">Hiệu lực từ ngày</Label>
              <DatePickerField
                id="v-from"
                value={validFrom}
                invalid={Boolean(fieldErrors.get("validFrom"))}
                onChange={(next) => {
                  setValidFrom(next);
                  clearFieldError("validFrom");
                }}
              />
              <FormFieldError message={fieldErrors.get("validFrom")} />
            </Stack>
            <Stack gap="xs">
              <Label htmlFor="v-date">Hiệu lực đến ngày</Label>
              <DatePickerField
                id="v-date"
                value={validUntil}
                invalid={Boolean(fieldErrors.get("validUntil"))}
                onChange={(next) => {
                  setValidUntil(next);
                  clearFieldError("validUntil");
                }}
              />
              <FormFieldError message={fieldErrors.get("validUntil")} />
            </Stack>
          </FormTwoColGrid>
        </Stack>
      </CenteredFormDialog>
    </BackofficeLayout>
  );
}

export default PromotionsPage;
