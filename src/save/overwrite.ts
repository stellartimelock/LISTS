// Refuse a surprising replace until the user types confirmation.
// Empty or much smaller saves are the cases.

export interface ItemCounts {
  total: number;
  byType: Record<string, number>;
}

export interface OverwriteAssessment {
  allow: boolean;
  reason: "ok" | "empty_over_full" | "much_smaller";
  message: string;
  current: ItemCounts;
  next: ItemCounts;
  currentBytes: number;
  nextBytes: number;
}

export class OverwriteNeedsConfirm extends Error {
  assessment: OverwriteAssessment;
  constructor(assessment: OverwriteAssessment) {
    super(assessment.message);
    this.name = "OverwriteNeedsConfirm";
    this.assessment = assessment;
  }
}

function countItems(raw: string | null): { counts: ItemCounts; bytes: number } {
  const bytes = raw ? raw.length : 0;
  if (!raw || !raw.trim()) return { counts: { total: 0, byType: {} }, bytes };
  try {
    const value = JSON.parse(raw) as Record<string, unknown>;
    const byType: Record<string, number> = {};
    let total = 0;
    let sawArray = false;
    for (const [key, item] of Object.entries(value)) {
      if (Array.isArray(item)) {
        sawArray = true;
        byType[key] = item.length;
        total += item.length;
      }
    }
    if (!sawArray && value.entries && typeof value.entries === "object") {
      return countItems(JSON.stringify(value.entries));
    }
    if (!sawArray && total === 0 && value && typeof value === "object") {
      total = Object.keys(value).length;
      byType.document = total;
    }
    return { counts: { total, byType }, bytes };
  } catch {
    return { counts: { total: 0, byType: {} }, bytes };
  }
}

export function assessOverwrite(currentRaw: string | null, nextRaw: string): OverwriteAssessment {
  const current = countItems(currentRaw);
  const next = countItems(nextRaw);
  const base = {
    current: current.counts,
    next: next.counts,
    currentBytes: current.bytes,
    nextBytes: next.bytes,
  };
  if (!currentRaw || !currentRaw.trim()) {
    return { ...base, allow: true, reason: "ok", message: "First save." };
  }
  if (current.counts.total > 0 && next.counts.total === 0) {
    return {
      ...base,
      allow: false,
      reason: "empty_over_full",
      message: `This would replace a save with ${current.counts.total} items with an empty one.`,
    };
  }
  if (current.counts.total >= 4 && next.counts.total < current.counts.total * 0.5) {
    return {
      ...base,
      allow: false,
      reason: "much_smaller",
      message: `This would replace a save with ${current.counts.total} items with ${next.counts.total}.`,
    };
  }
  return { ...base, allow: true, reason: "ok", message: "Save looks safe to write." };
}
