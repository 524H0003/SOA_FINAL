import { useNavigate } from "react-router-dom";

import { UtensilsCrossed } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CustomerLayout } from "@/components/layout/CustomerLayout";
import { PageContainer } from "@/components/layout/LayoutPrimitives";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";

/** Catch-all 404 page rendered for unrecognized routes. */
function NotFoundPage(): React.JSX.Element {
  const navigate = useNavigate();

  return (
    <CustomerLayout>
      <PageContainer size="narrow">
        <Empty className="mx-auto w-full max-w-xl py-6 sm:py-10">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <UtensilsCrossed />
            </EmptyMedia>
            <EmptyTitle>Không tìm thấy trang yêu cầu (404)</EmptyTitle>
            <EmptyDescription>
              Đường dẫn bạn truy cập không tồn tại hoặc đã thay đổi.
            </EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <Button onClick={() => navigate("/")}>Quay về Trang chủ</Button>
          </EmptyContent>
        </Empty>
      </PageContainer>
    </CustomerLayout>
  );
}

export default NotFoundPage;
