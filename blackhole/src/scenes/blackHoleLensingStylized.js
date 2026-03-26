import { createBlackHoleLensingFactory } from "../utils/blackHoleLensingFactory.js";

export function createBlackHoleLensingStylized(context) {
  return createBlackHoleLensingFactory({
    ...context,
    variant: "stylized"
  });
}
