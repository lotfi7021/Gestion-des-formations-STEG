import { api } from "./client";
import type { CopilotProposeResult, PlanningCopilotRequest } from "./types";

export async function proposeSessionPlan(
  payload: PlanningCopilotRequest,
): Promise<CopilotProposeResult> {
  return api.post<CopilotProposeResult>("/planning-copilot/propose", payload);
}
