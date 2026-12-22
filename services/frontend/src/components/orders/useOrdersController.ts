import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";

import { type ConsolidatedBillItem } from "@/src/components/layout/LayoutPrimitives";
import { toast } from "@/src/components/layout/PillToaster";
import { useRestaurant } from "@/src/context/RestaurantContext";
import { useResolvedSession } from "@/src/components/menu/useResolvedSession";
import { restaurantService } from "@/src/services/restaurantService";
import {
  createSepayQr,
  formatPaymentErrorMessage,
  pollSepayStatus,
} from "@/src/services/sepayApi";
import { formatVnd } from "@/src/utils/formatters";

/** Controller hook for customer order tracking and checkout. */
export function useOrdersController() {
  const navigate = useNavigate();
  const { state, activeQrToken, clearActiveQrToken, refreshState } =
    useRestaurant();

  const [isCheckoutView, setIsCheckoutView] = useState<boolean>(false);
  const [sessionVoucherCode, setSessionVoucherCode] = useState<string | null>(
    null,
  );
  const [voucherModalOpen, setVoucherModalOpen] = useState<boolean>(false);
  const [voucherInput, setVoucherInput] = useState<string>("");

  const [rating, setRating] = useState<number>(0);
  const [feedback, setFeedback] = useState<string>("");
  const [customerName, setCustomerName] = useState<string>("");
  const [customerPhone, setCustomerPhone] = useState<string>("");
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [selectedTip, setSelectedTip] = useState<number>(0);
  const [paymentMethod, setPaymentMethod] = useState<"QR" | "CASH">("QR");
  const [serviceCallOpen, setServiceCallOpen] = useState<boolean>(false);
  const [qrImageUrl, setQrImageUrl] = useState<string | null>(null);
  const [isLoadingQr, setIsLoadingQr] = useState<boolean>(false);
  const [isConfirmingSePay, setIsConfirmingSePay] = useState<boolean>(false);
  const [qrNonce, setQrNonce] = useState<number>(0);
  const [isSubmittingReview, setIsSubmittingReview] = useState<boolean>(false);
  const [reviewSubmitted, setReviewSubmitted] = useState<boolean>(false);

  const resolvedSession = useResolvedSession(activeQrToken, state.tables);
  const activeTable =
    (resolvedSession
      ? state.tables.find((t) => t.id === resolvedSession.table.id)
      : undefined) ?? resolvedSession?.table;
  const activeSessionId = resolvedSession?.session.id ?? null;

  const sessionOrders = activeSessionId
    ? state.orders.filter((o) => o.sessionId === activeSessionId)
    : [];

  const activeOrders = sessionOrders.filter((o) => o.status !== "CANCELLED");

  const consolidatedItems = useMemo(() => {
    const map = new Map<string, ConsolidatedBillItem>();
    for (const ord of activeOrders) {
      for (const line of ord.lines) {
        const key = `${line.name}::${line.modifierName}::${line.unitPrice}`;
        const prev = map.get(key);
        if (prev) {
          map.set(key, {
            ...prev,
            quantity: prev.quantity + line.quantity,
            lineTotal: prev.lineTotal + line.unitPrice * line.quantity,
          });
        } else {
          map.set(key, {
            name: line.name,
            modifierName: line.modifierName,
            unitPrice: line.unitPrice,
            quantity: line.quantity,
            lineTotal: line.unitPrice * line.quantity,
          });
        }
      }
    }
    return Array.from(map.values());
  }, [activeOrders]);

  const sessionSubtotal = consolidatedItems.reduce(
    (sum, item) => sum + item.lineTotal,
    0,
  );

  const voucherEval = restaurantService.evaluateVoucher(
    state.vouchers,
    sessionVoucherCode,
    sessionSubtotal,
    activeTable?.branchId,
  );
  const sessionDiscount = voucherEval.discountAmount;
  const sessionTotal = Math.max(0, sessionSubtotal - sessionDiscount);
  const totalWithTip = sessionTotal + selectedTip;

  const isSessionPaid =
    activeOrders.length > 0 &&
    activeOrders.every((o) => o.paymentStatus !== "UNPAID");

  const todayYmd = new Date().toISOString().slice(0, 10);
  const activeVouchers = state.vouchers.filter(
    (v) =>
      v.isActive &&
      v.isPublic !== false &&
      (!v.validFrom || todayYmd >= v.validFrom) &&
      todayYmd <= v.validUntil &&
      (!v.branchId || !activeTable || v.branchId === activeTable.branchId) &&
      v.heldCount + v.consumedCount < v.usageLimit,
  );

  /** Cancels an unconfirmed pending order round and frees held stock. */
  async function handleCancelOrder(orderId: string): Promise<void> {
    const res = await restaurantService.cancelOrder(orderId);
    refreshState();
    if (res.ok) {
      toast.info(res.message);
    } else {
      toast.error(res.message);
    }
  }

  /** Applies typed or chosen voucher code to active table session. */
  function handleApplyVoucher(codeToApply: string): void {
    const evalRes = restaurantService.evaluateVoucher(
      state.vouchers,
      codeToApply,
      sessionSubtotal,
      activeTable?.branchId,
    );
    if (!evalRes.ok) {
      toast.error(evalRes.message);
      return;
    }
    setSessionVoucherCode(evalRes.appliedCode);
    setVoucherInput(evalRes.appliedCode ?? "");
  }

  /** Pays all orders for this dining table session via online QR. */
  async function handleConfirmSessionPayment(): Promise<void> {
    if (!activeSessionId) {
      return;
    }
    const res = await restaurantService.paySessionOrders(
      activeSessionId,
      "PAID_ONLINE",
      sessionVoucherCode,
      selectedTip,
    );
    refreshState();
    if (!res.ok) {
      toast.error(res.message);
    }
  }

  const confirmPaymentRef = useRef(handleConfirmSessionPayment);
  confirmPaymentRef.current = handleConfirmSessionPayment;

  useEffect(() => {
    if (
      !isCheckoutView ||
      isSessionPaid ||
      paymentMethod !== "QR" ||
      !activeSessionId ||
      totalWithTip <= 0
    ) {
      setQrImageUrl(null);
      setIsLoadingQr(false);
      return undefined;
    }

    let cancelled = false;
    let pollTimer: number | null = null;
    let confirmTimer: number | null = null;
    setIsLoadingQr(true);
    setQrImageUrl(null);

    void createSepayQr(
      activeSessionId,
      totalWithTip,
      selectedTip,
      sessionVoucherCode,
    )
      .then((created) => {
        if (cancelled) {
          return;
        }
        if (!created.accountNumber) {
          toast.error(
            "Chưa cấu hình SEPAY_ACCOUNT_NUMBER trong payment-service.",
          );
          setIsLoadingQr(false);
          return;
        }
        setQrImageUrl(created.qrUrl);
        setIsLoadingQr(false);
        pollTimer = window.setInterval(() => {
          void pollSepayStatus(created.paymentId).then((st) => {
            if (st === "completed" && !cancelled) {
              if (pollTimer !== null) {
                window.clearInterval(pollTimer);
                pollTimer = null;
              }
              setIsConfirmingSePay(true);
              confirmPaymentRef.current();
              confirmTimer = window.setInterval(() => {
                if (!cancelled) {
                  refreshState();
                }
              }, 3000);
            }
          });
        }, 3000);
      })
      .catch((err: unknown) => {
        if (cancelled) {
          return;
        }
        setIsLoadingQr(false);
        const rawMsg =
          err instanceof Error
            ? err.message
            : "Không kết nối được dịch vụ thanh toán.";
        toast.error(
          formatPaymentErrorMessage(
            rawMsg,
            "Không tạo được mã VietQR. Vui lòng thử lại.",
          ),
        );
      });

    return () => {
      cancelled = true;
      setIsConfirmingSePay(false);
      if (pollTimer !== null) {
        window.clearInterval(pollTimer);
      }
      if (confirmTimer !== null) {
        window.clearInterval(confirmTimer);
      }
    };
  }, [
    isCheckoutView,
    isSessionPaid,
    paymentMethod,
    activeSessionId,
    totalWithTip,
    qrNonce,
  ]);

  /** Opens checkout only when all active KDS orders are completed. */
  function handleOpenCheckout(): void {
    if (activeOrders.some((o) => o.status !== "COMPLETED")) {
      toast.error(
        "Bàn còn đơn chưa hoàn tất trên KDS. Vui lòng chờ bếp ra đủ món trước khi thanh toán.",
      );
      return;
    }
    setIsCheckoutView(true);
  }

  /** Retries generating VietQR code when creation fails. */
  function handleRetryQr(): void {
    setQrNonce((n) => n + 1);
  }

  /** Calls service staff to handle cash payment at table or front desk. */
  async function handleRequestCashPayment(): Promise<void> {
    if (!activeTable) {
      return;
    }
    const tipMsg =
      selectedTip > 0 ? ` (kèm tip ${formatVnd(selectedTip)})` : "";
    const res = await restaurantService.createServiceCall(
      activeTable.branchId,
      activeTable.tableNumber,
      `Yêu cầu thanh toán tiền mặt tại bàn${tipMsg}`,
    );
    refreshState();
    if (res.ok) {
      toast.success("Đã báo nhân viên phục vụ mang hóa đơn đến bàn!");
    } else {
      toast.error(res.message);
    }
  }

  /** Validates and submits customer review independently of payment method. */
  async function submitReviewIfValid(requireSelection: boolean): Promise<boolean> {
    if (!activeTable || reviewSubmitted) {
      return true;
    }
    const hasFeedback =
      rating > 0 || feedback.trim().length > 0 || selectedTags.length > 0;
    if (!hasFeedback) {
      if (requireSelection) {
        toast.error("Vui lòng chọn số sao hoặc nhập góp ý trước khi gửi.");
        return false;
      }
      return true;
    }
    const effectiveRating = rating > 0 ? rating : 5;
    const cleanPhone = customerPhone.trim();
    const isValidVnPhone = /^(03|05|07|08|09)\d{8}$/.test(cleanPhone);
    if (effectiveRating <= 3) {
      if (!customerName.trim() || !cleanPhone) {
        toast.error(
          "Vui lòng nhập họ tên và số điện thoại để nhà hàng liên hệ hỗ trợ.",
        );
        return false;
      }
      if (!isValidVnPhone) {
        toast.error(
          "Số điện thoại không đúng định dạng di động Việt Nam (10 chữ số, đầu 03/05/07/08/09).",
        );
        return false;
      }
    } else if (cleanPhone.length > 0 && !isValidVnPhone) {
      toast.error(
        "Số điện thoại không đúng định dạng di động Việt Nam (10 chữ số, đầu 03/05/07/08/09).",
      );
      return false;
    }
    setIsSubmittingReview(true);
    try {
      const reviewRes = await restaurantService.submitCustomerReview({
        branchId: activeTable.branchId,
        tableNumber: activeTable.tableNumber,
        customerName: customerName.trim() || undefined,
        customerPhone: cleanPhone || undefined,
        rating: effectiveRating,
        topic: selectedTags[0] ?? "Trải nghiệm chung",
        comment: feedback,
      });
      if (!reviewRes.ok) {
        toast.error(reviewRes.message);
        return false;
      }
      setReviewSubmitted(true);
      if (requireSelection) {
        toast.success("Cảm ơn quý khách đã gửi đánh giá!");
        refreshState();
      }
      return true;
    } finally {
      setIsSubmittingReview(false);
    }
  }

  /** Standalone submit handler for customer reviews (TC-045 cash flow). */
  async function handleSubmitReview(): Promise<void> {
    await submitReviewIfValid(true);
  }

  /** Completes dining session, frees table, and releases device session. */
  async function handleFinishTableSession(): Promise<void> {
    if (!activeTable) {
      return;
    }
    const reviewOk = await submitReviewIfValid(false);
    if (!reviewOk) {
      return;
    }
    const res = await restaurantService.closeTableSession(activeTable.id);
    if (res.ok) {
      clearActiveQrToken();
      refreshState();
      navigate("/");
    } else {
      refreshState();
      toast.error(res.message);
    }
  }

  /** Toggles compliment tag selection. */
  function handleToggleTag(tag: string): void {
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag],
    );
  }

  return {
    navigate,
    state,
    activeQrToken,
    clearActiveQrToken,
    refreshState,
    isCheckoutView,
    setIsCheckoutView,
    handleOpenCheckout,
    sessionVoucherCode,
    setSessionVoucherCode,
    voucherModalOpen,
    setVoucherModalOpen,
    voucherInput,
    setVoucherInput,
    rating,
    setRating,
    feedback,
    setFeedback,
    customerName,
    setCustomerName,
    customerPhone,
    setCustomerPhone,
    selectedTags,
    selectedTip,
    setSelectedTip,
    paymentMethod,
    setPaymentMethod,
    serviceCallOpen,
    setServiceCallOpen,
    resolvedSession,
    activeTable,
    activeSessionId,
    sessionOrders,
    activeOrders,
    consolidatedItems,
    sessionSubtotal,
    voucherEval,
    sessionDiscount,
    sessionTotal,
    totalWithTip,
    qrImageUrl,
    isLoadingQr,
    isConfirmingSePay,
    isSessionPaid,
    activeVouchers,
    handleCancelOrder,
    handleApplyVoucher,
    handleRetryQr,
    handleConfirmSessionPayment,
    handleRequestCashPayment,
    handleSubmitReview,
    isSubmittingReview,
    reviewSubmitted,
    handleFinishTableSession,
    handleToggleTag,
  };
}

/** Return type of useOrdersController. */
export type OrdersController = ReturnType<typeof useOrdersController>;
