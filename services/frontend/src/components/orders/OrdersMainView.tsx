import { BellRing } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Dialog, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { CustomerLayout } from "@/src/components/layout/CustomerLayout";
import {
  CheckoutPaymentSection,
  EmptyState,
  PageContainer,
  RestaurantRatingSection,
  ServiceRequestDialog,
  SessionBillCard,
  SpaciousVoucherDialogContent,
  Stack,
  TipSelectorGroup,
  UnifiedCheckoutExperienceCard,
  VoucherInputRow,
  VoucherTicketCard,
} from "@/src/components/layout/LayoutPrimitives";
import { toast } from "@/src/components/layout/PillToaster";
import { restaurantService } from "@/src/services/restaurantService";
import { formatVnd } from "@/src/utils/formatters";

import { type OrdersController } from "./useOrdersController";

/** Customer orders and checkout view. */
export function OrdersMainView({
  ctrl,
}: {
  /** Orders controller state and actions. */
  readonly ctrl: OrdersController;
}): React.JSX.Element {
  const {
    navigate,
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
    consolidatedItems,
    sessionSubtotal,
    sessionDiscount,
    sessionTotal,
    totalWithTip,
    qrImageUrl,
    isLoadingQr,
    isConfirmingSePay,
    isSessionPaid,
    activeVouchers,
    handleApplyVoucher,
    handleRetryQr,
    handleRequestCashPayment,
    handleSubmitReview,
    isSubmittingReview,
    reviewSubmitted,
    handleFinishTableSession,
    handleToggleTag,
  } = ctrl;
  if (!resolvedSession || !activeTable) {
    return (
      <CustomerLayout mode="standard" isSeated={false}>
        <PageContainer size="spacious">
          <EmptyState
            title="Chưa kết nối bàn ăn"
            description={
              "Vui lòng quét mã QR tại bàn do nhân viên cung cấp " +
              "để xem đơn hàng và thanh toán."
            }
            action={
              <Button size="lg" onClick={() => navigate("/menu")}>
                Xem thực đơn tham khảo
              </Button>
            }
          />
        </PageContainer>
      </CustomerLayout>
    );
  }

  const voucherDialog = (
    <Dialog
      open={voucherModalOpen}
      onOpenChange={(open) => {
        if (!open) {
          setVoucherModalOpen(false);
        }
      }}
    >
      <SpaciousVoucherDialogContent>
        <DialogHeader>
          <DialogTitle>Chọn mã ưu đãi</DialogTitle>
        </DialogHeader>

        <Stack gap="md">
          <VoucherInputRow
            value={voucherInput}
            onChange={setVoucherInput}
            onApply={() => {
              handleApplyVoucher(voucherInput);
              setVoucherModalOpen(false);
            }}
          />

          <Stack gap="xs">
            <Label>Danh sách ưu đãi khả dụng</Label>
            <Stack gap="xs">
              {activeVouchers.map((v) => {
                const isEligible = sessionSubtotal >= v.minOrderAmount;
                const discountDisplay =
                  v.discountType === "PERCENT"
                    ? `Giảm ${v.discountValue}%`
                    : `Giảm ${formatVnd(v.discountValue)}`;
                return (
                  <VoucherTicketCard
                    key={v.code}
                    code={v.code}
                    campaignName={v.campaignName}
                    conditionText={`Áp dụng cho đơn từ ${formatVnd(v.minOrderAmount)}`}
                    discountText={discountDisplay}
                    isEligible={isEligible}
                    isSelected={sessionVoucherCode === v.code}
                    missingAmountText={
                      !isEligible
                        ? formatVnd(v.minOrderAmount - sessionSubtotal)
                        : undefined
                    }
                    onApply={() => {
                      if (sessionVoucherCode === v.code) {
                        setSessionVoucherCode(null);
                      } else {
                        handleApplyVoucher(v.code);
                        setVoucherModalOpen(false);
                      }
                    }}
                  />
                );
              })}
            </Stack>
          </Stack>
        </Stack>
      </SpaciousVoucherDialogContent>
    </Dialog>
  );

  if (isCheckoutView || isSessionPaid) {
    return (
      <>
        <CustomerLayout
          mode="table-focus"
          focusTitle={
            activeTable
              ? `Thanh toán & Đánh giá · Bàn ${activeTable.tableNumber}`
              : "Thanh toán & Đánh giá"
          }
          onBack={!isSessionPaid ? () => setIsCheckoutView(false) : undefined}
        >
          <PageContainer size="spacious">
            <UnifiedCheckoutExperienceCard
              paymentSection={
                <CheckoutPaymentSection
                  tableNumber={activeTable?.tableNumber ?? "---"}
                  sessionId={activeSessionId ?? "---"}
                  subtotalText={formatVnd(sessionSubtotal)}
                  discountText={
                    sessionDiscount > 0 ? formatVnd(sessionDiscount) : undefined
                  }
                  voucherCode={sessionVoucherCode}
                  tipText={selectedTip > 0 ? formatVnd(selectedTip) : undefined}
                  totalAmountText={formatVnd(totalWithTip)}
                  qrImageUrl={qrImageUrl}
                  isLoadingQr={isLoadingQr}
                  isConfirmingSePay={isConfirmingSePay}
                  isPaid={isSessionPaid}
                  paymentMethod={paymentMethod}
                  onRetryQr={handleRetryQr}
                  tipSelector={
                    <TipSelectorGroup
                      selectedTip={selectedTip}
                      onSelectTip={setSelectedTip}
                    />
                  }
                  onMethodChange={setPaymentMethod}
                  onRequestCash={handleRequestCashPayment}
                  onFinishSession={handleFinishTableSession}
                  onBack={() => setIsCheckoutView(false)}
                />
              }
              ratingSection={
                <RestaurantRatingSection
                  rating={rating}
                  onRatingChange={setRating}
                  feedback={feedback}
                  onFeedbackChange={setFeedback}
                  customerName={customerName}
                  onCustomerNameChange={setCustomerName}
                  customerPhone={customerPhone}
                  onCustomerPhoneChange={setCustomerPhone}
                  selectedTags={selectedTags}
                  onToggleTag={handleToggleTag}
                  onSubmitReview={() => void handleSubmitReview()}
                  isSubmittingReview={isSubmittingReview}
                  reviewSubmitted={reviewSubmitted}
                />
              }
            />
          </PageContainer>
        </CustomerLayout>
        {voucherDialog}
      </>
    );
  }

  const ordersBadgeTitle = `Bàn ${activeTable.tableNumber}`;

  return (
    <CustomerLayout mode="standard" isSeated tableBadgeText={ordersBadgeTitle}>
      <PageContainer size="spacious">
        {sessionOrders.length === 0 ? (
          <EmptyState
            title="Bàn chưa có đơn gọi món nào"
            description="Hãy mở thực đơn Lẩu À la carte để chọn món cho bàn."
            action={
              <div className="flex flex-wrap items-center justify-center gap-2">
                <Button onClick={() => navigate("/menu")}>Vào Thực đơn</Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setServiceCallOpen(true)}
                >
                  <BellRing className="text-orange-600" />
                  Gọi phục vụ
                </Button>
              </div>
            }
          />
        ) : (
          <Stack gap="lg">
            <div className="flex justify-end">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setServiceCallOpen(true)}
              >
                <BellRing className="text-orange-600" />
                Gọi phục vụ
              </Button>
            </div>
            <SessionBillCard
              tableNumber={activeTable?.tableNumber ?? "---"}
              sessionId={activeSessionId ?? "---"}
              items={consolidatedItems}
              subtotalText={formatVnd(sessionSubtotal)}
              discountText={
                sessionDiscount > 0 ? formatVnd(sessionDiscount) : undefined
              }
              voucherCode={sessionVoucherCode}
              totalText={formatVnd(sessionTotal)}
              isPaid={isSessionPaid}
              onSelectVoucher={() => setVoucherModalOpen(true)}
              onCheckout={handleOpenCheckout}
            />
          </Stack>
        )}
      </PageContainer>

      {voucherDialog}

      <ServiceRequestDialog
        open={serviceCallOpen}
        onOpenChange={setServiceCallOpen}
        tableNumber={activeTable?.tableNumber ?? "---"}
        onSubmit={async (req) => {
          if (!activeTable) {
            return;
          }
          const res = await restaurantService.createServiceCall(
            activeTable.branchId,
            activeTable.tableNumber,
            req,
          );
          if (res.ok) {
            toast.success(res.message);
            refreshState();
          } else {
            toast.error(res.message);
          }
        }}
      />
    </CustomerLayout>
  );
}
