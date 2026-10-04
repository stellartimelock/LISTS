import { getSaveState } from "@/src/save/controller";

export type GateDestination = "/save-setup" | "/(app)";

export async function resolveGateDestination(): Promise<GateDestination> {
  const state = getSaveState();
  if (state.phase !== "ready") return "/save-setup";
  return "/(app)";
}
