import {
  InventoryBomDialog,
  InventoryStocktakeHistoryDialog,
  InventorySupplierDialog,
} from "@/components/inventory";
import type { Ingredient } from "@/src/types/restaurant";
import type { MenuItem } from "@/src/types/restaurant";

/** Props for supplier, BOM, and stocktake history dialogs. */
export interface InventoryCatalogDialogsProps {
  /** Active branch display name. */
  readonly activeBranchName: string;
  /** Clears a field error from a Map state setter. */
  readonly clearFieldError: (
    setter: React.Dispatch<React.SetStateAction<Map<string, string>>>,
    key: string,
  ) => void;
  /** Supplier modal open state. */
  readonly supModalOpen: boolean;
  /** Supplier modal open setter. */
  readonly setSupModalOpen: (open: boolean) => void;
  /** Supplier name. */
  readonly supName: string;
  /** Supplier name setter. */
  readonly setSupName: (v: string) => void;
  /** Supplier contract code. */
  readonly supContract: string;
  /** Supplier contract setter. */
  readonly setSupContract: (v: string) => void;
  /** Supplier phone. */
  readonly supPhone: string;
  /** Supplier phone setter. */
  readonly setSupPhone: (v: string) => void;
  /** Supplier category. */
  readonly supCategory: string;
  /** Supplier category setter. */
  readonly setSupCategory: (v: string) => void;
  /** Supplier form errors. */
  readonly supErrors: ReadonlyMap<string, string>;
  /** Supplier errors setter. */
  readonly setSupErrors: React.Dispatch<
    React.SetStateAction<Map<string, string>>
  >;
  /** Supplier submit handler. */
  readonly onCreateSupplier: () => void;
  /** BOM modal open state. */
  readonly bomModalOpen: boolean;
  /** BOM modal open setter. */
  readonly setBomModalOpen: (open: boolean) => void;
  /** Selected BOM dish. */
  readonly bomDish: MenuItem | undefined;
  /** BOM ingredient id. */
  readonly bomIngId: string;
  /** BOM ingredient id setter. */
  readonly setBomIngId: (v: string) => void;
  /** Whether editing an existing BOM row. */
  readonly bomEditingExisting: boolean;
  /** Selected BOM ingredient object. */
  readonly selectedBomIngredient: Ingredient | undefined;
  /** Available ingredients pool for BOM. */
  readonly bomIngredientPool: readonly Ingredient[];
  /** BOM quantity input. */
  readonly bomQty: string;
  /** BOM quantity setter. */
  readonly setBomQty: (v: string) => void;
  /** BOM form errors. */
  readonly bomErrors: ReadonlyMap<string, string>;
  /** BOM errors setter. */
  readonly setBomErrors: React.Dispatch<
    React.SetStateAction<Map<string, string>>
  >;
  /** BOM submit handler. */
  readonly onSaveBomLine: () => void;
  /** Stocktake history modal open state. */
  readonly historyModalOpen: boolean;
  /** Stocktake history modal open setter. */
  readonly setHistoryModalOpen: (open: boolean) => void;
  /** Branch stocktake history records. */
  readonly branchStocktakeHistory: readonly StocktakeRecord[];
}

/** Renders Supplier, BOM, and Stocktake History modals. */
export function InventoryCatalogDialogs(
  p: InventoryCatalogDialogsProps,
): React.JSX.Element {
  const {
    activeBranchName,
    clearFieldError,
    supModalOpen,
    setSupModalOpen,
    supName,
    setSupName,
    supContract,
    setSupContract,
    supPhone,
    setSupPhone,
    supCategory,
    setSupCategory,
    supErrors,
    setSupErrors,
    onCreateSupplier,
    bomModalOpen,
    setBomModalOpen,
    bomDish,
    bomIngId,
    setBomIngId,
    bomEditingExisting,
    selectedBomIngredient,
    bomIngredientPool,
    bomQty,
    setBomQty,
    bomErrors,
    setBomErrors,
    onSaveBomLine,
    historyModalOpen,
    setHistoryModalOpen,
    branchStocktakeHistory,
  } = p;

  return (
    <>
      <InventorySupplierDialog
        clearFieldError={clearFieldError}
        supModalOpen={supModalOpen}
        setSupModalOpen={setSupModalOpen}
        supName={supName}
        setSupName={setSupName}
        supContract={supContract}
        setSupContract={setSupContract}
        supPhone={supPhone}
        setSupPhone={setSupPhone}
        supCategory={supCategory}
        setSupCategory={setSupCategory}
        supErrors={supErrors}
        setSupErrors={setSupErrors}
        onCreateSupplier={onCreateSupplier}
      />
      <InventoryBomDialog
        clearFieldError={clearFieldError}
        bomModalOpen={bomModalOpen}
        setBomModalOpen={setBomModalOpen}
        bomDish={bomDish}
        bomIngId={bomIngId}
        setBomIngId={setBomIngId}
        bomEditingExisting={bomEditingExisting}
        selectedBomIngredient={selectedBomIngredient}
        bomIngredientPool={bomIngredientPool}
        bomQty={bomQty}
        setBomQty={setBomQty}
        bomErrors={bomErrors}
        setBomErrors={setBomErrors}
        onSaveBomLine={onSaveBomLine}
      />
      <InventoryStocktakeHistoryDialog
        historyModalOpen={historyModalOpen}
        setHistoryModalOpen={setHistoryModalOpen}
        activeBranchName={activeBranchName}
        branchStocktakeHistory={branchStocktakeHistory}
      />
    </>
  );
}

// Re-export types for backward compatibility
export type { InventoryIngredientCreateViewProps } from "./InventoryIngredientCreateView";
export { InventoryIngredientCreateView } from "./InventoryIngredientCreateView";
