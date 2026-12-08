// Pure launch-route rule (no native imports) so tests can run it.

export type GateDestination = "/save-setup" | "/(app)";

export interface GateInput {
  saveReady: boolean;
  relocateOffer: boolean;
  signedIn: boolean;
}

export function decideGate(input: GateInput): GateDestination {
  if (!input.saveReady) return "/save-setup";
  if (input.relocateOffer) return "/save-setup";
  if (!input.signedIn) return "/save-setup";
  return "/(app)";
}
