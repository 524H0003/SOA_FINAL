import { OrdersMainView } from "@/src/components/orders/OrdersMainView";
import { useOrdersController } from "@/src/components/orders/useOrdersController";

/**
 * Customer order tracking and checkout screen.
 */
function OrdersPage(): React.JSX.Element {
  const ctrl = useOrdersController();
  return <OrdersMainView ctrl={ctrl} />;
}

export default OrdersPage;