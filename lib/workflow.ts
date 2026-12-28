import { AppError } from "./errors";
import type { Action, Role, Status } from "./types";

// The only place that knows which status changes are allowed.
export const transitions: Record<Action, { from: Status[]; to: Status; role: Role }> = {
  submit: { from: ["DRAFT"], to: "SUBMITTED", role: "CREATOR" },
  approve: { from: ["SUBMITTED"], to: "APPROVED", role: "REVIEWER" },
  reject: { from: ["SUBMITTED"], to: "REJECTED", role: "REVIEWER" },
  cancel: { from: ["DRAFT", "SUBMITTED", "REJECTED"], to: "CANCELLED", role: "CREATOR" },
};

export function isAction(value: string): value is Action {
  return Object.hasOwn(transitions, value);
}

export function getNextStatus(current: Status, action: Action, role: Role): Status {
  const rule = transitions[action];

  if (rule.role !== role) {
    throw new AppError(403, "FORBIDDEN", `Only a ${rule.role.toLowerCase()} can ${action} a request`);
  }
  if (!rule.from.includes(current)) {
    throw new AppError(409, "INVALID_TRANSITION", `Cannot ${action} a request that is ${current}`);
  }
  return rule.to;
}
