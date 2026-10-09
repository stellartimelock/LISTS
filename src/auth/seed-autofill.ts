// Fortress matches the seed field by a constant native id and autofill hints.
// The id string does not change between opens. Android pins a separate autofill id
// and leaves React Native's view tag alone.

export const SEED_FIELD_NATIVE_ID = "megalist_seed_field";

export const SEED_AUTOFILL_IMPORTANCE = "yes" as const;

/** Password hint plus the custom seed hint. */
export const SEED_AUTOFILL_HINTS = ["password", "seed"] as const;

export type AutofillAfterEdit = "refill" | "none";

export function seedFieldIdentity(): { nativeID: string; hints: readonly string[]; importance: "yes" } {
  return {
    nativeID: SEED_FIELD_NATIVE_ID,
    hints: SEED_AUTOFILL_HINTS,
    importance: SEED_AUTOFILL_IMPORTANCE,
  };
}

/** A cleared field must be offered to autofill again. Typing does not. */
export function autofillRequestAfterEdit(previous: string, next: string): AutofillAfterEdit {
  if (previous.length > 0 && next.length === 0) return "refill";
  return "none";
}
