import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

import { storage } from "@/src/utils/storage";

export type Currency = "USD" | "EUR";

const CURRENCY_KEY = "xlm_vault_currency";
const DEFAULT_RATES: Record<Currency, number> = { USD: 1, EUR: 0.92 };
const SYMBOLS: Record<Currency, string> = { USD: "$", EUR: "€" };

interface SessionState {
  ready: boolean;
  wallet: null;
  currency: Currency;
  setCurrency: (c: Currency) => Promise<void>;
  formatFiat: (amount: number) => string;
  rates: Record<Currency, number>;
  ratesUpdatedAt: number | null;
  refreshRates: () => Promise<void>;
}

const Ctx = createContext<SessionState | null>(null);

export function SessionProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [currency, setCurrencyState] = useState<Currency>("USD");
  const [rates] = useState<Record<Currency, number>>(DEFAULT_RATES);
  const [ratesUpdatedAt] = useState<number | null>(null);

  useEffect(() => {
    (async () => {
      const cur = await storage.getItem<string>(CURRENCY_KEY, "USD");
      if (cur === "USD" || cur === "EUR") setCurrencyState(cur);
      setReady(true);
    })();
  }, []);

  const setCurrency = useCallback(async (c: Currency) => {
    setCurrencyState(c);
    await storage.setItem(CURRENCY_KEY, c);
  }, []);

  const refreshRates = useCallback(async () => {}, []);

  const formatFiat = useCallback(
    (amount: number) => {
      const n = Number.isFinite(amount) ? amount : 0;
      return `${SYMBOLS[currency]}${n.toLocaleString(undefined, {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      })}`;
    },
    [currency],
  );

  const value = useMemo<SessionState>(
    () => ({
      ready,
      wallet: null,
      currency,
      setCurrency,
      formatFiat,
      rates,
      ratesUpdatedAt,
      refreshRates,
    }),
    [ready, currency, setCurrency, formatFiat, rates, ratesUpdatedAt, refreshRates],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useSession(): SessionState {
  const v = useContext(Ctx);
  if (!v) throw new Error("useSession must be used within SessionProvider");
  return v;
}
