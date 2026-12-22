declare module "swagger-ui-react" {
  import type { ComponentType } from "react";
  /** SwaggerUI component rendering interactive OpenAPI docs. */
  const SwaggerUI: ComponentType<{
    /** OpenAPI spec URL. */
    readonly url: string;
  }>;
  export default SwaggerUI;
}

declare module "swagger-ui-react/swagger-ui.css";
