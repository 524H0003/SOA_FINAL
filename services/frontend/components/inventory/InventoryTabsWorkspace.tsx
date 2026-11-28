import { AlertTriangle, ArrowRight } from "lucide-react";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  InlineRow,
  LargeTabsBox,
  ScrollRow,
  Stack,
} from "@/components/layout/LayoutPrimitives";
import { computeAvailableStock } from "@/src/services/RealRestaurantService";
import type {
  Ingredient,
  PurchaseOrder,
  Supplier,
  WasteDisposalRecord,
} from "@/src/types/restaurant";
import { InventoryBomStocktakeSection } from "./InventoryBomStocktakeSection";
import { InventoryProcurementSection } from "./InventoryProcurementSection";
import { InventoryStockSection } from "./InventoryStockSection";
import { InventoryWasteSection } from "./InventoryWasteSection";
import type { StocktakeGroup } from "./inventoryHelpers";

/** Props for InventoryTabsWorkspace. */
export interface InventoryTabsWorkspaceProps {
  /** Active branch display name. */
  readonly activeBranchName: string;
  /** Low-stock branch ingredients triggering alert banner. */
  readonly lowStockItems: readonly Ingredient[];
  /** Active tabs key. */
  readonly activeTab: string;
  /** Tab change handler. */
  readonly onTabChange: (tab: string) => void;
  /** Count of PENDING purchase orders. */
  readonly pendingPoCount: number;
  /** Current stock search query. */
  readonly query: string;
  /** Stock search query updater. */
  readonly onQueryChange: (val: string) => void;
  /** Grouped stock ingredients. */
  readonly stockGroups: readonly StocktakeGroup[];
  /** Collapsed stock group names. */
  readonly collapsedStockGroups: ReadonlySet<string>;
  /** Toggles stock group collapse. */
  readonly onToggleStockGroup: (name: string) => void;
  /** Pending PO qty map by ingredient id. */
  readonly pendingQtyByIngredient: ReadonlyMap<string, number>;
  /** Opens create ingredient view. */
  readonly onOpenCreateIngredientModal: () => void;
  /** Opens create PO view with optional preselected ingredient ids. */
  readonly onOpenCreatePoModal: (presetIds?: readonly string[]) => void;
  /** Branch purchase orders. */
  readonly branchPurchaseOrders: readonly PurchaseOrder[];
  /** Signed suppliers list. */
  readonly suppliers: readonly Supplier[];
  /** Opens add supplier dialog. */
  readonly onOpenCreateSupplierModal: () => void;
  /** Opens goods receipt dialog for a PO. */
  readonly onOpenReceivePoModal: (po: PurchaseOrder) => void;
  /** Cancels a PENDING PO. */
  readonly onCancelPo: (poId: string) => void;
  /** Branch ingredients list. */
  readonly branchIngredients: readonly Ingredient[];
  /** Branch waste records. */
  readonly branchWasteRecords: readonly WasteDisposalRecord[];
  /** Records waste disposal handler. */
  readonly onRecordWaste: (payload: {
    readonly ingredientId: string;
    readonly quantity: number;
    readonly reasonCategory: string;
    readonly reasonDetail: string;
  }) => Promise<boolean>;
  /** Grouped ingredients for stocktake tab. */
  readonly stocktakeGroups: readonly StocktakeGroup[];
  /** Collapsed stocktake group names. */
  readonly collapsedGroups: ReadonlySet<string>;
  /** Toggles stocktake group collapse. */
  readonly onToggleStocktakeGroup: (name: string) => void;
  /** Map of counted stocktake input strings. */
  readonly countedInputs: ReadonlyMap<string, string>;
  /** Updates counted quantity string for an ingredient. */
  readonly onUpdateCountInput: (ingId: string, val: string) => void;
  /** Number of saved stocktake history entries. */
  readonly branchStocktakeHistoryCount: number;
  /** Opens stocktake history modal. */
  readonly onOpenHistoryModal: () => void;
  /** Finalizes end-of-day stocktake. */
  readonly onFinalizeStocktake: () => void;
}

/** Main Inventory tabbed workspace extracted from InventoryPage. */
export function InventoryTabsWorkspace({
  activeBranchName,
  lowStockItems,
  activeTab,
  onTabChange,
  pendingPoCount,
  query,
  onQueryChange,
  stockGroups,
  collapsedStockGroups,
  onToggleStockGroup,
  pendingQtyByIngredient,
  onOpenCreateIngredientModal,
  onOpenCreatePoModal,
  branchPurchaseOrders,
  suppliers,
  onOpenCreateSupplierModal,
  onOpenReceivePoModal,
  onCancelPo,
  branchIngredients,
  branchWasteRecords,
  onRecordWaste,
  stocktakeGroups,
  collapsedGroups,
  onToggleStocktakeGroup,
  countedInputs,
  onUpdateCountInput,
  branchStocktakeHistoryCount,
  onOpenHistoryModal,
  onFinalizeStocktake,
}: InventoryTabsWorkspaceProps): React.JSX.Element {
  return (
    <Stack gap="lg">
      {lowStockItems.length > 0 ? (
        <Alert variant="destructive">
          <AlertTriangle />
          <AlertTitle>
            Cảnh báo {lowStockItems.length} nguyên liệu sắp hết tại{" "}
            {activeBranchName || "chi nhánh"}
          </AlertTitle>
          <AlertDescription>
            <InlineRow justify="between">
              <span>
                {lowStockItems
                  .map(
                    (i) =>
                      `${i.name} (còn ${computeAvailableStock(i)} ${i.unit})`,
                  )
                  .join(" · ")}
              </span>
              <Button
                size="sm"
                variant="destructive"
                onClick={() =>
                  onOpenCreatePoModal(lowStockItems.map((i) => i.id))
                }
              >
                Lập phiếu đặt hàng ngay
                <ArrowRight />
              </Button>
            </InlineRow>
          </AlertDescription>
        </Alert>
      ) : null}

      <LargeTabsBox>
        <Tabs value={activeTab} onValueChange={onTabChange}>
          <ScrollRow>
            <TabsList>
              <TabsTrigger value="stock">
                Tồn kho
                {lowStockItems.length > 0 ? ` (${lowStockItems.length})` : ""}
              </TabsTrigger>
              <TabsTrigger value="procurement">
                Nhập hàng NCC
                {pendingPoCount > 0 ? ` (${pendingPoCount})` : ""}
              </TabsTrigger>
              <TabsTrigger value="waste">Xuất hủy / Hao hụt</TabsTrigger>
              <TabsTrigger value="stocktake">Kiểm kê cuối ngày</TabsTrigger>
            </TabsList>
          </ScrollRow>

          <InventoryStockSection
            query={query}
            onQueryChange={onQueryChange}
            stockGroups={stockGroups}
            collapsedStockGroups={collapsedStockGroups}
            onToggleGroup={onToggleStockGroup}
            pendingQtyByIngredient={pendingQtyByIngredient}
            onOpenCreateIngredientModal={onOpenCreateIngredientModal}
            onOpenCreatePoModal={onOpenCreatePoModal}
          />
          <InventoryProcurementSection
            branchPurchaseOrders={branchPurchaseOrders}
            suppliers={suppliers}
            onOpenCreateSupplierModal={onOpenCreateSupplierModal}
            onOpenCreatePoModal={() => onOpenCreatePoModal()}
            onOpenReceivePoModal={onOpenReceivePoModal}
            onCancelPo={onCancelPo}
          />
          <InventoryWasteSection
            branchIngredients={branchIngredients}
            wasteRecords={branchWasteRecords}
            onRecordWaste={onRecordWaste}
          />
          <InventoryBomStocktakeSection
            stocktakeGroups={stocktakeGroups}
            collapsedGroups={collapsedGroups}
            onToggleGroup={onToggleStocktakeGroup}
            countedInputs={countedInputs}
            onUpdateCountInput={onUpdateCountInput}
            branchStocktakeHistoryCount={branchStocktakeHistoryCount}
            onOpenHistoryModal={onOpenHistoryModal}
            onFinalizeStocktake={onFinalizeStocktake}
          />
        </Tabs>
      </LargeTabsBox>
    </Stack>
  );
}
