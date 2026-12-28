import type { WorkRequest } from "./types";

// Share the same map across route modules and development reloads.
const globalStore = globalThis as typeof globalThis & {
  requestWorkflowStore?: Map<string, WorkRequest>;
};
const requests = (globalStore.requestWorkflowStore ??= new Map());

export const store = {
  all: () => [...requests.values()],
  find: (id: string) => requests.get(id),
  save: (request: WorkRequest) => {
    requests.set(request.id, request);
    return request;
  },
};
