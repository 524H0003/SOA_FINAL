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
import { PromotionAnalyticsTab } from "@/components/promotions/PromotionAnalyticsTab";
import { PromotionVoucherDialog } from "@/components/promotions/PromotionVoucherDialog";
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
                                        {v.validFrom
                                          ? formatDateVn(v.validFrom)
                                          : "Không giới hạn"}{" "}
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

              <PromotionAnalyticsTab
                vouchers={state.vouchers}
                discountSumByCode={discountSumByCode}
                todayYmd={todayYmd}
              />
            </Tabs>
          </LargeTabsBox>
        </Stack>
      </PageContainer>

      <PromotionVoucherDialog
        open={modalOpen}
        onOpenChange={setModalOpen}
        editingCode={editingCode}
        branches={state.branches}
        code={code}
        campaignName={campaignName}
        branchScope={branchScope}
        visibilityMode={visibilityMode}
        discountType={discountType}
        discountValue={discountValue}
        maxDiscount={maxDiscount}
        minOrder={minOrder}
        usageLimit={usageLimit}
        validFrom={validFrom}
        validUntil={validUntil}
        fieldErrors={fieldErrors}
        onClearFieldError={clearFieldError}
        onCodeChange={setCode}
        onCampaignNameChange={setCampaignName}
        onBranchScopeChange={setBranchScope}
        onVisibilityModeChange={setVisibilityMode}
        onDiscountTypeChange={setDiscountType}
        onDiscountValueChange={setDiscountValue}
        onMaxDiscountChange={setMaxDiscount}
        onMinOrderChange={setMinOrder}
        onUsageLimitChange={setUsageLimit}
        onValidFromChange={setValidFrom}
        onValidUntilChange={setValidUntil}
        onSave={() => void handleSaveVoucher()}
      />
    </BackofficeLayout>
  );
}

export default PromotionsPage;
