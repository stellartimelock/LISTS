import { getSaveState, shouldOfferRelocate } from "@/src/save/controller";
import { isAuthUnlocked } from "@/src/auth/seed-memory";

export type GateDestination = "/save-setup" | "/(app)";

export async function resolveGateDestination(): Promise<GateDestination> {
  const state = getSaveState();
  if (state.phase !== "ready") return "/save-setup";
  if (await shouldOfferRelocate()) return "/save-setup";
  if (!isAuthUnlocked()) return "/save-setup";
  return "/(app)";
}
