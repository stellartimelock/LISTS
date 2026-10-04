// Appearance runtime — font persistence and app remount.
// Color tokens are Deep Space only (presets.ts). There is no theme switch.

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { DevSettings, Text, TextInput } from "react-native";
import * as SystemUI from "expo-system-ui";

import { storage } from "@/src/utils/storage";
import {
  DEFAULT_FONT_ID,
  isFontId,
  resolveFontFamily,
  type FontId,
} from "@/src/theme/fonts";
import { deepSpace, type ColorTokens } from "@/src/theme/presets";

const STORAGE_KEY = "stellaros_appearance_v1";

export type AppearanceState = {
  ready: boolean;
  fontId: FontId;
  colors: ColorTokens;
  fontFamily: string | undefined;
  /** Bumps on every font apply so StyleSheet hosts can remount. */
  generation: number;
  setFontId: (id: FontId) => Promise<void>;
};

/** Live Deep Space token bag. */
export const colors: ColorTokens = deepSpace;

let activeFontId: FontId = DEFAULT_FONT_ID;
let generation = 0;

type Listener = () => void;
const listeners = new Set<Listener>();

type HostWithDefaults = {
  defaultProps?: { style?: unknown };
};

function mergeFontIntoDefaultProps(
  Host: HostWithDefaults,
  family: string | undefined,
): void {
  const base = Host.defaultProps ?? {};
  const prevStyle = base.style;
  const prevArr = Array.isArray(prevStyle)
    ? prevStyle.filter(
        (s) =>
          !(
            s &&
            typeof s === "object" &&
            "fontFamily" in (s as Record<string, unknown>)
          ),
      )
    : prevStyle
      ? [prevStyle]
      : [];
  Host.defaultProps = {
    ...base,
    style: [
      ...prevArr,
      { fontSize: 20 },
      ...(family ? [{ fontFamily: family }] : []),
    ],
  };
}

function applyFontToTextDefaults(fontId: FontId): void {
  const family = resolveFontFamily(fontId);
  mergeFontIntoDefaultProps(Text as unknown as HostWithDefaults, family);
  mergeFontIntoDefaultProps(TextInput as unknown as HostWithDefaults, family);
}

async function reloadForFontStyles(): Promise<void> {
  // StyleSheet.create snapshots token strings at module eval time. A full
  // JS reload re-evaluates modules against the font we persist + re-apply
  // on the next boot.
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const Updates = require("expo-updates") as {
      reloadAsync?: () => Promise<void>;
    };
    if (typeof Updates.reloadAsync === "function") {
      await Updates.reloadAsync();
      return;
    }
  } catch {
    /* expo-updates unavailable */
  }
  if (__DEV__ && typeof DevSettings?.reload === "function") {
    DevSettings.reload();
  }
}

function applyFont(fontId: FontId): number {
  activeFontId = fontId;
  applyFontToTextDefaults(fontId);
  generation += 1;
  void SystemUI.setBackgroundColorAsync(colors.background).catch(() => {});
  listeners.forEach((l) => l());
  return generation;
}

function subscribeAppearance(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

type StoredAppearance = { fontId?: string; themeId?: string };

async function loadStoredFont(): Promise<FontId> {
  const raw = await storage.getItem<StoredAppearance | null>(STORAGE_KEY, null);
  return isFontId(raw?.fontId) ? raw.fontId : DEFAULT_FONT_ID;
}

async function persistFont(fontId: FontId): Promise<void> {
  await storage.setItem(STORAGE_KEY, { fontId });
}

const Ctx = createContext<AppearanceState | null>(null);

export function AppearanceProvider({ children }: { children: React.ReactNode }) {
  // Start with the system font. Persisted font loads after mount so
  // index.js can register 'main' synchronously.
  const [ready, setReady] = useState(false);
  const [fontId, setFontIdState] = useState<FontId>(activeFontId);
  const [gen, setGen] = useState(generation);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const storedFont = await loadStoredFont();
      if (cancelled) return;
      const g = applyFont(storedFont);
      setFontIdState(storedFont);
      setGen(g);
      setReady(true);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    return subscribeAppearance(() => {
      setFontIdState(activeFontId);
      setGen(generation);
    });
  }, []);

  const setFontId = useCallback(async (id: FontId) => {
    await persistFont(id);
    applyFont(id);
    setFontIdState(id);
    await reloadForFontStyles();
  }, []);

  const value = useMemo<AppearanceState>(
    () => ({
      ready,
      fontId,
      colors,
      fontFamily: resolveFontFamily(fontId),
      generation: gen,
      setFontId,
    }),
    [ready, fontId, gen, setFontId],
  );

  return (
    <Ctx.Provider value={value}>
      <React.Fragment key={`appearance-${fontId}-${gen}`}>
        {children}
      </React.Fragment>
    </Ctx.Provider>
  );
}

export function useAppearance(): AppearanceState {
  const v = useContext(Ctx);
  if (!v) throw new Error("useAppearance must be used within AppearanceProvider");
  return v;
}

applyFontToTextDefaults(DEFAULT_FONT_ID);
