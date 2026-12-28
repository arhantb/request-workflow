import { randomUUID } from "node:crypto";
import { AppError } from "./errors";
import { store } from "./store";
import type { Action, User, WorkRequest } from "./types";
import type { CreateRequestInput } from "./validation";
import { getNextStatus } from "./workflow";

function canSee(user: User, request: WorkRequest) {
  if (user.role === "CREATOR") return request.createdBy === user.id;
  return request.status !== "DRAFT";
}

export function listRequests(user: User) {
  return store.all().filter((r) => canSee(user, r));
}

export function getRequest(user: User, id: string) {
  const request = store.find(id);
  if (!request) throw new AppError(404, "NOT_FOUND", "Request not found");
  if (!canSee(user, request)) {
    if (user.role === "REVIEWER") throw new AppError(404, "NOT_FOUND", "Request not found");
    throw new AppError(403, "FORBIDDEN", "Only the owner can access this request");
  }
  return request;
}

export function createRequest(user: User, input: CreateRequestInput) {
  if (user.role !== "CREATOR") {
    throw new AppError(403, "FORBIDDEN", "Only a creator can create requests");
  }
  return store.save({
    ...input,
    id: randomUUID(),
    status: "DRAFT",
    createdBy: user.id,
    createdAt: new Date().toISOString(),
  });
}

export function changeStatus(user: User, id: string, action: Action) {
  const request = getRequest(user, id);
  const status = getNextStatus(request.status, action, user.role);
  return store.save({ ...request, status });
}
