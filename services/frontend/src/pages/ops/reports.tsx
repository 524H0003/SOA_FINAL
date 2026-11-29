import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { BackofficeLayout } from "@/src/components/layout/BackofficeLayout";
import {
  LargeTabsBox,
  PageContainer,
  ScrollRow,
} from "@/src/components/layout/LayoutPrimitives";
import { ReportsFeedbackTab } from "@/src/components/reports/ReportsFeedbackTab";
import { ReportsRevenueTab } from "@/src/components/reports/ReportsRevenueTab";
import { ReportsTipTab } from "@/src/components/reports/ReportsTipTab";
import { useRestaurant } from "@/src/context/RestaurantContext";
import { PERMISSIONS } from "@/src/types/restaurant";

/**
 * Manager & Admin Analytics Report page featuring interactive F&B revenue
 * charts (Today / Week / Month / Custom Date Range) and full-width Customer
 * Feedback logs.
 */
function ReportsPage(): React.JSX.Element {
  const { state } = useRestaurant();

  const activeBranch = state.branches.find(
    (b) => b.id === state.activeBranchId,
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
                <TabsTrigger value="revenue">
                  Doanh thu &amp; Ma trận Cost
                </TabsTrigger>
                <TabsTrigger value="tips">Quỹ tiền Tip</TabsTrigger>
                <TabsTrigger value="feedback">Phản hồi khách hàng</TabsTrigger>
              </TabsList>
            </ScrollRow>

            <ReportsRevenueTab
              activeBranchName={activeBranch?.name ?? ""}
              activeBranchId={state.activeBranchId}
              menuItems={state.menuItems}
              ingredients={state.ingredients}
              purchaseOrders={state.purchaseOrders}
              orders={state.orders}
            />
            <ReportsTipTab
              activeBranchId={state.activeBranchId}
              orders={state.orders}
            />
            <ReportsFeedbackTab reviews={branchReviews} />
          </Tabs>
        </LargeTabsBox>
      </PageContainer>
    </BackofficeLayout>
  );
}

export default ReportsPage;
