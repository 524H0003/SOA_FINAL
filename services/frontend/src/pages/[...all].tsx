import { useNavigate } from "react-router-dom";

import { Button } from "@/components/ui/button";
import { CustomerLayout } from "@/src/components/layout/CustomerLayout";
import {
  EmptyState,
  PageContainer,
} from "@/src/components/layout/LayoutPrimitives";

/** Catch-all 404 page rendered for unrecognized routes. */
function NotFoundPage(): React.JSX.Element {
  const navigate = useNavigate();

  return (
    <CustomerLayout>
      <PageContainer size="narrow">
        <EmptyState
          title="Không tìm thấy trang yêu cầu (404)"
          description="Đường dẫn bạn truy cập không tồn tại hoặc đã thay đổi."
          action={
            <Button onClick={() => navigate("/")}>Quay về Trang chủ</Button>
          }
        />
      </PageContainer>
    </CustomerLayout>
  );
}

export default NotFoundPage;
