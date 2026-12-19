import { useEffect } from "react";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { BackofficeLayout } from "@/src/components/layout/BackofficeLayout";
import {
  LargeTabsBox,
  PageContainer,
  ScrollRow,
} from "@/src/components/layout/LayoutPrimitives";
import { ReportsFeedbackTab } from "@/src/components/reports/ReportsFeedbackTab";
import { ReportsNetRevenueSection } from "@/src/components/reports/ReportsNetRevenueSection";
import { ReportsTipTab } from "@/src/components/reports/ReportsTipTab";
import { TraceabilityViewer } from "@/src/components/reports/TraceabilityViewer";
import { useRestaurant } from "@/src/context/RestaurantContext";
import { PERMISSIONS } from "@/src/types/restaurant";

/**
 * Manager & Admin Analytics Report page featuring interactive F&B revenue
 * charts (Today / Week / Month / Custom Date Range) and full-width Customer
 * Feedback logs.
 */
function ReportsPage(): React.JSX.Element {
  const { state, refreshState } = useRestaurant();

  useEffect(() => {
    refreshState();
    const handleFocus = (): void => {
      refreshState();
    };
    window.addEventListener("focus", handleFocus);
    const intervalId = window.setInterval(() => {
      refreshState();
    }, 5000);
    return () => {
      window.removeEventListener("focus", handleFocus);
      window.clearInterval(intervalId);
    };
  }, [refreshState]);

  const branchReviews = state.reviews.filter(
    (r) => r.branchId === state.activeBranchId,
  );

  return (
    <BackofficeLayout
      sectionTitle="Báo cáo"
      requiredBit={PERMISSIONS.REPORT_VIEW}
    >
      <PageContainer>
        <LargeTabsBox>
          <Tabs defaultValue="revenue">
            <ScrollRow>
              <TabsList>
                <TabsTrigger value="revenue">Doanh thu</TabsTrigger>
                <TabsTrigger value="tips">Quỹ tiền Tip</TabsTrigger>
                <TabsTrigger value="feedback">Phản hồi khách hàng</TabsTrigger>
                <TabsTrigger value="traceability">Truy xuất</TabsTrigger>
              </TabsList>
            </ScrollRow>

            <ReportsNetRevenueSection
              activeBranchId={state.activeBranchId}
              orders={state.orders}
            />
            <ReportsTipTab
              activeBranchId={state.activeBranchId}
              orders={state.orders}
            />
            <ReportsFeedbackTab reviews={branchReviews} />
            <TabsContent value="traceability">
              <TraceabilityViewer />
            </TabsContent>
          </Tabs>
        </LargeTabsBox>
      </PageContainer>
    </BackofficeLayout>
  );
}

export default ReportsPage;
