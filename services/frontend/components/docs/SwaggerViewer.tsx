/**
 * Themed Swagger UI viewer scoped to the documentation page.
 */

import SwaggerUI from "swagger-ui-react";
import "swagger-ui-react/swagger-ui.css";

/** Props for the themed OpenAPI specification viewer. */
export interface SwaggerViewerProps {
  /** Absolute or gateway-relative URL of the OpenAPI JSON document. */
  readonly url: string;
}

/** Renders an OpenAPI specification with the application's visual theme. */
export function SwaggerViewer({ url }: SwaggerViewerProps): React.JSX.Element {
  return (
    <div data-slot="swagger-viewer">
      <SwaggerUI url={url} />
    </div>
  );
}
