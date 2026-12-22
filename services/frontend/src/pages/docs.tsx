/** Unified API documentation page backed by the six live OpenAPI contracts. */

import { useMemo, useState } from "react";

import { SwaggerViewer } from "@/components/docs/SwaggerViewer";
import { PageContainer } from "@/src/components/layout/LayoutPrimitives";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

/** Service specification for Swagger documentation. */
type ServiceSpec = {
  /** The display name of the service. */
  readonly name: string;
  /** Short service identifier used as a tab label. */
  readonly shortName: string;
  /** The URL to the service's OpenAPI specification. */
  readonly url: string;
};

/** List of all service specifications for the documentation page. */
const serviceSpecs: readonly ServiceSpec[] = [
  {
    name: "User Auth Service",
    shortName: "User Auth",
    url: "/api/docs/user-auth/openapi.json",
  },
  {
    name: "Restaurant Service",
    shortName: "Restaurant",
    url: "/api/docs/restaurant/openapi.json",
  },
  {
    name: "Order Service",
    shortName: "Order",
    url: "/api/docs/order/openapi.json",
  },
  {
    name: "Inventory Service",
    shortName: "Inventory",
    url: "/api/docs/inventory/openapi.json",
  },
  {
    name: "Payment Service",
    shortName: "Payment",
    url: "/api/docs/payment/openapi.json",
  },
  {
    name: "Promotion Service",
    shortName: "Promotion",
    url: "/api/docs/promotion/openapi.json",
  },
];

/**
 * Model class for the documentation page. Encapsulates service data and
 * selection logic.
 */
class DocumentationPageModel {
  /** Returns all available service specifications. */
  public getServices(): readonly ServiceSpec[] {
    return serviceSpecs;
  }

  /** Returns the default service specification. */
  public getDefaultService(): ServiceSpec {
    return (
      this.getServices()[0] ?? {
        name: "Service",
        shortName: "API",
        url: "/openapi.json",
      }
    );
  }
}

/**
 * Documentation page component displaying Swagger UI for all services at a
 * single /docs route. Mounted at /docs via Vite Plugin Pages.
 */
function DocumentationPage(): React.JSX.Element {
  const model = useMemo(() => new DocumentationPageModel(), []);
  const services = model.getServices();
  const [selectedService, setSelectedService] = useState<ServiceSpec>(
    model.getDefaultService(),
  );

  return (
    <PageContainer size="full">
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-6">
        <Card>
          <CardHeader>
            <CardTitle>SOA Final API Documentation</CardTitle>
            <CardDescription>
              Chọn một service để xem hợp đồng OpenAPI trực tiếp. Tất cả tài
              liệu được tập trung tại một điểm truy cập duy nhất.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <nav
              aria-label="Service documentation"
              className="flex flex-wrap gap-2"
            >
              {services.map((service) => (
                <Button
                  key={service.url}
                  aria-label={service.name}
                  type="button"
                  variant={
                    selectedService.url === service.url ? "default" : "outline"
                  }
                  size="sm"
                  onClick={() => setSelectedService(service)}
                  aria-pressed={selectedService.url === service.url}
                >
                  {service.shortName}
                </Button>
              ))}
            </nav>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <CardTitle>{selectedService.name}</CardTitle>
              <Badge variant="secondary">OpenAPI 3</Badge>
            </div>
            <CardDescription>
              Nguồn dữ liệu: <code>{selectedService.url}</code>
            </CardDescription>
          </CardHeader>
          <CardContent>
            <section
              aria-label={`${selectedService.name} documentation`}
              className="api-docs-surface"
            >
              <SwaggerViewer url={selectedService.url} />
            </section>
          </CardContent>
        </Card>
      </div>
    </PageContainer>
  );
}

export default DocumentationPage;
