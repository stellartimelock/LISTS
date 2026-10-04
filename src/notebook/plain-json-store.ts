import { storage } from "@/src/utils/storage";

export const CRYPTO_NOT_READY = "CRYPTO_NOT_READY";

export async function readJsonArray<T>(key: string, _secretSeed?: string): Promise<T[]> {
  const raw = await storage.getItem<T[] | string>(key, []);
  if (Array.isArray(raw)) return raw;
  if (typeof raw === "string" && raw.trim()) {
    try {
      const parsed = JSON.parse(raw) as T[];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }
  return [];
}

export async function writeJsonArray<T>(key: string, items: T[]): Promise<void> {
  await storage.setItem(key, items);
}
