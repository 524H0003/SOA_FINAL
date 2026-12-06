import { useState } from "react";

import { toast } from "@/src/components/layout/PillToaster";
import { useRestaurant } from "@/src/context/RestaurantContext";
import { restaurantService } from "@/src/services/RealRestaurantService";
import { type Voucher } from "@/src/types/restaurant";

/** Formats YYYY-MM-DD date string into DD/MM/YYYY Vietnamese format. */
export function formatDateVn(ymd: string): string {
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
export function getVoucherHealthLabel(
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
export function usePromotionsController() {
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

  return {
    state,
    refreshState,
    query,
    setQuery,
    modalOpen,
    setModalOpen,
    editingCode,
    code,
    setCode,
    campaignName,
    setCampaignName,
    branchScope,
    setBranchScope,
    visibilityMode,
    setVisibilityMode,
    discountType,
    setDiscountType,
    discountValue,
    setDiscountValue,
    maxDiscount,
    setMaxDiscount,
    minOrder,
    setMinOrder,
    usageLimit,
    setUsageLimit,
    validFrom,
    setValidFrom,
    validUntil,
    setValidUntil,
    fieldErrors,
    setFieldErrors,
    todayYmd,
    discountSumByCode,
    filteredVouchers,
    clearFieldError,
    openVoucherModal,
    handleSaveVoucher,
    handleDeleteVoucher,
  };
}
/** Promotion tab controller type shared by the promotions views. */
export type PromotionsController = ReturnType<typeof usePromotionsController>;
