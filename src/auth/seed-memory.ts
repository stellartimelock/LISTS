// Seed stays in memory only. Biometrics may cache a derived flag, never the seed.
// Every key comes from the wallet seed.

let seed: string | null = null;
let unlocked = false;

export function setSessionSeed(value: string): void {
  seed = value.trim();
  unlocked = seed.length > 0;
}

export function clearSessionSeed(): void {
  seed = null;
  unlocked = false;
}

export function getSessionSeed(): string | null {
  return seed;
}

export function isAuthUnlocked(): boolean {
  return unlocked;
}

export function markUnlocked(): void {
  unlocked = true;
}
