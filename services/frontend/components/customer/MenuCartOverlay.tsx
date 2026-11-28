import { Separator } from "@/components/ui/separator";
import {
  AddMoreDishesButton,
  CartItemCard,
  EmptyCartView,
  FullPageCartBody,
  FullPageCartFooter,
  FullPageCartHeader,
  FullPageCartView,
  InlineRow,
  MetricValue,
  Stack,
} from "@/components/layout/LayoutPrimitives";
import type { CartItem, MenuItem } from "@/src/types/restaurant";
import { formatVnd } from "@/src/utils/formatters";

/** Props for MenuCartOverlay. */
export interface MenuCartOverlayProps {
  /** Controls full-page cart overlay visibility. */
  readonly open: boolean;
  /** Seated table display number. */
  readonly tableNumber: string;
  /** Active cart draft items. */
  readonly cart: readonly CartItem[];
  /** Catalog items for fallback image lookup. */
  readonly menuItems: readonly MenuItem[];
  /** Computed subtotal in VND. */
  readonly subtotal: number;
  /** Closes cart overlay back to menu. */
  readonly onClose: () => void;
  /** Empties cart completely. */
  readonly onClearCart: () => void;
  /** Adjusts cart line quantity by delta. */
  readonly onUpdateQty: (lineKey: string, delta: number) => void;
  /** Removes a cart line item. */
  readonly onRemoveItem: (lineKey: string) => void;
  /** Submits order round to kitchen. */
  readonly onSubmitOrder: () => void;
}

/** Full-page customer cart drawer overlay extracted from MenuPage. */
export function MenuCartOverlay({
  open,
  tableNumber,
  cart,
  menuItems,
  subtotal,
  onClose,
  onClearCart,
  onUpdateQty,
  onRemoveItem,
  onSubmitOrder,
}: MenuCartOverlayProps): React.JSX.Element {
  return (
    <FullPageCartView open={open}>
      <FullPageCartHeader
        tableNumber={tableNumber}
        itemCount={cart.length}
        onClose={onClose}
        onClearCart={onClearCart}
      />

      <FullPageCartBody>
        {cart.length === 0 ? (
          <EmptyCartView onExploreMenu={onClose} />
        ) : (
          <>
            <Stack gap="sm">
              {cart.map((item) => (
                <CartItemCard
                  key={item.lineKey}
                  name={item.name}
                  modifierName={item.modifierName}
                  note={item.note}
                  unitPriceText={formatVnd(item.unitPrice)}
                  totalPriceText={formatVnd(item.unitPrice * item.quantity)}
                  quantity={item.quantity}
                  imageUrl={
                    item.imageUrl ??
                    menuItems.find((d) => d.id === item.menuItemId)?.imageUrl
                  }
                  onDecrease={() => onUpdateQty(item.lineKey, -1)}
                  onIncrease={() => onUpdateQty(item.lineKey, 1)}
                  onRemove={() => onRemoveItem(item.lineKey)}
                />
              ))}
            </Stack>

            <AddMoreDishesButton onClick={onClose} />

            <Separator />

            <Stack gap="xs">
              <InlineRow justify="between">
                <span>Tạm tính lượt gửi bếp này</span>
                <MetricValue>{formatVnd(subtotal)}</MetricValue>
              </InlineRow>
            </Stack>
          </>
        )}
      </FullPageCartBody>

      {cart.length > 0 ? (
        <FullPageCartFooter
          primaryText={`Gửi đơn xuống bếp · ${formatVnd(subtotal)}`}
          onClick={onSubmitOrder}
        />
      ) : null}
    </FullPageCartView>
  );
}
