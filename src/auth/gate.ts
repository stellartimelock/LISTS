import { getSaveState, shouldOfferRelocate } from "@/src/save/controller";
import { restoreSession } from "@/src/auth/session-store";
import { secureSessionPort } from "@/src/auth/session-port";
import { decideGate, type GateDestination } from "@/src/auth/gate-rules";

export type { GateDestination } from "@/src/auth/gate-rules";

/** Launch route. A saved session goes straight to Home; the seed is only asked once per install. */
export async function resolveGateDestination(): Promise<GateDestination> {
  const state = getSaveState();
  const signedIn = await restoreSession(secureSessionPort);
  const relocate = state.phase === "ready" ? await shouldOfferRelocate() : false;
  return decideGate({ saveReady: state.phase === "ready", relocateOffer: relocate, signedIn });
}
