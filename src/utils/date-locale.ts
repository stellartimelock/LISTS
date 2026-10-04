import type { Currency } from "@/src/state/session";

export function localeForCurrency(_currency: Currency | undefined): string {
  return "en-US";
}
