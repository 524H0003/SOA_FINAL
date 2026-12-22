import { TabsContent } from "@/components/ui/tabs";
import type { OrderRecord } from "@/src/types/restaurant";

import { ReportsNetRevenueSection } from "./ReportsNetRevenueSection";

/** Props for pure Revenue Report tab. */
export interface ReportsRevenueTabProps {
  /** Active branch identifier. */
  readonly activeBranchId: string;
  /** Branch and chain orders. */
  readonly orders: readonly OrderRecord[];
}

/**
 * Pure Revenue tab - delegates to ReportsNetRevenueSection for financial
 * revenue breakdown. No inventory/COGS mixing.
 */
export function ReportsRevenueTab({
  activeBranchId,
  orders,
}: ReportsRevenueTabProps): React.JSX.Element {
  return (
    <TabsContent value="revenue">
      <ReportsNetRevenueSection
        activeBranchId={activeBranchId}
        orders={orders}
      />
    </TabsContent>
  );
}
