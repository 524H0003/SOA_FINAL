import { defineConfig } from "orval";

export default defineConfig({
  "user-auth": {
    input: {
      target: "http://localhost/api/docs/user-auth/openapi.json",
    },
    output: {
      target: "src/types/api/user-auth.ts",
      client: "fetch",
      override: {
        fetch: {
          includeHttpResponseReturnType: false,
        },
      },
    },
  },
  "restaurant": {
    input: {
      target: "http://localhost/api/docs/restaurant/openapi.json",
    },
    output: {
      target: "src/types/api/restaurant.ts",
      client: "fetch",
      override: {
        fetch: {
          includeHttpResponseReturnType: false,
        },
      },
    },
  },
  "order": {
    input: {
      target: "http://localhost/api/docs/order/openapi.json",
    },
    output: {
      target: "src/types/api/order.ts",
      client: "fetch",
      override: {
        fetch: {
          includeHttpResponseReturnType: false,
        },
      },
    },
  },
  "inventory": {
    input: {
      target: "http://localhost/api/docs/inventory/openapi.json",
    },
    output: {
      target: "src/types/api/inventory.ts",
      client: "fetch",
      override: {
        fetch: {
          includeHttpResponseReturnType: false,
        },
      },
    },
  },
  "payment": {
    input: {
      target: "http://localhost/api/docs/payment/openapi.json",
    },
    output: {
      target: "src/types/api/payment.ts",
      client: "fetch",
      override: {
        fetch: {
          includeHttpResponseReturnType: false,
        },
      },
    },
  },
  "promotion": {
    input: {
      target: "http://localhost/api/docs/promotion/openapi.json",
    },
    output: {
      target: "src/types/api/promotion.ts",
      client: "fetch",
      override: {
        fetch: {
          includeHttpResponseReturnType: false,
        },
      },
    },
  },
});