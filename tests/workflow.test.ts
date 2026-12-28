import { describe, expect, it } from "vitest";
import { getNextStatus } from "../lib/workflow";

describe("getNextStatus", () => {
  it.each([
    ["DRAFT", "submit", "CREATOR", "SUBMITTED"],
    ["SUBMITTED", "approve", "REVIEWER", "APPROVED"],
    ["SUBMITTED", "reject", "REVIEWER", "REJECTED"],
    ["DRAFT", "cancel", "CREATOR", "CANCELLED"],
    ["SUBMITTED", "cancel", "CREATOR", "CANCELLED"],
    ["REJECTED", "cancel", "CREATOR", "CANCELLED"],
  ] as const)("moves %s via %s by %s to %s", (from, action, role, to) => {
    expect(getNextStatus(from, action, role)).toBe(to);
  });

  it("stops a creator from approving", () => {
    expect(() => getNextStatus("SUBMITTED", "approve", "CREATOR")).toThrow("Only a reviewer");
  });

  it("stops approving a draft", () => {
    expect(() => getNextStatus("DRAFT", "approve", "REVIEWER")).toThrow("Cannot approve");
  });

  it.each(["APPROVED", "CANCELLED"] as const)("stops cancelling a %s request", (status) => {
    expect(() => getNextStatus(status, "cancel", "CREATOR")).toThrow("Cannot cancel");
  });
});
