import { PromotionFormDialog } from "@/src/components/promotions/PromotionFormDialog";
import { PromotionsTabsView } from "@/src/components/promotions/PromotionsTabsView";
import { usePromotionsController } from "@/src/components/promotions/usePromotionsController";

/** Marketing promotions & voucher analytics screen. */
function PromotionsPage(): React.JSX.Element {
  const ctrl = usePromotionsController();
  return (
    <>
      <PromotionsTabsView ctrl={ctrl} />
      <PromotionFormDialog ctrl={ctrl} />
    </>
  );
}

export default PromotionsPage;
