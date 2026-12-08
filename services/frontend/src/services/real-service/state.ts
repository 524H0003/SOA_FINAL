/** Shared state loader singleton used by all domain services. */

import { StateLoaderService } from "./StateLoaderService";

/** Shared cached RestaurantState instance. */
export const stateLoader = new StateLoaderService();
