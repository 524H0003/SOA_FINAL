import { useMemo, useState } from "react";
import SwaggerUI from "swagger-ui-react";
import "swagger-ui-react/swagger-ui.css";

/** Service specification for Swagger documentation. */
type ServiceSpec = {
  /** The display name of the service. */
  readonly name: string;
  /** The URL to the service's OpenAPI specification. */
  readonly url: string;
};

/** List of all service specifications for the documentation page. */
const serviceSpecs: readonly ServiceSpec[] = [
  { name: "User Auth Service", url: "/api/docs/user-auth/openapi.json" },
  { name: "Restaurant Service", url: "/api/docs/restaurant/openapi.json" },
  { name: "Order Service", url: "/api/docs/order/openapi.json" },
  { name: "Inventory Service", url: "/api/docs/inventory/openapi.json" },
  { name: "Payment Service", url: "/api/docs/payment/openapi.json" },
  { name: "Promotion Service", url: "/api/docs/promotion/openapi.json" },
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
    return this.getServices()[0] ?? { name: "Service", url: "/openapi.json" };
  }
}

/**
 * Main application component for the SOA Final API Documentation page. Displays
 * a service selector and renders the selected service's Swagger UI.
 */
function App(): React.JSX.Element {
  const model = useMemo(() => new DocumentationPageModel(), []);
  const services = model.getServices();
  const [selectedService, setSelectedService] = useState<ServiceSpec>(
    model.getDefaultService(),
  );

  return (
    <main>
      <header>
        <h1>SOA Final API Documentation</h1>
        <p>Select a service to inspect its OpenAPI contract.</p>
      </header>
      <nav aria-label="Service documentation">
        {services.map((service) => (
          <button
            key={service.url}
            type="button"
            onClick={() => setSelectedService(service)}
            aria-pressed={selectedService.url === service.url}
          >
            {service.name}
          </button>
        ))}
      </nav>
      <section aria-label={`${selectedService.name} documentation`}>
        <h2>{selectedService.name}</h2>
        <SwaggerUI url={selectedService.url} />
      </section>
    </main>
  );
}

export default App;
