import { describe, expect, it } from "vitest";
import { RealRestaurantService } from "@/src/services/RealRestaurantService";

describe("RealRestaurantService", () => {
  it("instantiates without errors", () => {
    const service = new RealRestaurantService();
    expect(service).toBeInstanceOf(RealRestaurantService);
  });
});
