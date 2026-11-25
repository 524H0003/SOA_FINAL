import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { BackofficeLayout } from "@/src/components/layout/BackofficeLayout";
import {
  LargeTabsBox,
  PageContainer,
  ScrollRow,
} from "@/src/components/layout/LayoutPrimitives";
import { ReportsFeedbackTab } from "@/src/components/reports/ReportsFeedbackTab";
import { ReportsRevenueTab } from "@/src/components/reports/ReportsRevenueTab";
import { useRestaurant } from "@/src/context/RestaurantContext";
import { PERMISSIONS } from "@/src/types/restaurant";

/**
 * Manager & Admin Analytics Report page featuring interactive F&B revenue
 * charts (Today / Week / Month / Custom Date Range) and full-width Customer
 * Feedback logs.
 */
function ReportsPage(): React.JSX.Element {
  const { state } = useRestaurant();

  const branchPaidOrders = state.orders.filter(
    (o) =>
      o.branchId === state.activeBranchId &&
      o.status !== "CANCELLED" &&
      o.paymentStatus !== "UNPAID",
  );
  const shiftRevenue = branchPaidOrders.reduce(
    (sum, o) => sum + o.finalTotal,
    0,
  );

  const branchReviews = state.reviews.filter(
    (r) => r.branchId === state.activeBranchId,
  );

  return (
    <BackofficeLayout
      sectionTitle="Báo cáo"
      anyOfMask={PERMISSIONS.INVENTORY_MAN | PERMISSIONS.USER_WRITE}
    >
      <PageContainer>
        <LargeTabsBox>
          <Tabs defaultValue="revenue">
            <ScrollRow>
              <TabsList>
                <TabsTrigger value="revenue">Báo cáo Doanh thu</TabsTrigger>
                <TabsTrigger value="feedback">
                  Phản hồi khách hàng
                  {branchReviews.length > 0
                    ? ` (${branchReviews.length})`
                    : ""}
                </TabsTrigger>
              </TabsList>
            </ScrollRow>

            <ReportsRevenueTab
              shiftRevenue={shiftRevenue}
              paidOrdersCount={branchPaidOrders.length}
            />
            <ReportsFeedbackTab reviews={branchReviews} />
          </Tabs>
        </LargeTabsBox>
      </PageContainer>
    </BackofficeLayout>
  );
}

export default ReportsPage;
