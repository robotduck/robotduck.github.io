import { createBlackHoleLensingFactory } from "../utils/blackHoleLensingFactory.js";

export function createBlackHoleLensingPhysical(context) {
  return createBlackHoleLensingFactory({
    ...context,
    variant: "physical"
  });
}
